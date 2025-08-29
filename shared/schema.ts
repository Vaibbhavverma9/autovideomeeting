import { sql } from "drizzle-orm";
import { pgTable, text, uuid, timestamp, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const meetings = pgTable("meetings", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  meetingId: text("meeting_id").notNull(),
  password: text("password"),
  status: text("status", { enum: ["active", "completed", "failed"] }).notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const participants = pgTable("participants", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  meetingId: uuid("meeting_id").references(() => meetings.id).notNull(),
  name: text("name").notNull(),
  status: text("status", { 
    enum: ["pending", "connecting", "connected", "failed", "disconnected"] 
  }).notNull().default("pending"),
  errorMessage: text("error_message"),
  logs: jsonb("logs").$type<LogEntry[]>().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const meetingsRelations = relations(meetings, ({ many }) => ({
  participants: many(participants),
}));

export const participantsRelations = relations(participants, ({ one }) => ({
  meeting: one(meetings, {
    fields: [participants.meetingId],
    references: [meetings.id],
  }),
}));

export interface LogEntry {
  message: string;
  type: "info" | "success" | "warning" | "error";
  timestamp: Date;
}

export interface WebSocketMessage {
  type: "status_update" | "log_message" | "meeting_update";
  participantId?: string;
  data: {
    status?: string;
    errorMessage?: string;
    message?: string;
    logType?: "info" | "success" | "warning" | "error";
    timestamp: string;
  };
}

export const insertMeetingSchema = createInsertSchema(meetings).omit({
  id: true,
  createdAt: true,
});

export const insertParticipantSchema = createInsertSchema(participants).omit({
  id: true,
  createdAt: true,
  logs: true,
});

export type InsertMeeting = z.infer<typeof insertMeetingSchema>;
export type Meeting = typeof meetings.$inferSelect;
export type InsertParticipant = z.infer<typeof insertParticipantSchema>;
export type Participant = typeof participants.$inferSelect;

// Legacy User schema for compatibility
export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
