import { createHmac } from "crypto";

/**
 * Verify PCO webhook signature
 */
export function verifyPCOWebhookSignature(
  payload: string, 
  signature: string | null
): boolean {
  if (!signature) return false;
  
  const webhookSecret = process.env.PCO_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.warn("PCO_WEBHOOK_SECRET not configured - skipping signature verification");
    return true; // Allow in development
  }

  const expectedSignature = createHmac("sha256", webhookSecret)
    .update(payload)
    .digest("hex");
    
  return signature === `sha256=${expectedSignature}`;
}

/**
 * Parse webhook event type from PCO payload
 */
export function parseWebhookEventType(payload: any): {
  action: "created" | "updated" | "deleted";
  resourceType: string;
} {
  // PCO webhook structure analysis
  // This would need to be adapted based on actual PCO webhook format
  const eventType = payload.event_type || "unknown";
  const parts = eventType.split(".");
  
  return {
    action: parts[parts.length - 1] as "created" | "updated" | "deleted",
    resourceType: parts.slice(0, -1).join("."),
  };
}

/**
 * Extract external user ID from request context
 * In a real app, this might come from JWT token, session, etc.
 */
export function getExternalUserIdFromRequest(headers: Headers): string {
  // For demo purposes, use a header or default value
  return headers.get("X-External-User-ID") || "demo-user-123";
}

/**
 * Rate limiting utility for webhook processing
 */
export class WebhookRateLimit {
  private static requests = new Map<string, number[]>();
  
  static isRateLimited(key: string, maxRequests = 100, windowMs = 60000): boolean {
    const now = Date.now();
    const requests = this.requests.get(key) || [];
    
    // Remove old requests outside window
    const validRequests = requests.filter(time => now - time < windowMs);
    
    if (validRequests.length >= maxRequests) {
      return true;
    }
    
    validRequests.push(now);
    this.requests.set(key, validRequests);
    return false;
  }
}