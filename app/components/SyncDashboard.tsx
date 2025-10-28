"use client";

import { useState, useEffect } from "react";
import { Activity, CheckCircle, AlertCircle, Clock, Users, Zap } from "lucide-react";

interface SyncActivity {
  id: string;
  timestamp: string;
  type: "sync" | "error" | "webhook" | "mapping";
  title: string;
  description: string;
  status: "success" | "error" | "pending";
  details?: Record<string, any>;
}

interface SyncStats {
  totalSyncs: number;
  successfulSyncs: number;
  failedSyncs: number;
  lastSyncTime?: string;
  activeMappings: number;
  pendingWebhooks: number;
}

export function SyncDashboard() {
  const [activities, setActivities] = useState<SyncActivity[]>([]);
  const [stats, setStats] = useState<SyncStats>({
    totalSyncs: 0,
    successfulSyncs: 0,
    failedSyncs: 0,
    activeMappings: 0,
    pendingWebhooks: 0,
  });
  const [isRealTimeEnabled, setIsRealTimeEnabled] = useState(true);

  useEffect(() => {
    // Initialize with sample data
    const sampleActivities: SyncActivity[] = [
      {
        id: "1",
        timestamp: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
        type: "sync",
        title: "Contact Synced",
        description: "John Doe added to 'Volunteer Campaign'",
        status: "success",
        details: {
          pcoPersonId: "12345",
          ghlContactId: "ghl_67890",
          groupName: "Sunday Volunteers",
          tags: ["volunteer", "sunday"]
        }
      },
      {
        id: "2",
        timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        type: "webhook",
        title: "Webhook Received",
        description: "PCO Person.updated event processed",
        status: "success",
        details: {
          eventType: "Person.updated",
          personId: "12345"
        }
      },
      {
        id: "3",
        timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
        type: "error",
        title: "Sync Failed",
        description: "Missing email address for contact",
        status: "error",
        details: {
          pcoPersonId: "54321",
          error: "No primary email found"
        }
      },
      {
        id: "4",
        timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
        type: "mapping",
        title: "Group Mapping Updated",
        description: "Small Group Leaders → Leadership Campaign",
        status: "success",
        details: {
          groupId: "789012",
          campaign: "leadership_campaign"
        }
      }
    ];

    setActivities(sampleActivities);
    setStats({
      totalSyncs: 127,
      successfulSyncs: 119,
      failedSyncs: 8,
      lastSyncTime: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
      activeMappings: 12,
      pendingWebhooks: 3
    });

    // Simulate real-time updates
    const interval = setInterval(() => {
      if (isRealTimeEnabled && Math.random() > 0.7) {
        const newActivity: SyncActivity = {
          id: Date.now().toString(),
          timestamp: new Date().toISOString(),
          type: Math.random() > 0.8 ? "error" : "sync",
          title: Math.random() > 0.5 ? "Contact Synced" : "Group Membership Updated",
          description: `${Math.random() > 0.5 ? "Jane" : "Mike"} ${Math.random() > 0.5 ? "Smith" : "Johnson"} processed`,
          status: Math.random() > 0.8 ? "error" : "success",
        };
        
        setActivities(prev => [newActivity, ...prev.slice(0, 19)]);
        setStats(prev => ({
          ...prev,
          totalSyncs: prev.totalSyncs + 1,
          successfulSyncs: newActivity.status === "success" ? prev.successfulSyncs + 1 : prev.successfulSyncs,
          failedSyncs: newActivity.status === "error" ? prev.failedSyncs + 1 : prev.failedSyncs,
          lastSyncTime: new Date().toISOString()
        }));
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [isRealTimeEnabled]);

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const then = new Date(timestamp);
    const diffInSeconds = Math.floor((now.getTime() - then.getTime()) / 1000);
    
    if (diffInSeconds < 60) return `${diffInSeconds}s ago`;
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    return `${Math.floor(diffInSeconds / 3600)}h ago`;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success": return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "error": return <AlertCircle className="w-4 h-4 text-red-500" />;
      case "pending": return <Clock className="w-4 h-4 text-yellow-500" />;
      default: return <Activity className="w-4 h-4 text-gray-500" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "sync": return "bg-blue-100 text-blue-800";
      case "webhook": return "bg-purple-100 text-purple-800";
      case "error": return "bg-red-100 text-red-800";
      case "mapping": return "bg-green-100 text-green-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <Zap className="w-8 h-8 text-blue-500" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Syncs</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalSyncs}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <CheckCircle className="w-8 h-8 text-green-500" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Success Rate</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.totalSyncs > 0 ? Math.round((stats.successfulSyncs / stats.totalSyncs) * 100) : 0}%
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <Users className="w-8 h-8 text-purple-500" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Mappings</p>
              <p className="text-2xl font-bold text-gray-900">{stats.activeMappings}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <Clock className="w-8 h-8 text-orange-500" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Last Sync</p>
              <p className="text-sm font-bold text-gray-900">
                {stats.lastSyncTime ? formatTimeAgo(stats.lastSyncTime) : "Never"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Real-time Controls */}
      <div className="bg-white p-4 rounded-lg shadow flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className={`w-3 h-3 rounded-full ${isRealTimeEnabled ? "bg-green-500 animate-pulse" : "bg-gray-400"}`}></div>
          <span className="text-sm font-medium">
            {isRealTimeEnabled ? "Real-time monitoring active" : "Real-time monitoring paused"}
          </span>
        </div>
        <button
          onClick={() => setIsRealTimeEnabled(!isRealTimeEnabled)}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            isRealTimeEnabled 
              ? "bg-green-600 hover:bg-green-700 text-white" 
              : "bg-gray-200 hover:bg-gray-300 text-gray-700"
          }`}
        >
          {isRealTimeEnabled ? "Pause Monitoring" : "Resume Monitoring"}
        </button>
      </div>

      {/* Activity Feed */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
          <p className="text-sm text-gray-600">Live feed of sync operations and system events</p>
        </div>
        <div className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
          {activities.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              No recent activity. Webhooks and sync operations will appear here.
            </div>
          ) : (
            activities.map((activity) => (
              <div key={activity.id} className="p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 mt-1">
                    {getStatusIcon(activity.status)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <p className="text-sm font-medium text-gray-900">{activity.title}</p>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getTypeColor(activity.type)}`}>
                        {activity.type}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">{activity.description}</p>
                    {activity.details && (
                      <div className="mt-2 text-xs text-gray-500">
                        <details className="cursor-pointer">
                          <summary>View details</summary>
                          <pre className="mt-1 bg-gray-100 p-2 rounded text-xs overflow-x-auto">
                            {JSON.stringify(activity.details, null, 2)}
                          </pre>
                        </details>
                      </div>
                    )}
                  </div>
                  <div className="flex-shrink-0 text-xs text-gray-500">
                    {formatTimeAgo(activity.timestamp)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}