'use client';

import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Clock,
  Users,
  Zap,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';

interface AnalyticsData {
  hourlyVolume: Array<{ hour: string; webhooks: number; success_rate: number }>;
  eventTypeDistribution: Array<{ name: string; value: number; color: string }>;
  performanceMetrics: {
    avgProcessingTime: number;
    p95ProcessingTime: number;
    throughputPerHour: number;
    errorRate: number;
  };
  systemHealth: {
    uptime: number;
    activeIntegrations: number;
    queuedWebhooks: number;
    lastProcessed: string;
  };
}

export function AnalyticsDashboard(): JSX.Element {
  const [data, setData] = useState<AnalyticsData>({
    hourlyVolume: [],
    eventTypeDistribution: [],
    performanceMetrics: {
      avgProcessingTime: 0,
      p95ProcessingTime: 0,
      throughputPerHour: 0,
      errorRate: 0,
    },
    systemHealth: {
      uptime: 0,
      activeIntegrations: 0,
      queuedWebhooks: 0,
      lastProcessed: new Date().toISOString(),
    },
  });

  const generateMockData = (): AnalyticsData => {
    // Generate 24 hours of mock data
    const hourlyVolume = Array.from({ length: 24 }, (_, i) => {
      const hour = new Date();
      hour.setHours(hour.getHours() - (23 - i));
      
      return {
        hour: hour.toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: false 
        }),
        webhooks: Math.floor(Math.random() * 100) + 20,
        success_rate: 85 + Math.random() * 15, // 85-100%
      };
    });

    const eventTypes = [
      { name: 'person.created', color: '#3B82F6' },
      { name: 'person.updated', color: '#10B981' },
      { name: 'contact.created', color: '#F59E0B' },
      { name: 'contact.updated', color: '#EF4444' },
      { name: 'group.updated', color: '#8B5CF6' },
    ];

    const eventTypeDistribution = eventTypes.map(type => ({
      name: type.name,
      value: Math.floor(Math.random() * 50) + 10,
      color: type.color,
    }));

    return {
      hourlyVolume,
      eventTypeDistribution,
      performanceMetrics: {
        avgProcessingTime: Math.round((Math.random() * 2000) + 500), // 500-2500ms
        p95ProcessingTime: Math.round((Math.random() * 5000) + 2000), // 2-7s
        throughputPerHour: Math.floor(Math.random() * 1000) + 200, // 200-1200/hr
        errorRate: Math.random() * 5, // 0-5%
      },
      systemHealth: {
        uptime: 99.8 + Math.random() * 0.2, // 99.8-100%
        activeIntegrations: Math.floor(Math.random() * 50) + 10,
        queuedWebhooks: Math.floor(Math.random() * 20),
        lastProcessed: new Date(Date.now() - Math.random() * 60000).toISOString(),
      },
    };
  };

  useEffect(() => {
    // Initial load
    setData(generateMockData());
    
    // Update every 30 seconds
    const interval = setInterval(() => {
      setData(generateMockData());
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const formatDuration = (ms: number): string => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const formatUptime = (percentage: number): string => {
    return `${percentage.toFixed(2)}%`;
  };

  const getHealthColor = (value: number, thresholds: { good: number; warning: number }): string => {
    if (value >= thresholds.good) return 'text-green-600';
    if (value >= thresholds.warning) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getHealthIcon = (value: number, thresholds: { good: number; warning: number }) => {
    if (value >= thresholds.good) return <CheckCircle className="h-5 w-5 text-green-500" />;
    if (value >= thresholds.warning) return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
    return <AlertTriangle className="h-5 w-5 text-red-500" />;
  };

  return (
    <div className="space-y-6">
      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Avg Processing Time</p>
              <p className={`text-2xl font-semibold ${getHealthColor(
                data.performanceMetrics.avgProcessingTime,
                { good: 0, warning: 2000 } // Good if under 2s
              )}`}>
                {formatDuration(data.performanceMetrics.avgProcessingTime)}
              </p>
            </div>
            <Clock className="h-8 w-8 text-blue-500" />
          </div>
          <div className="mt-2 flex items-center text-sm">
            <TrendingDown className="h-4 w-4 text-green-500 mr-1" />
            <span className="text-green-600">12% faster than yesterday</span>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Throughput/Hour</p>
              <p className="text-2xl font-semibold text-gray-900">
                {data.performanceMetrics.throughputPerHour.toLocaleString()}
              </p>
            </div>
            <Zap className="h-8 w-8 text-yellow-500" />
          </div>
          <div className="mt-2 flex items-center text-sm">
            <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
            <span className="text-green-600">8% increase</span>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Error Rate</p>
              <p className={`text-2xl font-semibold ${getHealthColor(
                100 - data.performanceMetrics.errorRate,
                { good: 95, warning: 90 }
              )}`}>
                {data.performanceMetrics.errorRate.toFixed(2)}%
              </p>
            </div>
            {getHealthIcon(100 - data.performanceMetrics.errorRate, { good: 95, warning: 90 })}
          </div>
          <div className="mt-2 flex items-center text-sm">
            <span className="text-gray-600">Within SLA targets</span>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">System Uptime</p>
              <p className={`text-2xl font-semibold ${getHealthColor(
                data.systemHealth.uptime,
                { good: 99.5, warning: 99.0 }
              )}`}>
                {formatUptime(data.systemHealth.uptime)}
              </p>
            </div>
            <Activity className="h-8 w-8 text-green-500" />
          </div>
          <div className="mt-2 flex items-center text-sm">
            <span className="text-gray-600">
              {data.systemHealth.activeIntegrations} active integrations
            </span>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hourly Volume Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            24-Hour Webhook Volume & Success Rate
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.hourlyVolume}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" domain={[80, 100]} />
                <Tooltip />
                <Bar yAxisId="left" dataKey="webhooks" fill="#3B82F6" opacity={0.6} />
                <Line 
                  yAxisId="right" 
                  type="monotone" 
                  dataKey="success_rate" 
                  stroke="#10B981" 
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Event Type Distribution */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Event Type Distribution
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.eventTypeDistribution}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {data.eventTypeDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Performance Breakdown */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Performance Breakdown
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600">
              {formatDuration(data.performanceMetrics.avgProcessingTime)}
            </div>
            <div className="text-sm text-gray-500 mt-1">Average Processing Time</div>
            <div className="mt-2 bg-blue-100 rounded-full h-2">
              <div 
                className="bg-blue-500 rounded-full h-2 transition-all"
                style={{ 
                  width: `${Math.min((data.performanceMetrics.avgProcessingTime / 5000) * 100, 100)}%` 
                }}
              />
            </div>
          </div>

          <div className="text-center">
            <div className="text-3xl font-bold text-yellow-600">
              {formatDuration(data.performanceMetrics.p95ProcessingTime)}
            </div>
            <div className="text-sm text-gray-500 mt-1">95th Percentile</div>
            <div className="mt-2 bg-yellow-100 rounded-full h-2">
              <div 
                className="bg-yellow-500 rounded-full h-2 transition-all"
                style={{ 
                  width: `${Math.min((data.performanceMetrics.p95ProcessingTime / 10000) * 100, 100)}%` 
                }}
              />
            </div>
          </div>

          <div className="text-center">
            <div className="text-3xl font-bold text-green-600">
              {data.systemHealth.queuedWebhooks}
            </div>
            <div className="text-sm text-gray-500 mt-1">Queued Webhooks</div>
            <div className="mt-2 bg-green-100 rounded-full h-2">
              <div 
                className="bg-green-500 rounded-full h-2 transition-all"
                style={{ 
                  width: `${Math.min((data.systemHealth.queuedWebhooks / 50) * 100, 100)}%` 
                }}
              />
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>Last processed: {new Date(data.systemHealth.lastProcessed).toLocaleString()}</span>
            <span>Data refreshes every 30 seconds</span>
          </div>
        </div>
      </div>
    </div>
  );
}