import { 
  meetings, 
  participants, 
  users,
  type Meeting, 
  type Participant, 
  type InsertMeeting, 
  type InsertParticipant,
  type User,
  type InsertUser,
  type LogEntry 
} from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";

export interface IStorage {
  // Legacy user methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Meeting methods
  createMeeting(meetingId: string, password?: string): Promise<Meeting>;
  getMeeting(id: string): Promise<Meeting | undefined>;
  updateMeetingStatus(id: string, status: "active" | "completed" | "failed"): Promise<void>;
  
  // Participant methods
  addParticipants(meetingId: string, participantNames: string[]): Promise<Participant[]>;
  getParticipants(meetingId: string): Promise<Participant[]>;
  updateParticipantStatus(
    participantId: string, 
    status: "pending" | "connecting" | "connected" | "failed" | "disconnected",
    errorMessage?: string
  ): Promise<void>;
  addParticipantLog(participantId: string, log: LogEntry): Promise<void>;
  getParticipant(id: string): Promise<Participant | undefined>;
}

export class DatabaseStorage implements IStorage {
  // Legacy user methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  // Meeting methods
  async createMeeting(meetingId: string, password?: string): Promise<Meeting> {
    const [meeting] = await db
      .insert(meetings)
      .values({ meetingId, password })
      .returning();
    return meeting;
  }

  async getMeeting(id: string): Promise<Meeting | undefined> {
    const [meeting] = await db.select().from(meetings).where(eq(meetings.id, id));
    return meeting || undefined;
  }

  async updateMeetingStatus(id: string, status: "active" | "completed" | "failed"): Promise<void> {
    await db
      .update(meetings)
      .set({ status })
      .where(eq(meetings.id, id));
  }

  // Participant methods
  async addParticipants(meetingId: string, participantNames: string[]): Promise<Participant[]> {
    const participantData = participantNames.map(name => ({
      meetingId,
      name: name.trim(),
      status: "pending" as const,
    }));

    const newParticipants = await db
      .insert(participants)
      .values(participantData)
      .returning();
    
    return newParticipants;
  }

  async getParticipants(meetingId: string): Promise<Participant[]> {
    return await db
      .select()
      .from(participants)
      .where(eq(participants.meetingId, meetingId));
  }

  async updateParticipantStatus(
    participantId: string, 
    status: "pending" | "connecting" | "connected" | "failed" | "disconnected",
    errorMessage?: string
  ): Promise<void> {
    await db
      .update(participants)
      .set({ status, errorMessage })
      .where(eq(participants.id, participantId));
  }

  async addParticipantLog(participantId: string, log: LogEntry): Promise<void> {
    const [participant] = await db
      .select()
      .from(participants)
      .where(eq(participants.id, participantId));
    
    if (participant) {
      const currentLogs = participant.logs || [];
      const updatedLogs = [...currentLogs, log];
      
      await db
        .update(participants)
        .set({ logs: updatedLogs })
        .where(eq(participants.id, participantId));
    }
  }

  async getParticipant(id: string): Promise<Participant | undefined> {
    const [participant] = await db.select().from(participants).where(eq(participants.id, id));
    return participant || undefined;
  }
}

export const storage = new DatabaseStorage();
