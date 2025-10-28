# PCO (Planning Center Online) to GoHighLevel Integration

This example demonstrates how to build a real-world integration between Planning Center Online and GoHighLevel using Pipedream Connect's managed authentication and webhook handling capabilities.

## Features

- **Managed Authentication**: Secure OAuth flow for both PCO and GoHighLevel
- **Real-time Sync**: Webhook-driven updates from PCO to GHL
- **Smart Mapping**: Configure which PCO groups sync to which GHL campaigns
- **Contact Management**: Automatic contact creation and tagging in GoHighLevel
- **Admin Interface**: Web UI for managing integration settings

## Architecture

```
PCO Webhook → Pipedream → Next.js API → GoHighLevel API
     ↓
  Process Event → Map Groups → Sync Contact → Update Tags
```

## Getting Started

### Prerequisites

1. **Planning Center Online**: Admin access with API permissions
2. **GoHighLevel**: Agency/Location access with API permissions  
3. **Pipedream Account**: With workspace and project created
4. **Pipedream OAuth Client**: Created in your project settings

### Setup

1. **Clone and install dependencies:**
```bash
cd pco-ghl-integration
npm install
```

2. **Environment configuration:**
```bash
cp .env.example .env.local
# Edit .env.local with your credentials
```

3. **Run development server:**
```bash
npm run dev
```

4. **Configure webhooks:**
   - PCO webhooks point to: `http://localhost:3000/api/webhooks/pco`
   - Use ngrok for local development: `ngrok http 3000`

## Configuration

### Group Mapping
Map PCO groups to GHL campaigns and tags:

```javascript
// Example mapping configuration
{
  "pco_group_123": {
    "ghl_campaign": "sunday_volunteers", 
    "tags": ["volunteer", "sunday_service"],
    "enabled": true
  }
}
```

### Webhook Events
Supported PCO webhook events:
- `person.created` - New person added
- `person.updated` - Person details changed  
- `group_membership.created` - Added to group
- `group_membership.destroyed` - Removed from group

## API Reference

### Webhook Endpoints

#### `POST /api/webhooks/pco`
Receives Planning Center Online webhook events.

**Headers:**
- `X-PCO-Webhook-Signature`: PCO signature verification

**Body:** PCO webhook payload

#### `GET/POST /api/auth/[provider]`
OAuth authentication flows for PCO and GoHighLevel.

### Configuration Endpoints

#### `GET /api/config/mappings`
Retrieves current group mapping configuration.

#### `POST /api/config/mappings`
Updates group mapping configuration.

## Deployment

### Vercel (Recommended)
```bash
npm run build
# Deploy to Vercel with environment variables
```

### Environment Variables (Production)
Update webhook URLs in PCO admin to production endpoints:
- `https://yourapp.vercel.app/api/webhooks/pco`

## Development

### Local Development with Tunneling
```bash
# Terminal 1: Start Next.js
npm run dev

# Terminal 2: Expose local server
ngrok http 3000
```

Update PCO webhooks to use ngrok URL during development.

### Testing Webhooks
Use the included webhook testing utilities:

```bash
# Send test PCO webhook
curl -X POST http://localhost:3000/api/webhooks/pco \
  -H "Content-Type: application/json" \
  -H "X-PCO-Webhook-Signature: test" \
  -d @test/fixtures/pco-person-created.json
```

## Troubleshooting

### Common Issues

**Authentication Errors:**
- Verify OAuth client credentials in Pipedream project
- Check environment variable names match exactly
- Ensure proper scopes for PCO and GHL APIs

**Webhook Delivery:**
- Verify webhook URLs are accessible from internet
- Check webhook signature verification
- Review PCO webhook logs in admin panel

**Sync Issues:**
- Check group mapping configuration
- Verify GHL API permissions
- Review application logs for specific errors

## Learn More

- [Pipedream Connect Docs](https://pipedream.com/docs/connect)
- [Planning Center API](https://developer.planningcenter.com/docs/)
- [GoHighLevel API](https://highlevel.stoplight.io/docs/integrations/)