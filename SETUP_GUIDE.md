# Setup & Deployment Guide

## Quick Start

### 1. Install Dependencies

```bash
cd /Users/sharvarijoshi/CascadeProjects/cloudflare-ai-app
npm install
```

This will install:
- **Backend**: Hono, Cloudflare Workers types, nanoid
- **Frontend**: React, React DOM, Vite, Tailwind CSS
- **Dev Tools**: TypeScript, Wrangler, ESBuild

### 2. Authenticate with Cloudflare

```bash
wrangler login
```

This opens a browser to authenticate and saves your credentials.

### 3. Local Development

Start the development server:

```bash
npm run dev
```

This runs:
- **Worker**: `http://localhost:8787` (Wrangler dev server)
- **Frontend**: `http://localhost:5173` (Vite dev server)

The frontend automatically proxies `/api` requests to the worker.

### 4. Test the Application

1. Open `http://localhost:5173` in your browser
2. Type a message and click "Send"
3. Wait for the AI response from Llama 3.3
4. Try the voice input by clicking "🎤 Voice" and then "Start Recording"

## Deployment to Cloudflare

### Step 1: Create a Pages Project

```bash
wrangler pages project create cloudflare-ai-app
```

### Step 2: Deploy

```bash
npm run deploy
```

This will:
1. Build the worker and frontend
2. Deploy the worker to Cloudflare Workers
3. Deploy the frontend to Cloudflare Pages

### Step 3: Access Your App

Your application will be available at:
```
https://cloudflare-ai-app.pages.dev
```

## Configuration

### Update Project Name

If you want a different project name, edit:

1. `wrangler.toml`:
```toml
name = "your-project-name"
```

2. `package.json`:
```json
"name": "your-project-name"
```

3. Deploy with new name:
```bash
npm run deploy
```

### Enable Workers AI

Workers AI is required for this application. Ensure:

1. Your Cloudflare account has Workers AI enabled
2. You have an active plan that supports Workers AI
3. Check the [Cloudflare Dashboard](https://dash.cloudflare.com) under Workers AI

### Configure Durable Objects

Durable Objects are automatically configured in `wrangler.toml`. For production:

1. Create a migration:
```bash
wrangler migrations create add_conversation_state
```

2. The migration is applied automatically on first request

## Environment Variables

### For Local Development

Create `.env.local`:
```
VITE_API_URL=http://localhost:8787
```

### For Production

Set in Cloudflare Dashboard:
1. Go to Workers → Settings → Environment Variables
2. Add any custom variables needed

## Troubleshooting

### Issue: "wrangler: command not found"

Install Wrangler globally:
```bash
npm install -g wrangler
```

Or use npx:
```bash
npx wrangler dev
```

### Issue: "Workers AI not available"

1. Check your Cloudflare plan supports Workers AI
2. Enable Workers AI in your account
3. Verify the binding in `wrangler.toml`

### Issue: "Durable Object not found"

1. Apply migrations:
```bash
wrangler migrations apply
```

2. Verify the binding exists in `wrangler.toml`

3. Check the Durable Object class is exported in `src/worker.ts`

### Issue: Build errors

Clear and reinstall:
```bash
rm -rf node_modules package-lock.json
npm install
npm run build
```

### Issue: CORS errors in browser

The worker has CORS enabled for all origins. If you still see errors:

1. Check the browser console for specific error messages
2. Verify the API endpoint is correct
3. Check the worker logs: `wrangler tail`

## Monitoring & Logs

### View Worker Logs

```bash
wrangler tail
```

This streams real-time logs from your deployed worker.

### View Deployment Status

```bash
wrangler deployments list
```

### Check Durable Object Storage

```bash
wrangler durable-objects list
```

## Performance Optimization

### 1. Reduce Model Latency

Edit `src/handlers/chat.ts` to use a faster model:
```typescript
// Faster but less capable
'@cf/meta/llama-2-7b-chat-fp16'

// Balanced
'@cf/mistral/mistral-7b-instruct-v0.1'

// Most capable (default)
'@cf/meta/llama-3.3-70b-instruct-fp8-fast'
```

### 2. Optimize Prompts

Shorter system prompts reduce latency:
```typescript
const systemPrompt = `You are a helpful assistant.`;
```

### 3. Cache Responses

Add caching for common queries in the handler.

## Cost Estimation

### Workers AI Usage

- **Llama 3.3**: ~$0.50 per 1M tokens
- **Whisper**: ~$0.50 per 1M tokens

### Cloudflare Pricing

- **Workers**: Free tier includes 100,000 requests/day
- **Pages**: Free tier includes unlimited deployments
- **Durable Objects**: $0.15 per million requests

## Next Steps

1. **Customize the UI**: Edit `src/App.tsx` and components
2. **Add Authentication**: Integrate Cloudflare Access
3. **Extend Functionality**: Add more AI models or features
4. **Monitor Usage**: Set up alerts in Cloudflare Dashboard
5. **Scale**: Use Durable Objects for multi-user support

## Resources

- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
- [Workers AI Docs](https://developers.cloudflare.com/workers-ai/)
- [Durable Objects Guide](https://developers.cloudflare.com/workers/runtime-apis/durable-objects/)
- [Wrangler CLI Docs](https://developers.cloudflare.com/workers/wrangler/)
- [Pages Docs](https://developers.cloudflare.com/pages/)

## Support

For issues or questions:
1. Check the README.md for detailed documentation
2. Review Cloudflare's official documentation
3. Check browser console and worker logs
4. Test with `curl` to isolate frontend vs backend issues
