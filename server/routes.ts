import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertMeetingSchema } from "@shared/schema";
import { PuppeteerService } from "./services/puppeteer-service";
import { z } from "zod";

const puppeteerService = new PuppeteerService();

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // WebSocket server setup
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws) => {
    console.log('WebSocket client connected');
    puppeteerService.addWebSocketClient(ws);
    
    ws.on('close', () => {
      console.log('WebSocket client disconnected');
      puppeteerService.removeWebSocketClient(ws);
    });
  });

  // Create a new meeting
  app.post('/api/meetings', async (req, res) => {
    try {
      const { meetingId, password } = insertMeetingSchema.parse(req.body);
      const meeting = await storage.createMeeting(meetingId, password || undefined);
      res.json(meeting);
    } catch (error) {
      res.status(400).json({ message: 'Invalid meeting data', error: (error as Error).message });
    }
  });

  // Get meeting details
  app.get('/api/meetings/:meetingId', async (req, res) => {
    try {
      const meeting = await storage.getMeeting(req.params.meetingId);
      if (!meeting) {
        return res.status(404).json({ message: 'Meeting not found' });
      }
      res.json(meeting);
    } catch (error) {
      res.status(500).json({ message: 'Failed to get meeting', error: (error as Error).message });
    }
  });

  // Add participants to a meeting
  app.post('/api/meetings/:meetingId/participants', async (req, res) => {
    try {
      const { participantNames } = z.object({
        participantNames: z.array(z.string())
      }).parse(req.body);
      
      const participants = await storage.addParticipants(req.params.meetingId, participantNames);
      res.json(participants);
    } catch (error) {
      res.status(400).json({ message: 'Invalid participant data', error: (error as Error).message });
    }
  });

  // Get participants for a meeting
  app.get('/api/meetings/:meetingId/participants', async (req, res) => {
    try {
      const participants = await storage.getParticipants(req.params.meetingId);
      res.json(participants);
    } catch (error) {
      res.status(500).json({ message: 'Failed to get participants', error: (error as Error).message });
    }
  });

  // Start automation for a meeting
  app.post('/api/meetings/:meetingId/start-automation', async (req, res) => {
    try {
      const meeting = await storage.getMeeting(req.params.meetingId);
      if (!meeting) {
        return res.status(404).json({ message: 'Meeting not found' });
      }

      const participants = await storage.getParticipants(req.params.meetingId);
      
      // Start automation for each participant (non-blocking)
      for (const participant of participants) {
        puppeteerService.joinMeeting(
          participant.id,
          meeting.meetingId,
          meeting.password || '',
          participant.name
        ).catch(console.error);
      }
      
      res.json({ message: 'Automation started', participantCount: participants.length });
    } catch (error) {
      res.status(500).json({ message: 'Failed to start automation', error: (error as Error).message });
    }
  });

  // Stop automation for a meeting
  app.post('/api/meetings/:meetingId/stop-automation', async (req, res) => {
    try {
      const participants = await storage.getParticipants(req.params.meetingId);
      
      for (const participant of participants) {
        await puppeteerService.stopParticipant(participant.id);
      }
      
      res.json({ message: 'Automation stopped' });
    } catch (error) {
      res.status(500).json({ message: 'Failed to stop automation', error: (error as Error).message });
    }
  });

  // Retry a specific participant
  app.post('/api/participants/:participantId/retry', async (req, res) => {
    try {
      const participant = await storage.getParticipant(req.params.participantId);
      if (!participant) {
        return res.status(404).json({ message: 'Participant not found' });
      }

      const meeting = await storage.getMeeting(participant.meetingId);
      if (!meeting) {
        return res.status(404).json({ message: 'Meeting not found' });
      }

      // Reset participant status and retry
      await storage.updateParticipantStatus(participant.id, 'pending');
      
      puppeteerService.joinMeeting(
        participant.id,
        meeting.meetingId,
        meeting.password || '',
        participant.name
      ).catch(console.error);
      
      res.json({ message: 'Retry started' });
    } catch (error) {
      res.status(500).json({ message: 'Failed to retry participant', error: (error as Error).message });
    }
  });

  return httpServer;
}
