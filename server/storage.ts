import { 
  type Peer, type InsertPeer, 
  type Message, type InsertMessage,
  type User, type InsertUser,
  type RecoveryCode, type InsertRecoveryCode,
  users, peers, messages, recoveryCodes
} from "@shared/schema";
import { db } from "./db";
import { eq, or, and, ilike } from "drizzle-orm";

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<InsertUser>): Promise<void>;
  
  // Peer management
  getPeer(id: string): Promise<Peer | undefined>;
  getPeerByName(name: string): Promise<Peer | undefined>;
  getAllPeers(): Promise<Peer[]>;
  searchPeersByName(query: string): Promise<Peer[]>;
  createPeer(peer: InsertPeer): Promise<Peer>;
  updatePeerStatus(id: string, status: string): Promise<void>;
  deletePeer(id: string): Promise<void>;
  
  // Message management
  getMessage(id: string): Promise<Message | undefined>;
  getMessagesByPeer(peerId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  updateMessageStatus(id: string, status: string): Promise<void>;
  
  // Recovery code management
  createRecoveryCode(code: InsertRecoveryCode): Promise<RecoveryCode>;
  getRecoveryCode(email: string, code: string): Promise<RecoveryCode | undefined>;
  markRecoveryCodeUsed(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUser(id: string, data: Partial<InsertUser>): Promise<void> {
    await db
      .update(users)
      .set(data)
      .where(eq(users.id, id));
  }

  async getPeer(id: string): Promise<Peer | undefined> {
    const [peer] = await db.select().from(peers).where(eq(peers.id, id));
    return peer || undefined;
  }

  async getPeerByName(name: string): Promise<Peer | undefined> {
    const [peer] = await db.select().from(peers).where(eq(peers.name, name));
    return peer || undefined;
  }

  async getAllPeers(): Promise<Peer[]> {
    return await db.select().from(peers);
  }

  async searchPeersByName(query: string): Promise<Peer[]> {
    const searchPattern = `%${query}%`;
    return await db
      .select()
      .from(peers)
      .where(
        or(
          ilike(peers.name, searchPattern),
          ilike(peers.id, searchPattern)
        )
      );
  }

  async createPeer(insertPeer: InsertPeer): Promise<Peer> {
    const existingPeer = await this.getPeer(insertPeer.id);
    
    if (existingPeer) {
      await db
        .update(peers)
        .set({
          name: insertPeer.name,
          publicKey: insertPeer.publicKey,
          lastSeen: new Date(),
        })
        .where(eq(peers.id, insertPeer.id));
      
      return (await this.getPeer(insertPeer.id))!;
    }
    
    const [peer] = await db
      .insert(peers)
      .values(insertPeer)
      .returning();
    return peer;
  }

  async updatePeerStatus(id: string, status: string): Promise<void> {
    await db
      .update(peers)
      .set({ status, lastSeen: new Date() })
      .where(eq(peers.id, id));
  }

  async deletePeer(id: string): Promise<void> {
    await db.delete(peers).where(eq(peers.id, id));
  }

  async getMessage(id: string): Promise<Message | undefined> {
    const [message] = await db.select().from(messages).where(eq(messages.id, id));
    return message || undefined;
  }

  async getMessagesByPeer(peerId: string): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(or(eq(messages.senderId, peerId), eq(messages.receiverId, peerId)))
      .orderBy(messages.timestamp);
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db
      .insert(messages)
      .values(insertMessage)
      .returning();
    return message;
  }

  async updateMessageStatus(id: string, status: string): Promise<void> {
    await db
      .update(messages)
      .set({ status })
      .where(eq(messages.id, id));
  }

  async createRecoveryCode(insertCode: InsertRecoveryCode): Promise<RecoveryCode> {
    const [code] = await db
      .insert(recoveryCodes)
      .values(insertCode)
      .returning();
    return code;
  }

  async getRecoveryCode(email: string, code: string): Promise<RecoveryCode | undefined> {
    const [recoveryCode] = await db
      .select()
      .from(recoveryCodes)
      .where(
        and(
          eq(recoveryCodes.email, email),
          eq(recoveryCodes.code, code),
          eq(recoveryCodes.used, false)
        )
      );
    return recoveryCode || undefined;
  }

  async markRecoveryCodeUsed(id: string): Promise<void> {
    await db
      .update(recoveryCodes)
      .set({ used: true })
      .where(eq(recoveryCodes.id, id));
  }
}

export const storage = new DatabaseStorage();
