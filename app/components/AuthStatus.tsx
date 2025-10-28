"use client";

import { useState, useEffect } from "react";
import { createAuthToken, getAuthStatus } from "@/app/server";

interface AuthState {
  pco: { isAuthenticated: boolean; accounts: any[] };
  ghl: { isAuthenticated: boolean; accounts: any[] };
  loading: boolean;
}

export function AuthStatus() {
  const [authState, setAuthState] = useState<AuthState>({
    pco: { isAuthenticated: false, accounts: [] },
    ghl: { isAuthenticated: false, accounts: [] },
    loading: true,
  });

  const externalUserId = "demo-user-123"; // In real app, get from session

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const [pcoAuth, ghlAuth] = await Promise.all([
        getAuthStatus("planning_center", externalUserId),
        getAuthStatus("gohighlevel", externalUserId),
      ]);

      setAuthState({
        pco: pcoAuth,
        ghl: ghlAuth,
        loading: false,
      });
    } catch (error) {
      console.error("Error checking auth status:", error);
      setAuthState(prev => ({ ...prev, loading: false }));
    }
  };

  const handleConnect = async (app: "planning_center" | "gohighlevel") => {
    try {
      const tokenResponse = await createAuthToken(app, externalUserId);
      
      if (tokenResponse && 'connect_token' in tokenResponse && tokenResponse.connect_token) {
        // Open Pipedream Connect popup
        const popup = window.open(
          `https://api.pipedream.com/connect/oauth/start?token=${tokenResponse.connect_token}`,
          "pipedream-connect",
          "width=500,height=600"
        );

        // Listen for popup completion
        const checkClosed = setInterval(() => {
          if (popup?.closed) {
            clearInterval(checkClosed);
            // Refresh auth status after connection
            setTimeout(checkAuthStatus, 1000);
          }
        }, 1000);
      }
    } catch (error) {
      console.error(`Error connecting to ${app}:`, error);
    }
  };

  if (authState.loading) {
    return <div className="animate-pulse">Loading authentication status...</div>;
  }

  return (
    <div className="space-y-4">
      {/* Planning Center Status */}
      <div className="flex items-center justify-between p-4 border rounded-lg">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
            <span className="text-white font-semibold">PCO</span>
          </div>
          <div>
            <h3 className="font-medium">Planning Center Online</h3>
            <p className="text-sm text-gray-600">
              {authState.pco.isAuthenticated
                ? `Connected (${authState.pco.accounts.length} account${authState.pco.accounts.length !== 1 ? 's' : ''})`
                : "Not connected"
              }
            </p>
          </div>
        </div>
        <div>
          {authState.pco.isAuthenticated ? (
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-sm text-green-600">Connected</span>
            </div>
          ) : (
            <button
              onClick={() => handleConnect("planning_center")}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Connect PCO
            </button>
          )}
        </div>
      </div>

      {/* GoHighLevel Status */}
      <div className="flex items-center justify-between p-4 border rounded-lg">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center">
            <span className="text-white font-semibold">GHL</span>
          </div>
          <div>
            <h3 className="font-medium">GoHighLevel</h3>
            <p className="text-sm text-gray-600">
              {authState.ghl.isAuthenticated
                ? `Connected (${authState.ghl.accounts.length} account${authState.ghl.accounts.length !== 1 ? 's' : ''})`
                : "Not connected"
              }
            </p>
          </div>
        </div>
        <div>
          {authState.ghl.isAuthenticated ? (
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-sm text-green-600">Connected</span>
            </div>
          ) : (
            <button
              onClick={() => handleConnect("gohighlevel")}
              className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors"
            >
              Connect GHL
            </button>
          )}
        </div>
      </div>

      {/* Integration Status */}
      {authState.pco.isAuthenticated && authState.ghl.isAuthenticated && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-green-800 font-medium">Integration Ready</span>
          </div>
          <p className="text-sm text-green-700 mt-1">
            Both accounts are connected. Configure webhooks and group mappings below.
          </p>
        </div>
      )}
    </div>
  );
}