import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

// Advanced webhook management with retry logic and monitoring
const WebhookLogSchema = z.object({
  id: z.string(),
  event_type: z.string(),
  source: z.enum(['planning_center', 'gohighlevel']),
  payload: z.record(z.any()),
  status: z.enum(['pending', 'processing', 'completed', 'failed', 'retrying']),
  attempts: z.number().default(0),
  max_attempts: z.number().default(3),
  last_attempt_at: z.string().optional(),
  completed_at: z.string().optional(),
  error_message: z.string().optional(),
  created_at: z.string(),
});

type WebhookLog = z.infer<typeof WebhookLogSchema>;

// In-memory store (use database in production)
const webhookLogs = new Map<string, WebhookLog>();
const retryQueue: string[] = [];

// Webhook processor with retry logic
export class WebhookProcessor {
  static async processWebhook(
    eventType: string,
    source: 'planning_center' | 'gohighlevel',
    payload: Record<string, any>
  ): Promise<{ success: boolean; logId: string; error?: string }> {
    const logId = `wh_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const webhookLog: WebhookLog = {
      id: logId,
      event_type: eventType,
      source,
      payload,
      status: 'pending',
      attempts: 0,
      max_attempts: 3,
      created_at: new Date().toISOString(),
    };

    webhookLogs.set(logId, webhookLog);
    
    try {
      const result = await this.executeWebhook(webhookLog);
      
      if (result.success) {
        webhookLog.status = 'completed';
        webhookLog.completed_at = new Date().toISOString();
      } else {
        await this.handleFailure(webhookLog, result.error || 'Unknown error');
      }
      
      return { success: result.success, logId, error: result.error };
    } catch (error) {
      await this.handleFailure(webhookLog, error instanceof Error ? error.message : 'Unexpected error');
      return { success: false, logId, error: error instanceof Error ? error.message : 'Unexpected error' };
    }
  }

  private static async executeWebhook(log: WebhookLog): Promise<{ success: boolean; error?: string }> {
    log.status = 'processing';
    log.attempts += 1;
    log.last_attempt_at = new Date().toISOString();

    try {
      // Simulate different webhook processing scenarios
      switch (log.event_type) {
        case 'person.created':
        case 'person.updated':
          return await this.processPCOPersonEvent(log.payload);
        
        case 'contact.created':
        case 'contact.updated':
          return await this.processGHLContactEvent(log.payload);
          
        default:
          return { success: false, error: `Unsupported event type: ${log.event_type}` };
      }
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Processing failed' 
      };
    }
  }

  private static async processPCOPersonEvent(payload: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    // Simulate PCO person sync to GHL
    const delay = Math.random() * 2000 + 500; // 500-2500ms
    await new Promise(resolve => setTimeout(resolve, delay));
    
    // Simulate success rate of 85%
    const success = Math.random() > 0.15;
    
    if (!success) {
      const errors = [
        'GHL API rate limit exceeded',
        'Invalid email format in PCO data',
        'Duplicate contact detected',
        'Network timeout connecting to GHL',
        'Missing required field: phone_number'
      ];
      return { 
        success: false, 
        error: errors[Math.floor(Math.random() * errors.length)]
      };
    }
    
    return { success: true };
  }

  private static async processGHLContactEvent(payload: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    // Simulate GHL contact update to PCO
    const delay = Math.random() * 1500 + 300; // 300-1800ms
    await new Promise(resolve => setTimeout(resolve, delay));
    
    // Simulate success rate of 90%
    const success = Math.random() > 0.10;
    
    if (!success) {
      const errors = [
        'PCO API authentication failed',
        'Contact not found in PCO',
        'PCO API temporarily unavailable',
        'Invalid data format for PCO sync',
        'Permission denied for PCO person update'
      ];
      return { 
        success: false, 
        error: errors[Math.floor(Math.random() * errors.length)]
      };
    }
    
    return { success: true };
  }

  private static async handleFailure(log: WebhookLog, error: string): Promise<void> {
    log.error_message = error;
    
    if (log.attempts < log.max_attempts) {
      log.status = 'retrying';
      // Add to retry queue with exponential backoff
      const delayMs = Math.pow(2, log.attempts) * 1000; // 2s, 4s, 8s...
      setTimeout(() => {
        retryQueue.push(log.id);
      }, delayMs);
    } else {
      log.status = 'failed';
    }
  }

  static getWebhookLogs(): WebhookLog[] {
    return Array.from(webhookLogs.values()).sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  static getWebhookStats(): {
    total: number;
    completed: number;
    failed: number;
    pending: number;
    processing: number;
    retrying: number;
    successRate: number;
  } {
    const logs = this.getWebhookLogs();
    const stats = {
      total: logs.length,
      completed: logs.filter(l => l.status === 'completed').length,
      failed: logs.filter(l => l.status === 'failed').length,
      pending: logs.filter(l => l.status === 'pending').length,
      processing: logs.filter(l => l.status === 'processing').length,
      retrying: logs.filter(l => l.status === 'retrying').length,
      successRate: 0,
    };
    
    stats.successRate = stats.total > 0 ? (stats.completed / stats.total) * 100 : 0;
    return stats;
  }

  // Process retry queue
  static async processRetryQueue(): Promise<void> {
    while (retryQueue.length > 0) {
      const logId = retryQueue.shift();
      if (!logId) continue;
      
      const log = webhookLogs.get(logId);
      if (!log || log.status !== 'retrying') continue;
      
      const result = await this.executeWebhook(log);
      
      if (result.success) {
        log.status = 'completed';
        log.completed_at = new Date().toISOString();
      } else if (log.attempts >= log.max_attempts) {
        log.status = 'failed';
      } else {
        // Re-queue for another retry
        log.status = 'retrying';
        const delayMs = Math.pow(2, log.attempts) * 1000;
        setTimeout(() => {
          retryQueue.push(log.id);
        }, delayMs);
      }
    }
  }
}

// Start retry processor
setInterval(() => {
  WebhookProcessor.processRetryQueue();
}, 5000); // Check every 5 seconds

// API endpoints for webhook management
export async function GET(request: NextRequest): Promise<NextResponse> {
  const url = new URL(request.url);
  const action = url.searchParams.get('action');

  switch (action) {
    case 'logs':
      return NextResponse.json({
        success: true,
        data: WebhookProcessor.getWebhookLogs()
      });
    
    case 'stats':
      return NextResponse.json({
        success: true,
        data: WebhookProcessor.getWebhookStats()
      });
    
    default:
      return NextResponse.json({
        success: false,
        error: 'Invalid action parameter'
      }, { status: 400 });
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    
    // Simulate webhook processing
    const result = await WebhookProcessor.processWebhook(
      body.event_type,
      body.source,
      body.payload
    );
    
    return NextResponse.json({
      success: result.success,
      webhook_id: result.logId,
      error: result.error
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Invalid request'
    }, { status: 400 });
  }
}