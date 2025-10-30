import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { cryptoService } from "./crypto";
import { insertPeerSchema, insertMessageSchema, type Message } from "@shared/schema";
import { z } from "zod";

interface WSClient extends WebSocket {
  peerId?: string;
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server for real-time messaging
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const clients = new Map<string, WSClient>();

  wss.on('connection', (ws: WSClient, req) => {
    const peerId = new URL(req.url || '', `http://${req.headers.host}`).searchParams.get('peerId');
    
    if (peerId) {
      ws.peerId = peerId;
      clients.set(peerId, ws);
      
      // Update peer status to online
      storage.updatePeerStatus(peerId, 'online').catch(console.error);
      
      // Broadcast to all connected clients that this peer is online
      broadcast({
        type: 'peer_status',
        peerId,
        status: 'online',
      });
    }

    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === 'chat_message') {
          // Content already contains ciphertext:::IV from client
          const savedMessage = await storage.createMessage({
            senderId: message.senderId,
            receiverId: message.receiverId,
            content: message.content,
            encrypted: message.encrypted,
            status: 'sent',
          });

          // Send to recipient if online (keep encrypted)
          const recipientWs = clients.get(message.receiverId);
          if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
            // Get sender info to include in message
            const sender = await storage.getPeer(message.senderId);
            
            recipientWs.send(JSON.stringify({
              type: 'chat_message',
              message: savedMessage,
              sender: sender, // Include sender info for auto-adding
            }));
            
            // Update status to delivered
            await storage.updateMessageStatus(savedMessage.id, 'delivered');
          }

          // Send confirmation back to sender
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({
              type: 'message_sent',
              message: savedMessage,
            }));
          }
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      if (peerId) {
        clients.delete(peerId);
        storage.updatePeerStatus(peerId, 'offline').catch(console.error);
        
        broadcast({
          type: 'peer_status',
          peerId,
          status: 'offline',
        });
      }
    });
  });

  function broadcast(data: any) {
    const message = JSON.stringify(data);
    clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  // REST API endpoints

  // Get all peers
  app.get('/api/peers', async (_req, res) => {
    try {
      const peers = await storage.getAllPeers();
      res.json(peers);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch peers' });
    }
  });

  // Get single peer by ID
  app.get('/api/peers/:id', async (req, res) => {
    try {
      const peer = await storage.getPeer(req.params.id);
      if (!peer) {
        return res.status(404).json({ error: 'Peer not found' });
      }
      res.json(peer);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch peer' });
    }
  });

  // Search peers by username
  app.get('/api/peers/search/:username', async (req, res) => {
    try {
      const peers = await storage.searchPeersByName(req.params.username);
      res.json(peers);
    } catch (error) {
      res.status(500).json({ error: 'Failed to search peers' });
    }
  });

  // Create new peer
  app.post('/api/peers', async (req, res) => {
    try {
      const peerData = insertPeerSchema.parse(req.body);
      
      // Check if username already exists (unless it's the same peer updating)
      const existingPeerByName = await storage.getPeerByName(peerData.name);
      if (existingPeerByName && existingPeerByName.id !== peerData.id) {
        return res.status(409).json({ error: 'Username already taken' });
      }
      
      const peer = await storage.createPeer(peerData);
      res.json(peer);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Invalid peer data', details: error.errors });
      } else if ((error as any).code === '23505') {
        // Unique constraint violation
        res.status(409).json({ error: 'Username already taken' });
      } else {
        res.status(500).json({ error: 'Failed to create peer' });
      }
    }
  });

  // Delete peer
  app.delete('/api/peers/:id', async (req, res) => {
    try {
      await storage.deletePeer(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete peer' });
    }
  });

  // Get messages for a specific peer
  app.get('/api/messages/:peerId', async (req, res) => {
    try {
      const messages = await storage.getMessagesByPeer(req.params.peerId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch messages' });
    }
  });

  // Send message (also handled via WebSocket)
  app.post('/api/messages', async (req, res) => {
    try {
      const messageData = insertMessageSchema.parse(req.body);
      const message = await storage.createMessage(messageData);
      
      // Send via WebSocket if recipient is online
      const recipientWs = clients.get(messageData.receiverId);
      if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
        recipientWs.send(JSON.stringify({
          type: 'chat_message',
          message,
        }));
        await storage.updateMessageStatus(message.id, 'delivered');
      }
      
      res.json(message);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Invalid message data', details: error.errors });
      } else {
        res.status(500).json({ error: 'Failed to send message' });
      }
    }
  });

  // Get encryption public key
  app.get('/api/encryption/public-key', (_req, res) => {
    res.json({ publicKey: cryptoService.getPublicKey() });
  });

  // Compute shared secret
  app.post('/api/encryption/shared-secret', (req, res) => {
    try {
      const { peerPublicKey } = req.body;
      if (!peerPublicKey) {
        return res.status(400).json({ error: 'Peer public key required' });
      }
      
      const sharedSecret = cryptoService.computeSharedSecret(peerPublicKey);
      res.json({ sharedSecret: sharedSecret.toString('hex') });
    } catch (error) {
      res.status(500).json({ error: 'Failed to compute shared secret' });
    }
  });

  // User account management
  app.post('/api/users/register', async (req, res) => {
    try {
      const { id, email, name, publicKey, encryptedPrivateKey } = req.body;
      
      if (!id || !email || !name || !publicKey || !encryptedPrivateKey) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(409).json({ error: 'Email already registered' });
      }

      const user = await storage.createUser({
        id,
        email,
        name,
        publicKey,
        encryptedPrivateKey,
      });

      res.json({ success: true, userId: user.id });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ error: 'Failed to register user' });
    }
  });

  app.get('/api/users/:id', async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch user' });
    }
  });

  app.post('/api/users/request-recovery', async (req, res) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ error: 'Email required' });
      }

      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(404).json({ error: 'Email not found' });
      }

      const code = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      await storage.createRecoveryCode({
        email,
        code,
        expiresAt,
        used: false,
      });

      // SECURITY NOTE (MVP/Hackathon only):
      // In production, this code should be sent via email (using Resend, SendGrid, etc.)
      // and NOT returned in the API response. The current implementation is insecure
      // as it allows anyone to request a code for any email and receive it immediately.
      // TODO: Integrate with Replit's email connector (Resend/SendGrid) for production.
      // TODO: Add rate limiting to prevent abuse and enumeration attacks.
      res.json({ 
        success: true, 
        code,
        message: 'Recovery code generated. In production, this would be sent via email.'
      });
    } catch (error) {
      console.error('Recovery request error:', error);
      res.status(500).json({ error: 'Failed to generate recovery code' });
    }
  });

  app.post('/api/users/verify-recovery', async (req, res) => {
    try {
      const { email, code } = req.body;
      
      if (!email || !code) {
        return res.status(400).json({ error: 'Email and code required' });
      }

      const recoveryCode = await storage.getRecoveryCode(email, code);
      
      if (!recoveryCode) {
        return res.status(401).json({ error: 'Invalid or expired recovery code' });
      }

      if (new Date() > recoveryCode.expiresAt) {
        return res.status(401).json({ error: 'Recovery code expired' });
      }

      await storage.markRecoveryCodeUsed(recoveryCode.id);

      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          publicKey: user.publicKey,
          encryptedPrivateKey: user.encryptedPrivateKey,
        },
      });
    } catch (error) {
      console.error('Recovery verification error:', error);
      res.status(500).json({ error: 'Failed to verify recovery code' });
    }
  });

  return httpServer;
}
