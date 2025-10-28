'use client';

import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  CheckCircle, 
  XCircle, 
  Clock, 
  RotateCcw, 
  AlertTriangle,
  TrendingUp,
  Zap,
  Database
} from 'lucide-react';

interface WebhookLog {
  id: string;
  event_type: string;
  source: 'planning_center' | 'gohighlevel';
  payload: Record<string, any>;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'retrying';
  attempts: number;
  max_attempts: number;
  last_attempt_at?: string;
  completed_at?: string;
  error_message?: string;
  created_at: string;
}

interface WebhookStats {
  total: number;
  completed: number;
  failed: number;
  pending: number;
  processing: number;
  retrying: number;
  successRate: number;
}

export function WebhookMonitor(): JSX.Element {
  const [logs, setLogs] = useState<WebhookLog[]>([]);
  const [stats, setStats] = useState<WebhookStats>({
    total: 0,
    completed: 0,
    failed: 0,
    pending: 0,
    processing: 0,
    retrying: 0,
    successRate: 0
  });
  const [isSimulating, setIsSimulating] = useState(false);

  const fetchData = async () => {
    try {
      const [logsResponse, statsResponse] = await Promise.all([
        fetch('/api/webhooks/manage?action=logs'),
        fetch('/api/webhooks/manage?action=stats')
      ]);

      if (logsResponse.ok) {
        const logsData = await logsResponse.json();
        setLogs(logsData.data || []);
      }

      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setStats(statsData.data || stats);
      }
    } catch (error) {
      console.error('Failed to fetch webhook data:', error);
    }
  };

  const simulateWebhook = async () => {
    if (isSimulating) return;
    
    setIsSimulating(true);
    
    const eventTypes = [
      { type: 'person.created', source: 'planning_center' as const },
      { type: 'person.updated', source: 'planning_center' as const },
      { type: 'contact.created', source: 'gohighlevel' as const },
      { type: 'contact.updated', source: 'gohighlevel' as const }
    ];
    
    const randomEvent = eventTypes[Math.floor(Math.random() * eventTypes.length)];
    
    try {
      await fetch('/api/webhooks/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_type: randomEvent.type,
          source: randomEvent.source,
          payload: {
            id: `sim_${Date.now()}`,
            email: `user${Math.floor(Math.random() * 1000)}@example.com`,
            name: `Test User ${Math.floor(Math.random() * 1000)}`,
            created_at: new Date().toISOString()
          }
        })
      });
      
      setTimeout(fetchData, 500); // Refresh after processing
    } catch (error) {
      console.error('Failed to simulate webhook:', error);
    }
    
    setIsSimulating(false);
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 3000); // Refresh every 3 seconds
    return () => clearInterval(interval);
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'failed':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'processing':
        return <Activity className="h-5 w-5 text-blue-500 animate-pulse" />;
      case 'retrying':
        return <RotateCcw className="h-5 w-5 text-yellow-500 animate-spin" />;
      default:
        return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'retrying':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  const formatDuration = (startTime: string, endTime?: string) => {
    const start = new Date(startTime).getTime();
    const end = endTime ? new Date(endTime).getTime() : Date.now();
    const duration = end - start;
    return `${Math.round(duration / 1000)}s`;
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Database className="h-8 w-8 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total Webhooks</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.total}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Success Rate</p>
              <p className="text-2xl font-semibold text-gray-900">
                {stats.successRate.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Activity className="h-8 w-8 text-blue-500" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Processing</p>
              <p className="text-2xl font-semibold text-gray-900">
                {stats.processing + stats.retrying}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Failed</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.failed}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Webhook Simulation</h3>
            <p className="text-sm text-gray-600">
              Test webhook processing with simulated events
            </p>
          </div>
          <button
            onClick={simulateWebhook}
            disabled={isSimulating}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Zap className="h-4 w-4 mr-2" />
            {isSimulating ? 'Processing...' : 'Simulate Webhook'}
          </button>
        </div>
      </div>

      {/* Webhook Logs */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Recent Webhook Activity</h3>
          <p className="text-sm text-gray-600">
            Live monitoring of webhook processing with retry logic
          </p>
        </div>
        
        <div className="overflow-hidden">
          {logs.length === 0 ? (
            <div className="px-6 py-8 text-center text-gray-500">
              <Activity className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No webhook activity yet</p>
              <p className="text-sm">Click "Simulate Webhook" to generate test events</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
              {logs.map((log) => (
                <div key={log.id} className="px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {getStatusIcon(log.status)}
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {log.event_type}
                        </p>
                        <p className="text-xs text-gray-500">
                          Source: {log.source} • {formatTimestamp(log.created_at)}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(log.status)}`}>
                        {log.status}
                      </span>
                      
                      {log.attempts > 1 && (
                        <span className="text-xs text-gray-500">
                          Attempt {log.attempts}/{log.max_attempts}
                        </span>
                      )}
                      
                      <span className="text-xs text-gray-400">
                        {formatDuration(log.created_at, log.completed_at)}
                      </span>
                    </div>
                  </div>
                  
                  {log.error_message && (
                    <div className="mt-2 ml-8">
                      <p className="text-xs text-red-600 bg-red-50 px-2 py-1 rounded">
                        {log.error_message}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}