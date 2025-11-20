# Cloudflare AI Assistant

A full-stack AI-powered application built on Cloudflare's infrastructure with Llama 3.3, voice support, and persistent memory management.

## Features

- **LLM Integration**: Llama 3.3 70B via Cloudflare Workers AI
- **Text & Voice Input**: Chat interface with voice transcription support
- **Memory Management**: Durable Objects for persistent conversation state
- **Real-time Chat**: Streaming responses with conversation history
- **Modern UI**: React + Tailwind CSS with a beautiful dark theme
- **Serverless**: Fully deployed on Cloudflare infrastructure

## Architecture

### Backend (Cloudflare Workers)
- **Framework**: Hono.js for lightweight HTTP routing
- **AI Model**: Llama 3.3 70B Instruct via Workers AI
- **Speech-to-Text**: OpenAI Whisper via Workers AI
- **State Management**: Durable Objects for conversation persistence
- **Endpoints**:
  - `POST /api/chat` - Send text messages
  - `POST /api/voice/transcribe` - Process voice input
  - `GET /api/conversation/:id` - Retrieve conversation history
  - `POST /api/conversation` - Create new conversation

### Frontend (Cloudflare Pages)
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS
- **Build Tool**: Vite
- **Features**:
  - Real-time chat interface
  - Voice recording and transcription
  - Conversation history display
  - Input mode toggle (text/voice)

### State Management (Durable Objects)
- Persistent conversation storage
- Message history with timestamps
- Automatic state synchronization
- Per-conversation isolation

## Prerequisites

- Node.js 18+ and npm
- Cloudflare account with Workers and Pages enabled
- Wrangler CLI (`npm install -g wrangler`)

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Wrangler

Create or update `wrangler.toml` with your Cloudflare account details:

```bash
wrangler login
```

### 3. Create Durable Object Binding

The Durable Object is automatically configured in `wrangler.toml`. You'll need to:

1. Create a migration for the Durable Object:
```bash
wrangler migrations create add_conversation_state
```

2. Update the migration file to include the ConversationState class

### 4. Environment Variables

Create a `.env.local` file (optional for local development):

```
CLOUDFLARE_ACCOUNT_ID=your_account_id
CLOUDFLARE_API_TOKEN=your_api_token
```

## Development

### Local Development

Run the development server with hot reload:

```bash
npm run dev
```

This starts:
- Wrangler dev server on `http://localhost:8787`
- Vite dev server on `http://localhost:5173`

The frontend will proxy API requests to the local worker.

### Build

Build both worker and frontend:

```bash
npm run build
```

Build only the worker:
```bash
npm run build:worker
```

Build only the frontend:
```bash
npm run build:pages
```

## Deployment

### Deploy to Cloudflare

```bash
npm run deploy
```

This will:
1. Build the worker and frontend
2. Deploy the worker to Cloudflare Workers
3. Deploy the frontend to Cloudflare Pages

### First-time Setup

1. Create a new Pages project:
```bash
wrangler pages project create cloudflare-ai-app
```

2. Deploy:
```bash
npm run deploy
```

3. Your app will be available at `https://cloudflare-ai-app.pages.dev`

## API Documentation

### Chat Endpoint

**POST** `/api/chat`

Request:
```json
{
  "message": "Hello, how are you?",
  "conversationId": "conv_123"
}
```

Response:
```json
{
  "response": "I'm doing well, thank you for asking!",
  "messageId": "msg_456"
}
```

### Voice Transcription

**POST** `/api/voice/transcribe`

Request (multipart/form-data):
- `audio`: WAV audio file
- `conversationId`: Conversation ID

Response:
```json
{
  "transcription": "What is the weather?",
  "response": "I don't have access to real-time weather data...",
  "messageId": "msg_789"
}
```

### Get Conversation

**GET** `/api/conversation/:id`

Response:
```json
{
  "id": "conv_123",
  "messages": [
    {
      "id": "msg_1",
      "role": "user",
      "content": "Hello",
      "timestamp": 1234567890
    },
    {
      "id": "msg_2",
      "role": "assistant",
      "content": "Hi there!",
      "timestamp": 1234567891
    }
  ],
  "createdAt": 1234567890,
  "updatedAt": 1234567891
}
```

## Project Structure

```
cloudflare-ai-app/
├── src/
│   ├── worker.ts                 # Main worker entry point
│   ├── handlers/
│   │   ├── chat.ts              # Chat message handler
│   │   └── voice.ts             # Voice transcription handler
│   ├── durable-objects/
│   │   └── conversation-state.ts # Conversation state management
│   ├── components/
│   │   ├── ChatInterface.tsx     # Text input component
│   │   ├── VoiceInput.tsx        # Voice recording component
│   │   └── ConversationHistory.tsx # Message display
│   ├── App.tsx                   # Main React app
│   ├── main.tsx                  # React entry point
│   └── index.css                 # Global styles
├── index.html                    # HTML template
├── wrangler.toml                 # Cloudflare Workers config
├── vite.config.ts                # Vite config
├── tailwind.config.js            # Tailwind CSS config
├── postcss.config.js             # PostCSS config
├── tsconfig.json                 # TypeScript config
├── package.json                  # Dependencies
└── README.md                      # This file
```

## Customization

### Change the AI Model

Edit `src/handlers/chat.ts` to use a different model:

```typescript
// Available models:
// @cf/meta/llama-3.3-70b-instruct-fp8-fast (default)
// @cf/meta/llama-2-7b-chat-fp16
// @cf/mistral/mistral-7b-instruct-v0.1
// @cf/openchat/openchat-3.5-0106
```

### Customize the UI

- Modify `src/App.tsx` for layout changes
- Update `tailwind.config.js` for theme customization
- Edit component files in `src/components/`

### Add System Prompts

Modify the `systemPrompt` in `src/handlers/chat.ts` to customize AI behavior.

## Limitations & Considerations

- **Token Limits**: Llama 3.3 has a 4K context window
- **Rate Limiting**: Cloudflare Workers AI has usage limits
- **Audio Format**: Voice input expects WAV format
- **Storage**: Durable Objects have storage limits (1GB per object)
- **Costs**: Check Cloudflare pricing for Workers AI usage

## Troubleshooting

### "Workers AI not available"
- Ensure your Cloudflare account has Workers AI enabled
- Check your plan supports Workers AI

### "Durable Object not found"
- Run migrations: `wrangler migrations apply`
- Verify the binding in `wrangler.toml`

### Voice input not working
- Check browser microphone permissions
- Ensure HTTPS in production (required for getUserMedia)
- Test with a different browser

### Build errors
- Clear `node_modules` and reinstall: `rm -rf node_modules && npm install`
- Update Wrangler: `npm install -g wrangler@latest`

## Performance Tips

1. **Optimize Prompts**: Shorter system prompts reduce latency
2. **Cache Responses**: Consider caching frequent queries
3. **Batch Requests**: Group multiple messages when possible
4. **Monitor Usage**: Track Workers AI usage in Cloudflare dashboard

## Security

- All API endpoints validate input
- CORS is configured for your domain
- Sensitive data should use environment variables
- Durable Objects provide data isolation per conversation

## Contributing

Feel free to extend this application with:
- Additional AI models
- Database integration for long-term storage
- User authentication
- Analytics and monitoring
- Advanced conversation features

## License

MIT

## Resources

- [Cloudflare Workers Documentation](https://developers.cloudflare.com/workers/)
- [Workers AI](https://developers.cloudflare.com/workers-ai/)
- [Durable Objects](https://developers.cloudflare.com/workers/runtime-apis/durable-objects/)
- [Cloudflare Pages](https://developers.cloudflare.com/pages/)
- [Hono.js](https://hono.dev/)
- [React Documentation](https://react.dev/)
