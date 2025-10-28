-- Production Database Schema for Pipedream Connect Integration
-- This demonstrates enterprise-ready data modeling for webhook processing

-- Main integration configuration table
CREATE TABLE integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  external_user_id VARCHAR(255) NOT NULL,
  pco_account_id VARCHAR(255),
  ghl_account_id VARCHAR(255),
  status integration_status DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(external_user_id)
);

-- Enum for integration status
CREATE TYPE integration_status AS ENUM ('active', 'paused', 'error', 'disabled');

-- Account connections and OAuth tokens (encrypted in production)
CREATE TABLE account_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id UUID REFERENCES integrations(id) ON DELETE CASCADE,
  provider VARCHAR(50) NOT NULL, -- 'planning_center' or 'gohighlevel'
  account_id VARCHAR(255) NOT NULL,
  display_name VARCHAR(255),
  access_token_encrypted TEXT, -- Store encrypted tokens
  refresh_token_encrypted TEXT,
  token_expires_at TIMESTAMP WITH TIME ZONE,
  scopes TEXT[], -- Array of granted scopes
  last_verified_at TIMESTAMP WITH TIME ZONE,
  status connection_status DEFAULT 'connected',
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(integration_id, provider)
);

CREATE TYPE connection_status AS ENUM ('connected', 'expired', 'error', 'revoked');

-- Comprehensive webhook logging
CREATE TABLE webhook_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id UUID REFERENCES integrations(id) ON DELETE CASCADE,
  event_id VARCHAR(255), -- External event ID from source
  event_type VARCHAR(100) NOT NULL,
  source_provider VARCHAR(50) NOT NULL,
  target_provider VARCHAR(50),
  raw_payload JSONB NOT NULL,
  processed_payload JSONB,
  status webhook_status DEFAULT 'pending',
  attempts INTEGER DEFAULT 0,
  max_attempts INTEGER DEFAULT 3,
  processing_started_at TIMESTAMP WITH TIME ZONE,
  processing_completed_at TIMESTAMP WITH TIME ZONE,
  next_retry_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  error_code VARCHAR(50),
  error_details JSONB,
  execution_time_ms INTEGER,
  idempotency_key VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TYPE webhook_status AS ENUM (
  'pending',
  'processing', 
  'completed',
  'failed',
  'retrying',
  'cancelled',
  'duplicate'
);

-- Sync operations tracking
CREATE TABLE sync_operations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_log_id UUID REFERENCES webhook_logs(id) ON DELETE CASCADE,
  source_record_id VARCHAR(255) NOT NULL,
  source_record_type VARCHAR(100) NOT NULL, -- 'person', 'contact', etc.
  target_record_id VARCHAR(255),
  target_record_type VARCHAR(100),
  operation_type sync_operation_type NOT NULL,
  source_data JSONB,
  target_data JSONB,
  field_mappings JSONB, -- How fields were mapped
  conflicts_detected JSONB, -- Any data conflicts found
  status operation_status DEFAULT 'pending',
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TYPE sync_operation_type AS ENUM ('create', 'update', 'delete', 'merge');
CREATE TYPE operation_status AS ENUM ('pending', 'completed', 'failed', 'skipped');

-- Group and tag mappings
CREATE TABLE group_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id UUID REFERENCES integrations(id) ON DELETE CASCADE,
  pco_group_id VARCHAR(255) NOT NULL,
  pco_group_name VARCHAR(255) NOT NULL,
  ghl_tag_name VARCHAR(255),
  ghl_campaign_id VARCHAR(255),
  sync_direction mapping_direction DEFAULT 'pco_to_ghl',
  field_mappings JSONB, -- Custom field mappings
  conditions JSONB, -- Conditional sync rules
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(integration_id, pco_group_id)
);

CREATE TYPE mapping_direction AS ENUM ('pco_to_ghl', 'ghl_to_pco', 'bidirectional');

-- Rate limiting and usage tracking
CREATE TABLE api_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id UUID REFERENCES integrations(id) ON DELETE CASCADE,
  provider VARCHAR(50) NOT NULL,
  endpoint VARCHAR(255) NOT NULL,
  method VARCHAR(10) NOT NULL,
  status_code INTEGER,
  request_size_bytes INTEGER,
  response_size_bytes INTEGER,
  execution_time_ms INTEGER,
  rate_limit_remaining INTEGER,
  rate_limit_reset_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Performance monitoring
CREATE TABLE performance_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id UUID REFERENCES integrations(id) ON DELETE CASCADE,
  metric_name VARCHAR(100) NOT NULL,
  metric_value DECIMAL(15,6) NOT NULL,
  metric_unit VARCHAR(20), -- 'ms', 'count', 'percentage', etc.
  tags JSONB, -- Additional metric tags
  recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_webhook_logs_status ON webhook_logs(status);
CREATE INDEX idx_webhook_logs_created_at ON webhook_logs(created_at DESC);
CREATE INDEX idx_webhook_logs_integration_id ON webhook_logs(integration_id);
CREATE INDEX idx_webhook_logs_next_retry_at ON webhook_logs(next_retry_at) WHERE status = 'retrying';

CREATE INDEX idx_sync_operations_webhook_id ON sync_operations(webhook_log_id);
CREATE INDEX idx_sync_operations_source_record ON sync_operations(source_record_type, source_record_id);

CREATE INDEX idx_api_usage_integration_provider ON api_usage_logs(integration_id, provider);
CREATE INDEX idx_api_usage_created_at ON api_usage_logs(created_at DESC);

CREATE INDEX idx_performance_metrics_integration ON performance_metrics(integration_id, metric_name);
CREATE INDEX idx_performance_metrics_recorded_at ON performance_metrics(recorded_at DESC);

-- Triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_integrations_updated_at 
  BEFORE UPDATE ON integrations 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_account_connections_updated_at 
  BEFORE UPDATE ON account_connections 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_webhook_logs_updated_at 
  BEFORE UPDATE ON webhook_logs 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sync_operations_updated_at 
  BEFORE UPDATE ON sync_operations 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_group_mappings_updated_at 
  BEFORE UPDATE ON group_mappings 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Useful views for monitoring and analytics
CREATE VIEW webhook_success_rates AS
SELECT 
  integration_id,
  COUNT(*) as total_webhooks,
  COUNT(*) FILTER (WHERE status = 'completed') as successful,
  COUNT(*) FILTER (WHERE status = 'failed') as failed,
  COUNT(*) FILTER (WHERE status IN ('pending', 'processing', 'retrying')) as in_progress,
  ROUND(
    (COUNT(*) FILTER (WHERE status = 'completed')::decimal / COUNT(*)) * 100, 
    2
  ) as success_rate_percent,
  AVG(execution_time_ms) as avg_execution_time_ms,
  DATE_TRUNC('hour', created_at) as hour_bucket
FROM webhook_logs 
WHERE created_at >= NOW() - INTERVAL '24 hours'
GROUP BY integration_id, DATE_TRUNC('hour', created_at)
ORDER BY hour_bucket DESC;

CREATE VIEW daily_sync_summary AS
SELECT 
  i.name as integration_name,
  DATE_TRUNC('day', w.created_at) as sync_date,
  COUNT(*) as total_events,
  COUNT(*) FILTER (WHERE w.status = 'completed') as successful_syncs,
  COUNT(DISTINCT so.source_record_id) as unique_records_synced,
  SUM(w.execution_time_ms) as total_execution_time_ms
FROM webhook_logs w
JOIN integrations i ON w.integration_id = i.id
LEFT JOIN sync_operations so ON w.id = so.webhook_log_id
WHERE w.created_at >= NOW() - INTERVAL '30 days'
GROUP BY i.name, DATE_TRUNC('day', w.created_at)
ORDER BY sync_date DESC;

-- Sample data for development
INSERT INTO integrations (name, description, external_user_id, status) VALUES 
  ('Demo Church Integration', 'Demo PCO to GHL sync for testing', 'demo-user-123', 'active'),
  ('Beta Test Integration', 'Beta testing environment', 'beta-user-456', 'active');

-- Comments for documentation
COMMENT ON TABLE integrations IS 'Main configuration for each Pipedream Connect integration instance';
COMMENT ON TABLE webhook_logs IS 'Comprehensive logging of all webhook processing with retry logic and performance metrics';
COMMENT ON TABLE sync_operations IS 'Detailed tracking of individual record synchronization operations';
COMMENT ON TABLE group_mappings IS 'Configuration for mapping PCO groups to GHL tags and campaigns';
COMMENT ON TABLE api_usage_logs IS 'Rate limiting and API usage monitoring for external service calls';
COMMENT ON TABLE performance_metrics IS 'Custom performance metrics and monitoring data';

-- Cleanup job for old logs (run via cron)
-- DELETE FROM webhook_logs WHERE created_at < NOW() - INTERVAL '90 days' AND status IN ('completed', 'failed');
-- DELETE FROM api_usage_logs WHERE created_at < NOW() - INTERVAL '30 days';