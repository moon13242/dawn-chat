import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const peers = pgTable("peers", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  publicKey: text("public_key").notNull(),
  status: text("status").notNull().default("offline"),
  lastSeen: timestamp("last_seen").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  senderId: varchar("sender_id").notNull(),
  receiverId: varchar("receiver_id").notNull(),
  content: text("content").notNull(),
  encrypted: boolean("encrypted").notNull().default(true),
  timestamp: timestamp("timestamp").defaultNow(),
  status: text("status").notNull().default("sent"),
});

export const insertPeerSchema = createInsertSchema(peers).omit({
  createdAt: true,
  lastSeen: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  timestamp: true,
});

export type InsertPeer = z.infer<typeof insertPeerSchema>;
export type Peer = typeof peers.$inferSelect;

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

export interface ConnectionInfo {
  peerId: string;
  publicKey: string;
  sharedSecret?: string;
}

export interface PeerConnectionData {
  id: string;
  name: string;
  publicKey: string;
}
