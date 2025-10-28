import React, { Suspense } from "react";
import { AuthStatus } from "./components/AuthStatus";
import { GroupMappings } from "./components/GroupMappings";
import { WebhookStatus } from "./components/WebhookStatus";
import { SyncDashboard } from "./components/SyncDashboard";
import { WebhookMonitor } from "./components/WebhookMonitor";
import { AnalyticsDashboard } from "./components/AnalyticsDashboard";

export default function IntegrationDashboard() {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            PCO → GoHighLevel Integration
          </h1>
          <p className="mt-2 text-gray-600">
            Sync Planning Center Online people and groups to GoHighLevel campaigns
          </p>
        </div>

        <div className="space-y-6">
          {/* Advanced Analytics Dashboard */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                Enterprise Analytics Dashboard
              </h2>
              <p className="text-sm text-gray-600">
                Real-time performance metrics, success rates, and system health monitoring
              </p>
            </div>
            <div className="p-6">
              <Suspense fallback={<div>Loading analytics...</div>}>
                <AnalyticsDashboard />
              </Suspense>
            </div>
          </div>

          {/* Real-Time Dashboard */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                Live Activity Monitor
              </h2>
              <p className="text-sm text-gray-600">
                Real-time monitoring of sync activities and system health
              </p>
            </div>
            <div className="p-6">
              <Suspense fallback={<div>Loading dashboard...</div>}>
                <SyncDashboard />
              </Suspense>
            </div>
          </div>

          {/* Authentication Status */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                Authentication Status
              </h2>
              <p className="text-sm text-gray-600">
                Connect your Planning Center and GoHighLevel accounts
              </p>
            </div>
            <div className="p-6">
              <Suspense fallback={<div>Loading authentication status...</div>}>
                <AuthStatus />
              </Suspense>
            </div>
          </div>

          {/* Webhook Configuration */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                Webhook Configuration
              </h2>
              <p className="text-sm text-gray-600">
                Configure Planning Center webhooks to trigger syncing
              </p>
            </div>
            <div className="p-6">
              <Suspense fallback={<div>Loading webhook status...</div>}>
                <WebhookStatus />
              </Suspense>
            </div>
          </div>

          {/* Advanced Webhook Management */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                Production Webhook System
              </h2>
              <p className="text-sm text-gray-600">
                Advanced webhook processing with retry logic, monitoring, and failure handling
              </p>
            </div>
            <div className="p-6">
              <Suspense fallback={<div>Loading webhook monitor...</div>}>
                <WebhookMonitor />
              </Suspense>
            </div>
          </div>

          {/* Group Mappings */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                Group Mappings
              </h2>
              <p className="text-sm text-gray-600">
                Configure which PCO groups sync to GHL tags and campaigns
              </p>
            </div>
            <div className="p-6">
              <Suspense fallback={<div>Loading group mappings...</div>}>
                <GroupMappings />
              </Suspense>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}