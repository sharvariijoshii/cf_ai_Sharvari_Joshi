# Quick Start Guide

## 1-Minute Setup

```bash
# Navigate to project
cd /Users/sharvarijoshi/CascadeProjects/cloudflare-ai-app

# Install dependencies
npm install

# Start development server
npm run dev
```

Then open: **http://localhost:5173**

## Common Commands

### Development
```bash
npm run dev          # Start local dev server
npm run build        # Build worker and frontend
npm run build:worker # Build only worker
npm run build:pages  # Build only frontend
```

### Deployment
```bash
wrangler login                                    # Authenticate with Cloudflare
wrangler pages project create cloudflare-ai-app  # Create Pages project (first time)
npm run deploy                                    # Deploy to Cloudflare
```

### Debugging
```bash
wrangler tail        # View live worker logs
wrangler dev         # Run worker locally
npm run preview      # Preview production build
```

## First Time Setup Checklist

- [ ] Have Node.js 18+ installed
- [ ] Have Cloudflare account
- [ ] Run `npm install`
- [ ] Run `wrangler login`
- [ ] Run `npm run dev`
- [ ] Open http://localhost:5173
- [ ] Test chat functionality
- [ ] Test voice input
- [ ] Run `npm run deploy` when ready

## Testing Locally

### Test Chat
1. Open http://localhost:5173
2. Type a message
3. Click "Send"
4. Wait for AI response

### Test Voice
1. Click "🎤 Voice" button
2. Click "Start Recording"
3. Speak your message
4. Click "Stop Recording"
5. Wait for transcription and response

### Test API with curl
```bash
# Chat endpoint
curl -X POST http://localhost:8787/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Hello","conversationId":"test123"}'

# Health check
curl http://localhost:8787/health
```

## Deployment Steps

### Step 1: Create Pages Project
```bash
wrangler pages project create cloudflare-ai-app
```

### Step 2: Deploy
```bash
npm run deploy
```

### Step 3: Access Your App
```
https://cloudflare-ai-app.pages.dev
```

## Customization Quick Tips

### Change AI Model
Edit `src/handlers/chat.ts` line 28:
```typescript
'@cf/meta/llama-2-7b-chat-fp16'  // Faster
'@cf/mistral/mistral-7b-instruct-v0.1'  // Balanced
```

### Change System Prompt
Edit `src/handlers/chat.ts` line 30:
```typescript
const systemPrompt = `Your custom prompt here`;
```

### Change UI Colors
Edit `src/App.tsx` and `src/components/` files:
- Replace `bg-blue-600` with your color
- Replace `text-white` with your color

### Change Theme
Edit `tailwind.config.js` to customize colors

## Troubleshooting Quick Fixes

### "npm: command not found"
```bash
# Install Node.js from https://nodejs.org/
```

### "wrangler: command not found"
```bash
npm install -g wrangler
# or use: npx wrangler
```

### "Cannot find module"
```bash
rm -rf node_modules package-lock.json
npm install
```

### "Workers AI not available"
1. Check Cloudflare account has Workers AI enabled
2. Verify plan supports Workers AI
3. Check wrangler.toml has correct config

### Port 8787 already in use
```bash
# Kill process using port 8787
lsof -ti:8787 | xargs kill -9
# or use different port
wrangler dev --port 8788
```

## File Locations

| File | Purpose |
|------|---------|
| `src/worker.ts` | Main backend entry point |
| `src/handlers/chat.ts` | Chat message processing |
| `src/handlers/voice.ts` | Voice transcription |
| `src/durable-objects/conversation-state.ts` | Conversation storage |
| `src/App.tsx` | Main React component |
| `src/components/` | UI components |
| `wrangler.toml` | Cloudflare configuration |
| `vite.config.ts` | Frontend build config |

## Environment Variables

### Local Development (.env.local)
```
VITE_API_URL=http://localhost:8787
```

### Production (Cloudflare Dashboard)
Set in Workers → Settings → Environment Variables

## Useful Links

- [Cloudflare Dashboard](https://dash.cloudflare.com)
- [Workers AI Models](https://developers.cloudflare.com/workers-ai/models/)
- [Durable Objects Guide](https://developers.cloudflare.com/workers/runtime-apis/durable-objects/)
- [Hono.js Docs](https://hono.dev/)
- [React Docs](https://react.dev/)

## Performance Tips

1. **Faster responses**: Use smaller model
2. **Better quality**: Use larger model (default)
3. **Lower costs**: Reduce max_tokens
4. **Better UX**: Add loading indicators (already done)

## Cost Estimation

- **Free tier**: 100,000 requests/day
- **AI usage**: ~$0.50 per 1M tokens
- **Storage**: $0.15 per 1M Durable Object requests
- **Typical app**: <$1/month for light usage

## Next Steps

1. ✅ Get it running locally
2. ✅ Test the features
3. ✅ Customize the UI
4. ✅ Deploy to Cloudflare
5. ✅ Share with others
6. ✅ Monitor usage
7. ✅ Iterate and improve

## Need Help?

1. Check README.md for detailed docs
2. Check SETUP_GUIDE.md for setup issues
3. Check PROJECT_SUMMARY.md for overview
4. View logs: `wrangler tail`
5. Check browser console for errors
6. Review Cloudflare docs

---

**Ready to go?** Start with:
```bash
npm install && npm run dev
```
