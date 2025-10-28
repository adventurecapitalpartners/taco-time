"use server";

import {
  PipedreamClient,
  type CreateTokenOpts,
  type CreateTokenResponse,
} from "@pipedream/sdk/server";
import { z } from "zod";

// Environment validation schema
const envSchema = z.object({
  PIPEDREAM_CLIENT_ID: z.string().min(1, "PIPEDREAM_CLIENT_ID is required"),
  PIPEDREAM_CLIENT_SECRET: z.string().min(1, "PIPEDREAM_CLIENT_SECRET is required"),
  NEXT_PUBLIC_PIPEDREAM_PROJECT_ID: z.string().min(1, "PIPEDREAM_PROJECT_ID is required"),
  PIPEDREAM_PROJECT_ENVIRONMENT: z.enum(["development", "production"]),
  PIPEDREAM_ALLOWED_ORIGINS: z.string().optional(),
});

// Validate and extract environment variables
const env = envSchema.parse({
  PIPEDREAM_CLIENT_ID: process.env.PIPEDREAM_CLIENT_ID,
  PIPEDREAM_CLIENT_SECRET: process.env.PIPEDREAM_CLIENT_SECRET,
  NEXT_PUBLIC_PIPEDREAM_PROJECT_ID: process.env.NEXT_PUBLIC_PIPEDREAM_PROJECT_ID,
  PIPEDREAM_PROJECT_ENVIRONMENT: process.env.PIPEDREAM_PROJECT_ENVIRONMENT,
  PIPEDREAM_ALLOWED_ORIGINS: process.env.PIPEDREAM_ALLOWED_ORIGINS,
});

// Initialize Pipedream client
const pd = new PipedreamClient({
  projectId: env.NEXT_PUBLIC_PIPEDREAM_PROJECT_ID,
  clientId: env.PIPEDREAM_CLIENT_ID,
  clientSecret: env.PIPEDREAM_CLIENT_SECRET,
  environment: env.PIPEDREAM_PROJECT_ENVIRONMENT,
  allowedOrigins: env.PIPEDREAM_ALLOWED_ORIGINS 
    ? JSON.parse(env.PIPEDREAM_ALLOWED_ORIGINS) 
    : undefined,
});

/**
 * Create authentication token for a specific app and external user
 */
export async function createAuthToken(
  appSlug: "planning_center" | "gohighlevel",
  externalUserId: string,
  includeCredentials = false
): Promise<CreateTokenResponse> {
  const opts: CreateTokenOpts = {
    app: appSlug,
    external_user_id: externalUserId,
    include_credentials: includeCredentials,
  };

  return await pd.createToken(opts);
}

/**
 * Get authentication status for a user and app
 */
export async function getAuthStatus(
  appSlug: "planning_center" | "gohighlevel", 
  externalUserId: string
) {
  try {
    const accounts = await pd.accounts.list({
      app: appSlug,
      external_user_id: externalUserId,
    });
    
    return {
      isAuthenticated: accounts.data && accounts.data.length > 0,
      accounts: accounts.data || [],
    };
  } catch (error) {
    console.error(`Error checking auth status for ${appSlug}:`, error);
    return {
      isAuthenticated: false,
      accounts: [],
    };
  }
}

/**
 * Disconnect account for a user and app
 */
export async function disconnectAccount(
  appSlug: "planning_center" | "gohighlevel",
  externalUserId: string,
  accountId: string
) {
  try {
    await pd.accounts.delete({
      id: accountId,
    });
    return { success: true };
  } catch (error) {
    console.error(`Error disconnecting ${appSlug} account:`, error);
    return { success: false, error: error.message };
  }
}

/**
 * Get app information
 */
export async function getAppInfo(appSlug: "planning_center" | "gohighlevel") {
  try {
    const app = await pd.apps.get({ slug: appSlug });
    return app;
  } catch (error) {
    console.error(`Error getting app info for ${appSlug}:`, error);
    throw error;
  }
}