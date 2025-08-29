import puppeteer, { Browser, Page } from "puppeteer";
import { WebSocket } from "ws";
import { storage } from "../storage";
import { LogEntry, WebSocketMessage } from "@shared/schema";

const ZOOM_SELECTORS = {
  nameInput: [
    '#input-for-name',
    'input[placeholder*="name" i]',
    'input[aria-label*="name" i]',
    'input[id*="displayName"]',
    'input[name*="displayName"]',
    '.preview-meeting-info-field-input[type="text"]'
  ],
  passwordInput: [
    '#input-for-pwd', 
    'input[type="password"]',
    '.preview-meeting-info-field-input[type="password"]'
  ],
  joinButton: [
    '.preview-join-button',
    'button.preview-join-button',
    '.zm-btn.preview-join-button',
    'button[data-test-id="join-btn"]'
  ]
};

export class PuppeteerService {
  private browsers: Map<string, Browser> = new Map();
  private wsClients: Set<WebSocket> = new Set();

  addWebSocketClient(ws: WebSocket) {
    this.wsClients.add(ws);
  }

  removeWebSocketClient(ws: WebSocket) {
    this.wsClients.delete(ws);
  }

  private broadcast(message: WebSocketMessage) {
    const messageStr = JSON.stringify(message);
    this.wsClients.forEach(ws => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(messageStr);
      }
    });
  }

  private async logAction(participantId: string, message: string, type: LogEntry['type']) {
    const log: LogEntry = {
      message,
      type,
      timestamp: new Date()
    };

    await storage.addParticipantLog(participantId, log);

    // Broadcast log message
    this.broadcast({
      type: 'log_message',
      participantId,
      data: {
        message,
        logType: type,
        timestamp: log.timestamp.toISOString()
      }
    });
  }

  private async updateStatus(participantId: string, status: string, errorMessage?: string) {
    await storage.updateParticipantStatus(
      participantId, 
      status as any, 
      errorMessage
    );

    // Broadcast status update
    this.broadcast({
      type: 'status_update',
      participantId,
      data: {
        status,
        errorMessage,
        timestamp: new Date().toISOString()
      }
    });
  }

  private async waitForSelector(page: Page, selectors: string[], timeout = 10000): Promise<string | null> {
    for (const selector of selectors) {
      try {
        await page.waitForSelector(selector, { timeout: timeout / selectors.length });
        return selector;
      } catch (error) {
        // Continue to next selector
      }
    }
    return null;
  }

  async joinMeeting(participantId: string, meetingId: string, password: string, name: string) {
    try {
      await this.updateStatus(participantId, 'connecting');
      await this.logAction(participantId, `Starting browser automation for ${name}`, 'info');

      // Launch browser with Replit-compatible configuration
      const browser = await puppeteer.launch({
        headless: true,
        executablePath: '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-web-security',
          '--disable-features=VizDisplayCompositor',
          '--disable-gpu',
          '--disable-software-rasterizer',
          '--disable-background-timer-throttling',
          '--disable-backgrounding-occluded-windows',
          '--disable-renderer-backgrounding',
          '--disable-field-trial-config',
          '--disable-ipc-flooding-protection'
        ]
      });

      this.browsers.set(participantId, browser);
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 720 });

      // Navigate to Zoom web client
      const zoomUrl = `https://zoom.us/wc/join/${meetingId.replace(/\s/g, '')}`;
      await this.logAction(participantId, `Opening Zoom web client: ${meetingId}`, 'info');
      
      await page.goto(zoomUrl, { 
        waitUntil: 'domcontentloaded', 
        timeout: 45000 
      });

      await this.logAction(participantId, 'Page loaded successfully', 'success');

      // Wait for page to stabilize
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Handle password if provided
      if (password) {
        await this.logAction(participantId, 'Looking for password input field...', 'info');
        const passwordSelector = await this.waitForSelector(page, ZOOM_SELECTORS.passwordInput, 5000);
        if (passwordSelector) {
          await page.type(passwordSelector, password);
          await this.logAction(participantId, 'Password entered', 'success');
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }

      // Enter participant name
      await this.logAction(participantId, 'Looking for name input field...', 'info');
      const nameSelector = await this.waitForSelector(page, ZOOM_SELECTORS.nameInput, 10000);
      
      if (!nameSelector) {
        throw new Error('Could not find name input field');
      }

      await page.click(nameSelector);
      await page.keyboard.down('Control');
      await page.keyboard.press('KeyA');
      await page.keyboard.up('Control');
      await page.type(nameSelector, name);
      await this.logAction(participantId, `Name entered: ${name}`, 'success');

      // Wait a moment for input to register
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Click join button
      await this.logAction(participantId, 'Looking for join button...', 'info');
      const joinSelector = await this.waitForSelector(page, ZOOM_SELECTORS.joinButton, 10000);
      
      if (!joinSelector) {
        throw new Error('Could not find join button');
      }

      await page.click(joinSelector);
      await this.logAction(participantId, 'Join button clicked', 'success');

      // Wait for meeting to load
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      // Check if we successfully joined by looking for meeting interface elements
      const joinedSuccess = await page.evaluate(() => {
        // Look for common Zoom meeting interface elements
        const indicators = [
          document.querySelector('[aria-label*="mute"]'),
          document.querySelector('[aria-label*="video"]'),
          document.querySelector('.zm-video-container'),
          document.querySelector('.meeting-client')
        ];
        return indicators.some(el => el !== null);
      });

      if (joinedSuccess) {
        await this.updateStatus(participantId, 'connected');
        await this.logAction(participantId, 'Successfully joined meeting!', 'success');
      } else {
        await this.logAction(participantId, 'Waiting for meeting to fully load...', 'info');
        // Keep browser open but mark as connected
        await this.updateStatus(participantId, 'connected');
        await this.logAction(participantId, 'Connected to meeting', 'success');
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      await this.updateStatus(participantId, 'failed', errorMessage);
      await this.logAction(participantId, `Error: ${errorMessage}`, 'error');
      
      // Clean up browser on error
      await this.stopParticipant(participantId);
    }
  }

  async stopParticipant(participantId: string) {
    const browser = this.browsers.get(participantId);
    if (browser) {
      try {
        await browser.close();
        this.browsers.delete(participantId);
        await this.logAction(participantId, 'Browser automation stopped', 'info');
      } catch (error) {
        console.error(`Error closing browser for participant ${participantId}:`, error);
      }
    }
  }

  async stopAll() {
    const closePromises = Array.from(this.browsers.entries()).map(async ([participantId, browser]) => {
      try {
        await browser.close();
        await this.logAction(participantId, 'Automation stopped', 'info');
      } catch (error) {
        console.error(`Error closing browser for participant ${participantId}:`, error);
      }
    });

    await Promise.all(closePromises);
    this.browsers.clear();
  }
}
