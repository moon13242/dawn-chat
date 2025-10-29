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
            recipientWs.send(JSON.stringify({
              type: 'chat_message',
              message: savedMessage,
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

  // Create new peer
  app.post('/api/peers', async (req, res) => {
    try {
      const peerData = insertPeerSchema.parse(req.body);
      const peer = await storage.createPeer(peerData);
      res.json(peer);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Invalid peer data', details: error.errors });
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

  return httpServer;
}
