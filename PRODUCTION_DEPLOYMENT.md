# Production Deployment Guide
## Pipedream Connect PCO-GHL Integration

This guide demonstrates how to deploy a production-ready Pipedream Connect integration with enterprise-grade features including monitoring, scaling, security, and observability.

## 🏗️ Architecture Overview

```
┌─────────────────────┐    ┌──────────────────────┐    ┌─────────────────────┐
│   Planning Center   │    │   Pipedream Connect  │    │    GoHighLevel      │
│      Online API     │◄───┤    Integration      ├───►│       API           │
│                     │    │                      │    │                     │
└─────────────────────┘    └──────────────────────┘    └─────────────────────┘
                                      │
                          ┌─────────────────────────┐
                          │    Production Stack     │
                          │  ┌─────────────────────┐│
                          │  │  Next.js App        ││
                          │  │  + TypeScript       ││
                          │  └─────────────────────┘│
                          │  ┌─────────────────────┐│
                          │  │  PostgreSQL         ││
                          │  │  + Monitoring       ││
                          │  └─────────────────────┘│
                          │  ┌─────────────────────┐│
                          │  │  Redis Cache        ││
                          │  │  + Rate Limiting    ││
                          │  └─────────────────────┘│
                          └─────────────────────────┘
```

## 🚀 Quick Start (Local Development)

```bash
# 1. Clone and setup
git clone <your-repo>
cd pco-ghl-integration
npm install

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local with your credentials

# 3. Setup database (optional - uses in-memory by default)
# For production, use PostgreSQL
docker run -d --name pco-ghl-postgres \
  -e POSTGRES_DB=pco_ghl_integration \
  -e POSTGRES_USER=admin \
  -e POSTGRES_PASSWORD=your-secure-password \
  -p 5432:5432 postgres:15

# 4. Start development server
npm run dev
```

Visit http://localhost:3000 to see the integration dashboard.

## 🔧 Environment Configuration

### Required Environment Variables

```bash
# Pipedream Connect Configuration
PIPEDREAM_PROJECT_ID=your_project_id
PIPEDREAM_CLIENT_ID=your_client_id  
PIPEDREAM_CLIENT_SECRET=your_client_secret

# Next.js Configuration
NEXTAUTH_URL=https://your-domain.com
NEXTAUTH_SECRET=your-nextauth-secret

# Database (Production)
DATABASE_URL=postgresql://user:pass@host:5432/dbname

# Redis Cache (Production)
REDIS_URL=redis://localhost:6379

# Monitoring & Observability
SENTRY_DSN=your_sentry_dsn
DATADOG_API_KEY=your_datadog_key

# Security
WEBHOOK_SIGNING_SECRET=your-webhook-secret
ENCRYPTION_KEY=your-encryption-key-32-chars
```

## 🏭 Production Infrastructure

### 1. Vercel Deployment (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod

# Configure environment variables in Vercel dashboard
```

### 2. Docker Deployment

```dockerfile
# Dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

FROM node:18-alpine AS runner
WORKDIR /app
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
CMD ["node", "server.js"]
```

```yaml
# docker-compose.yml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://postgres:password@postgres:5432/pco_ghl
      - REDIS_URL=redis://redis:6379
    depends_on:
      - postgres
      - redis

  postgres:
    image: postgres:15
    environment:
      - POSTGRES_DB=pco_ghl
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
```

### 3. Kubernetes Deployment

```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: pco-ghl-integration
spec:
  replicas: 3
  selector:
    matchLabels:
      app: pco-ghl-integration
  template:
    metadata:
      labels:
        app: pco-ghl-integration
    spec:
      containers:
      - name: app
        image: your-registry/pco-ghl-integration:latest
        ports:
        - containerPort: 3000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: db-credentials
              key: url
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
```

## 📊 Monitoring & Observability

### 1. Application Performance Monitoring

```typescript
// lib/monitoring.ts
import * as Sentry from '@sentry/nextjs';
import { performance } from 'perf_hooks';

export class ProductionMonitoring {
  static initSentry() {
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.NODE_ENV,
      tracesSampleRate: 1.0,
    });
  }

  static async trackWebhookProcessing(
    webhookId: string,
    eventType: string,
    operation: () => Promise<any>
  ) {
    const startTime = performance.now();
    
    try {
      const result = await operation();
      
      // Track success metrics
      this.recordMetric('webhook.processing.success', {
        webhook_id: webhookId,
        event_type: eventType,
        duration_ms: performance.now() - startTime,
      });
      
      return result;
    } catch (error) {
      // Track error metrics
      Sentry.captureException(error, {
        tags: {
          webhook_id: webhookId,
          event_type: eventType,
        },
      });
      
      this.recordMetric('webhook.processing.error', {
        webhook_id: webhookId,
        event_type: eventType,
        error_type: error.constructor.name,
      });
      
      throw error;
    }
  }

  static recordMetric(name: string, tags: Record<string, any>) {
    // Send to Datadog, CloudWatch, or your monitoring service
    console.log(`METRIC: ${name}`, tags);
  }
}
```

### 2. Health Checks

```typescript
// app/api/health/route.ts
import { NextResponse } from 'next/server';
import { checkDatabaseConnection } from '@/lib/database';
import { checkRedisConnection } from '@/lib/redis';

export async function GET() {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version,
    checks: {
      database: 'checking',
      redis: 'checking',
      external_apis: 'checking',
    },
  };

  try {
    // Database health check
    await checkDatabaseConnection();
    health.checks.database = 'healthy';
  } catch (error) {
    health.checks.database = 'unhealthy';
    health.status = 'degraded';
  }

  try {
    // Redis health check
    await checkRedisConnection();
    health.checks.redis = 'healthy';
  } catch (error) {
    health.checks.redis = 'unhealthy';
    health.status = 'degraded';
  }

  // External API health checks
  try {
    await Promise.all([
      fetch('https://api.planningcenteronline.com/people/v2/', { 
        method: 'HEAD',
        timeout: 5000 
      }),
      fetch('https://services.leadconnectorhq.com/', { 
        method: 'HEAD',
        timeout: 5000 
      }),
    ]);
    health.checks.external_apis = 'healthy';
  } catch (error) {
    health.checks.external_apis = 'degraded';
  }

  const statusCode = health.status === 'healthy' ? 200 : 503;
  return NextResponse.json(health, { status: statusCode });
}
```

## 🔒 Security Best Practices

### 1. Environment Security

```typescript
// lib/security.ts
import crypto from 'crypto';

export class SecurityManager {
  private static encryptionKey = process.env.ENCRYPTION_KEY!;

  static encryptToken(token: string): string {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipher('aes-256-cbc', this.encryptionKey);
    let encrypted = cipher.update(token, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return `${iv.toString('hex')}:${encrypted}`;
  }

  static decryptToken(encryptedToken: string): string {
    const [ivHex, encrypted] = encryptedToken.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipher('aes-256-cbc', this.encryptionKey);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  static validateWebhookSignature(
    payload: string,
    signature: string,
    secret: string
  ): boolean {
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
    
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }
}
```

### 2. Rate Limiting

```typescript
// lib/rate-limiting.ts
import Redis from 'ioredis';

export class RateLimiter {
  private redis = new Redis(process.env.REDIS_URL!);

  async checkRateLimit(
    key: string,
    limit: number,
    windowSeconds: number
  ): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
    const multi = this.redis.multi();
    const now = Date.now();
    const window = Math.floor(now / (windowSeconds * 1000));
    const redisKey = `rate_limit:${key}:${window}`;

    multi.incr(redisKey);
    multi.expire(redisKey, windowSeconds);
    
    const results = await multi.exec();
    const count = results?.[0]?.[1] as number;

    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      resetTime: (window + 1) * windowSeconds * 1000,
    };
  }
}
```

## 📈 Performance Optimization

### 1. Database Optimization

```sql
-- Add database indexes for performance
CREATE INDEX CONCURRENTLY idx_webhook_logs_status_created 
  ON webhook_logs(status, created_at DESC);

CREATE INDEX CONCURRENTLY idx_webhook_logs_integration_event 
  ON webhook_logs(integration_id, event_type);

-- Partition large tables by date
CREATE TABLE webhook_logs_2024_01 PARTITION OF webhook_logs
  FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
```

### 2. Caching Strategy

```typescript
// lib/cache.ts
import Redis from 'ioredis';

export class CacheManager {
  private redis = new Redis(process.env.REDIS_URL!);

  async get<T>(key: string): Promise<T | null> {
    const data = await this.redis.get(key);
    return data ? JSON.parse(data) : null;
  }

  async set(key: string, value: any, ttlSeconds = 300): Promise<void> {
    await this.redis.setex(key, ttlSeconds, JSON.stringify(value));
  }

  async invalidate(pattern: string): Promise<void> {
    const keys = await this.redis.keys(pattern);
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }
}
```

## 🚨 Error Handling & Recovery

### 1. Circuit Breaker Pattern

```typescript
// lib/circuit-breaker.ts
export class CircuitBreaker {
  private failures = 0;
  private lastFailTime = 0;
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';

  constructor(
    private failureThreshold = 5,
    private recoveryTimeout = 60000
  ) {}

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailTime > this.recoveryTimeout) {
        this.state = 'HALF_OPEN';
      } else {
        throw new Error('Circuit breaker is OPEN');
      }
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess() {
    this.failures = 0;
    this.state = 'CLOSED';
  }

  private onFailure() {
    this.failures++;
    this.lastFailTime = Date.now();
    
    if (this.failures >= this.failureThreshold) {
      this.state = 'OPEN';
    }
  }
}
```

## 🔄 Backup & Disaster Recovery

### 1. Database Backups

```bash
#!/bin/bash
# scripts/backup-database.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="backup_${DATE}.sql.gz"

# Create backup
pg_dump $DATABASE_URL | gzip > /backups/$BACKUP_FILE

# Upload to cloud storage (S3 example)
aws s3 cp /backups/$BACKUP_FILE s3://your-backup-bucket/

# Clean up local files older than 7 days
find /backups -name "backup_*.sql.gz" -mtime +7 -delete
```

### 2. Monitoring Alerts

```yaml
# monitoring/alerts.yml
alerts:
  - name: High Error Rate
    condition: error_rate > 5%
    window: 5m
    severity: critical
    
  - name: Webhook Processing Delayed
    condition: avg(webhook_processing_time) > 30s
    window: 10m
    severity: warning
    
  - name: Database Connection Issues
    condition: db_connection_errors > 0
    window: 1m
    severity: critical
```

## 📋 Deployment Checklist

### Pre-Deployment
- [ ] Environment variables configured
- [ ] Database migrations applied
- [ ] SSL certificates installed
- [ ] Monitoring configured
- [ ] Rate limiting configured
- [ ] Backup strategy implemented

### Post-Deployment
- [ ] Health checks passing
- [ ] Webhook endpoints responding
- [ ] OAuth flows working
- [ ] Database connections stable
- [ ] Performance metrics normal
- [ ] Error rates acceptable

## 🆘 Troubleshooting

### Common Issues

1. **Webhook Timeouts**
   - Check rate limiting settings
   - Verify database performance
   - Review external API response times

2. **OAuth Token Refresh Failures**
   - Verify Pipedream Connect configuration
   - Check token encryption/decryption
   - Review scope permissions

3. **Database Performance Issues**
   - Check connection pool settings
   - Review query performance
   - Consider read replicas for scaling

### Useful Commands

```bash
# View logs
docker logs pco-ghl-integration

# Database performance
psql $DATABASE_URL -c "SELECT * FROM pg_stat_activity;"

# Check Redis memory
redis-cli info memory

# Health check
curl https://your-domain.com/api/health
```

---

This production deployment demonstrates enterprise-ready patterns including monitoring, security, performance optimization, and disaster recovery. The integration scales from simple webhook processing to production-grade systems handling thousands of events per minute.