import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { syncPersonToGHL } from "@/app/lib/ghl-sync";
import { verifyPCOWebhookSignature } from "@/app/lib/webhook-utils";

// PCO webhook event schema
const PCOWebhookEventSchema = z.object({
  data: z.object({
    type: z.string(),
    id: z.string(),
    attributes: z.record(z.any()),
    relationships: z.record(z.any()).optional(),
  }),
});

// PCO Person schema for webhook data
const PCOPersonSchema = z.object({
  id: z.string(),
  attributes: z.object({
    first_name: z.string().optional(),
    last_name: z.string().optional(),
    name: z.string().optional(),
    nickname: z.string().optional(),
    primary_email: z.string().email().optional(),
    phone_number: z.string().optional(),
    created_at: z.string(),
    updated_at: z.string(),
  }),
});

/**
 * PCO Webhook Handler
 * Processes Planning Center Online webhooks and syncs data to GoHighLevel
 */
export async function POST(request: NextRequest) {
  try {
    // Verify webhook signature
    const signature = request.headers.get("X-PCO-Webhook-Signature");
    const body = await request.text();
    
    if (!verifyPCOWebhookSignature(body, signature)) {
      console.error("Invalid PCO webhook signature");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    // Parse webhook payload
    const webhookData = JSON.parse(body);
    const event = PCOWebhookEventSchema.parse(webhookData);
    
    console.log(`Received PCO webhook: ${event.data.type} for ${event.data.id}`);

    // Handle different event types
    switch (event.data.type) {
      case "Person":
        await handlePersonEvent(event.data);
        break;
      
      case "GroupMembership":
        await handleGroupMembershipEvent(event.data);
        break;
        
      default:
        console.log(`Unhandled event type: ${event.data.type}`);
    }

    return NextResponse.json({ 
      success: true, 
      message: `Processed ${event.data.type} event` 
    });

  } catch (error) {
    console.error("PCO webhook processing error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" }, 
      { status: 500 }
    );
  }
}

/**
 * Handle Person creation/update events
 */
async function handlePersonEvent(eventData: any) {
  try {
    const person = PCOPersonSchema.parse(eventData);
    
    // Skip if no email (required for GHL contact)
    if (!person.attributes.primary_email) {
      console.log(`Skipping person ${person.id} - no email address`);
      return;
    }

    // Sync person to GoHighLevel
    const syncResult = await syncPersonToGHL({
      pcoPersonId: person.id,
      firstName: person.attributes.first_name || "",
      lastName: person.attributes.last_name || "",
      email: person.attributes.primary_email,
      phone: person.attributes.phone_number || "",
    });

    console.log(`Person sync result for ${person.id}:`, syncResult);
    
  } catch (error) {
    console.error("Error handling person event:", error);
    throw error;
  }
}

/**
 * Handle GroupMembership creation/deletion events
 */
async function handleGroupMembershipEvent(eventData: any) {
  try {
    const membership = eventData;
    
    // Extract person and group IDs from relationships
    const personId = membership.relationships?.person?.data?.id;
    const groupId = membership.relationships?.group?.data?.id;
    
    if (!personId || !groupId) {
      console.log("Missing person or group ID in membership event");
      return;
    }

    // Determine if this is an add or remove event based on webhook context
    // In a real implementation, you'd check the webhook event type or action
    const isJoining = true; // This would come from the webhook payload
    
    if (isJoining) {
      await handleGroupJoin(personId, groupId);
    } else {
      await handleGroupLeave(personId, groupId);
    }
    
  } catch (error) {
    console.error("Error handling group membership event:", error);
    throw error;
  }
}

/**
 * Handle when someone joins a PCO group
 */
async function handleGroupJoin(personId: string, groupId: string) {
  console.log(`Person ${personId} joined group ${groupId}`);
  
  // TODO: Implement group-to-campaign mapping logic
  // 1. Check if group is mapped to GHL campaign
  // 2. Get person details from PCO API
  // 3. Add person to GHL campaign with appropriate tags
}

/**
 * Handle when someone leaves a PCO group  
 */
async function handleGroupLeave(personId: string, groupId: string) {
  console.log(`Person ${personId} left group ${groupId}`);
  
  // TODO: Implement removal logic
  // 1. Check group mapping configuration
  // 2. Remove tags or update status in GHL
}

/**
 * GET handler for webhook testing/health check
 */
export async function GET() {
  return NextResponse.json({
    status: "PCO webhook endpoint active",
    timestamp: new Date().toISOString(),
  });
}