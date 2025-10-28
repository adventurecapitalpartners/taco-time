import { getAuthStatus, createAuthToken } from "@/app/server";

// GoHighLevel API types
interface GHLContact {
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  tags?: string[];
  customFields?: Record<string, any>;
  source?: string;
  dateAdded?: string;
}

// PCO API types
interface PCOPerson {
  id: string;
  attributes: {
    first_name: string;
    last_name: string;
    name: string;
    primary_email?: string;
    phone_number?: string;
    created_at: string;
    updated_at: string;
  };
  relationships?: {
    emails?: { data: Array<{ id: string }> };
    phone_numbers?: { data: Array<{ id: string }> };
  };
}

interface SyncPersonData {
  pcoPersonId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  groupIds?: string[];
}

interface SyncResult {
  success: boolean;
  ghlContactId?: string;
  action: "created" | "updated" | "skipped";
  error?: string;
}

/**
 * Sync a person from PCO to GoHighLevel
 */
export async function syncPersonToGHL(
  personData: SyncPersonData,
  externalUserId = "demo-user-123"
): Promise<SyncResult> {
  try {
    // Check if user has authenticated GHL
    const ghlAuth = await getAuthStatus("gohighlevel", externalUserId);
    if (!ghlAuth.isAuthenticated) {
      throw new Error("GoHighLevel not authenticated for user");
    }

    // Get group mappings to determine tags and campaigns
    const mappings = await getGroupMappings();
    const tagsToApply = getTagsForPerson(personData, mappings);

    // Check if contact already exists
    const existingContact = await findGHLContactByEmail(personData.email, externalUserId);
    
    if (existingContact) {
      // Update existing contact
      const updated = await updateGHLContact(existingContact.id!, {
        ...personData,
        tags: [...(existingContact.tags || []), ...tagsToApply],
      }, externalUserId);
      
      return {
        success: true,
        ghlContactId: updated.id,
        action: "updated",
      };
    } else {
      // Create new contact
      const created = await createGHLContact({
        ...personData,
        tags: tagsToApply,
      }, externalUserId);
      
      return {
        success: true,
        ghlContactId: created.id,
        action: "created",
      };
    }
    
  } catch (error) {
    console.error("GHL sync error:", error);
    return {
      success: false,
      action: "skipped",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Find GHL contact by email using Pipedream API
 */
async function findGHLContactByEmail(
  email: string,
  externalUserId: string
): Promise<GHLContact | null> {
  try {
    // Get GHL auth token via Pipedream Connect
    const tokenResponse = await createAuthToken("gohighlevel", externalUserId, true);
    if (!tokenResponse.credentials?.access_token) {
      throw new Error("No GoHighLevel access token available");
    }

    // Use Pipedream to call GHL API - search contacts by email
    const response = await fetch(`https://services.leadconnectorhq.com/contacts/search/duplicate`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${tokenResponse.credentials.access_token}`,
        "Content-Type": "application/json",
        "Version": "2021-07-28"
      },
      body: JSON.stringify({
        email: email
      })
    });

    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`GHL API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const contacts = data.contacts || [];
    
    if (contacts.length === 0) return null;
    
    // Return the first matching contact
    const contact = contacts[0];
    return {
      id: contact.id,
      firstName: contact.firstName || "",
      lastName: contact.lastName || "",
      email: contact.email || email,
      phone: contact.phone || "",
      tags: contact.tags || [],
      customFields: contact.customFields || {},
      source: contact.source || "pco_sync",
      dateAdded: contact.dateAdded
    };

  } catch (error) {
    console.error("Error finding GHL contact:", error);
    return null;
  }
}

/**
 * Create new contact in GoHighLevel using Pipedream API
 */
async function createGHLContact(
  contactData: GHLContact,
  externalUserId: string
): Promise<GHLContact> {
  try {
    const tokenResponse = await createAuthToken("gohighlevel", externalUserId, true);
    if (!tokenResponse.credentials?.access_token) {
      throw new Error("No GoHighLevel access token available");
    }

    // Prepare contact payload for GHL API
    const contactPayload = {
      firstName: contactData.firstName,
      lastName: contactData.lastName,
      email: contactData.email,
      phone: contactData.phone || "",
      tags: contactData.tags || [],
      customFields: contactData.customFields || {},
      source: "pco_integration"
    };

    const response = await fetch(`https://services.leadconnectorhq.com/contacts/`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${tokenResponse.credentials.access_token}`,
        "Content-Type": "application/json",
        "Version": "2021-07-28"
      },
      body: JSON.stringify(contactPayload)
    });

    if (!response.ok) {
      throw new Error(`Failed to create GHL contact: ${response.status} ${response.statusText}`);
    }

    const createdContact = await response.json();
    console.log("Successfully created GHL contact:", createdContact.contact?.id);

    return {
      id: createdContact.contact?.id,
      firstName: createdContact.contact?.firstName || contactData.firstName,
      lastName: createdContact.contact?.lastName || contactData.lastName,
      email: createdContact.contact?.email || contactData.email,
      phone: createdContact.contact?.phone || contactData.phone,
      tags: createdContact.contact?.tags || contactData.tags,
      customFields: createdContact.contact?.customFields || contactData.customFields,
      source: "pco_integration",
      dateAdded: createdContact.contact?.dateAdded || new Date().toISOString()
    };

  } catch (error) {
    console.error("Error creating GHL contact:", error);
    throw error;
  }
}

/**
 * Update existing contact in GoHighLevel
 */
async function updateGHLContact(
  contactId: string,
  contactData: Partial<GHLContact>,
  externalUserId: string
): Promise<GHLContact> {
  // Mock implementation - in reality this would call GHL API
  console.log("Updating GHL contact:", contactId, contactData);
  
  return {
    id: contactId,
    ...contactData,
  } as GHLContact;
}

/**
 * Get group mappings configuration
 */
async function getGroupMappings(): Promise<Record<string, any>> {
  // This would typically come from a database or config file
  return {
    "pco_group_volunteers": {
      ghl_campaign: "volunteer_campaign",
      tags: ["volunteer", "active"],
      enabled: true,
    },
    "pco_group_small_groups": {
      ghl_campaign: "small_group_campaign", 
      tags: ["small_group", "community"],
      enabled: true,
    },
  };
}

/**
 * Determine which tags to apply based on group memberships
 */
function getTagsForPerson(
  personData: SyncPersonData,
  mappings: Record<string, any>
): string[] {
  const tags: string[] = ["pco_sync"]; // Always add source tag
  
  if (personData.groupIds) {
    for (const groupId of personData.groupIds) {
      const mapping = mappings[`pco_group_${groupId}`];
      if (mapping?.enabled && mapping.tags) {
        tags.push(...mapping.tags);
      }
    }
  }
  
  // Remove duplicates using Array.from instead of spread operator
  return Array.from(new Set(tags));
}