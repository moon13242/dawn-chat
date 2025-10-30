import { type Peer, type InsertPeer, type Message, type InsertMessage } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Peer management
  getPeer(id: string): Promise<Peer | undefined>;
  getAllPeers(): Promise<Peer[]>;
  createPeer(peer: InsertPeer): Promise<Peer>;
  updatePeerStatus(id: string, status: string): Promise<void>;
  deletePeer(id: string): Promise<void>;
  
  // Message management
  getMessage(id: string): Promise<Message | undefined>;
  getMessagesByPeer(peerId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  updateMessageStatus(id: string, status: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private peers: Map<string, Peer>;
  private messages: Map<string, Message>;

  constructor() {
    this.peers = new Map();
    this.messages = new Map();
  }

  async getPeer(id: string): Promise<Peer | undefined> {
    return this.peers.get(id);
  }

  async getAllPeers(): Promise<Peer[]> {
    return Array.from(this.peers.values());
  }

  async createPeer(insertPeer: InsertPeer): Promise<Peer> {
    // Check if peer already exists
    const existingPeer = this.peers.get(insertPeer.id);
    
    if (existingPeer) {
      // Update existing peer but preserve their current status
      const updatedPeer: Peer = {
        ...existingPeer,
        name: insertPeer.name,
        publicKey: insertPeer.publicKey,
        // Preserve existing status (online/offline) instead of overwriting
        lastSeen: new Date(),
      };
      this.peers.set(insertPeer.id, updatedPeer);
      return updatedPeer;
    }
    
    // Create new peer
    const peer: Peer = {
      ...insertPeer,
      status: insertPeer.status || 'offline',
      lastSeen: new Date(),
      createdAt: new Date(),
    };
    this.peers.set(peer.id, peer);
    return peer;
  }

  async updatePeerStatus(id: string, status: string): Promise<void> {
    const peer = this.peers.get(id);
    if (peer) {
      peer.status = status;
      peer.lastSeen = new Date();
      this.peers.set(id, peer);
    }
  }

  async deletePeer(id: string): Promise<void> {
    this.peers.delete(id);
  }

  async getMessage(id: string): Promise<Message | undefined> {
    return this.messages.get(id);
  }

  async getMessagesByPeer(peerId: string): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(m => m.senderId === peerId || m.receiverId === peerId)
      .sort((a, b) => {
        const aTime = a.timestamp ? new Date(a.timestamp).getTime() : 0;
        const bTime = b.timestamp ? new Date(b.timestamp).getTime() : 0;
        return aTime - bTime;
      });
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = {
      ...insertMessage,
      id,
      encrypted: insertMessage.encrypted !== undefined ? insertMessage.encrypted : true,
      status: insertMessage.status || 'sent',
      timestamp: new Date(),
    };
    this.messages.set(id, message);
    return message;
  }

  async updateMessageStatus(id: string, status: string): Promise<void> {
    const message = this.messages.get(id);
    if (message) {
      message.status = status;
      this.messages.set(id, message);
    }
  }
}

export const storage = new MemStorage();
