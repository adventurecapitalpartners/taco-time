import { createAuthToken } from "@/app/server";

// PCO API types
interface PCOGroup {
  id: string;
  attributes: {
    name: string;
    description?: string;
    public_church_center_web_url?: string;
    schedule?: string;
    location?: string;
    created_at: string;
    updated_at: string;
  };
}

interface PCOPerson {
  id: string;
  attributes: {
    first_name?: string;
    last_name?: string;
    name: string;
    nickname?: string;
    created_at: string;
    updated_at: string;
  };
}

interface PCOEmail {
  id: string;
  attributes: {
    address: string;
    primary: boolean;
    location: string;
  };
}

/**
 * Get PCO person details with email addresses
 */
export async function getPCOPerson(
  personId: string,
  externalUserId: string
): Promise<PCOPerson & { emails: PCOEmail[] } | null> {
  try {
    const tokenResponse = await createAuthToken("planning_center", externalUserId, true);
    if (!tokenResponse.credentials?.access_token) {
      throw new Error("No Planning Center access token available");
    }

    // Fetch person details
    const personResponse = await fetch(
      `https://api.planningcenteronline.com/people/v2/people/${personId}?include=emails`,
      {
        headers: {
          "Authorization": `Bearer ${tokenResponse.credentials.access_token}`,
          "Content-Type": "application/json"
        }
      }
    );

    if (!personResponse.ok) {
      if (personResponse.status === 404) return null;
      throw new Error(`PCO API error: ${personResponse.status} ${personResponse.statusText}`);
    }

    const personData = await personResponse.json();
    const person = personData.data;
    const emails = personData.included?.filter((item: any) => item.type === "Email") || [];

    return {
      id: person.id,
      attributes: person.attributes,
      emails: emails.map((email: any) => ({
        id: email.id,
        attributes: email.attributes
      }))
    };

  } catch (error) {
    console.error("Error fetching PCO person:", error);
    return null;
  }
}

/**
 * Get all groups for a PCO person
 */
export async function getPCOPersonGroups(
  personId: string,
  externalUserId: string
): Promise<PCOGroup[]> {
  try {
    const tokenResponse = await createAuthToken("planning_center", externalUserId, true);
    if (!tokenResponse.credentials?.access_token) {
      throw new Error("No Planning Center access token available");
    }

    const response = await fetch(
      `https://api.planningcenteronline.com/groups/v2/people/${personId}/groups`,
      {
        headers: {
          "Authorization": `Bearer ${tokenResponse.credentials.access_token}`,
          "Content-Type": "application/json"
        }
      }
    );

    if (!response.ok) {
      throw new Error(`PCO Groups API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.data || [];

  } catch (error) {
    console.error("Error fetching PCO person groups:", error);
    return [];
  }
}

/**
 * Get all PCO groups (for mapping configuration)
 */
export async function getAllPCOGroups(
  externalUserId: string,
  limit = 100
): Promise<PCOGroup[]> {
  try {
    const tokenResponse = await createAuthToken("planning_center", externalUserId, true);
    if (!tokenResponse.credentials?.access_token) {
      throw new Error("No Planning Center access token available");
    }

    const response = await fetch(
      `https://api.planningcenteronline.com/groups/v2/groups?per_page=${limit}&order=name`,
      {
        headers: {
          "Authorization": `Bearer ${tokenResponse.credentials.access_token}`,
          "Content-Type": "application/json"
        }
      }
    );

    if (!response.ok) {
      throw new Error(`PCO Groups API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.data || [];

  } catch (error) {
    console.error("Error fetching PCO groups:", error);
    return [];
  }
}

/**
 * Test PCO API connection
 */
export async function testPCOConnection(externalUserId: string): Promise<{
  success: boolean;
  organization?: string;
  error?: string;
}> {
  try {
    const tokenResponse = await createAuthToken("planning_center", externalUserId, true);
    if (!tokenResponse.credentials?.access_token) {
      return { success: false, error: "No access token available" };
    }

    const response = await fetch(
      "https://api.planningcenteronline.com/people/v2/me",
      {
        headers: {
          "Authorization": `Bearer ${tokenResponse.credentials.access_token}`,
          "Content-Type": "application/json"
        }
      }
    );

    if (!response.ok) {
      return { 
        success: false, 
        error: `API error: ${response.status} ${response.statusText}` 
      };
    }

    const data = await response.json();
    const orgName = data.data?.relationships?.organization?.data?.id || "Unknown";

    return {
      success: true,
      organization: orgName
    };

  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }
}