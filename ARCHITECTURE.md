# Architecture Documentation

## System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    User Browser                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  React Frontend (Cloudflare Pages)                   │   │
│  │  ├─ Chat Interface Component                         │   │
│  │  ├─ Voice Input Component                            │   │
│  │  └─ Conversation History Component                   │   │
│  └──────────────────────────────────────────────────────┘   │
└──────────────────┬──────────────────────────────────────────┘
                   │ HTTP/REST API
                   ▼
┌─────────────────────────────────────────────────────────────┐
│         Cloudflare Workers (Backend)                         │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Hono.js Router                                      │   │
│  │  ├─ POST /api/chat                                   │   │
│  │  ├─ POST /api/voice/transcribe                       │   │
│  │  ├─ GET /api/conversation/:id                        │   │
│  │  └─ POST /api/conversation                           │   │
│  └──────────────────────────────────────────────────────┘   │
│                      │                                       │
│  ┌──────────────────┴──────────────────┐                    │
│  ▼                                      ▼                    │
│  ┌──────────────────┐      ┌──────────────────────────┐    │
│  │ Chat Handler     │      │ Voice Handler            │    │
│  │ - Process text   │      │ - Transcribe audio       │    │
│  │ - Call LLM       │      │ - Process transcription  │    │
│  │ - Store message  │      │ - Call chat handler      │    │
│  └──────────────────┘      └──────────────────────────┘    │
│         │                              │                    │
│         └──────────────┬───────────────┘                    │
│                        ▼                                    │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Cloudflare Workers AI                               │   │
│  │  ├─ Llama 3.3 70B (LLM)                              │   │
│  │  └─ Whisper (Speech-to-Text)                         │   │
│  └──────────────────────────────────────────────────────┘   │
│                        │                                    │
│         ┌──────────────┴──────────────┐                    │
│         ▼                              ▼                    │
│  ┌──────────────────┐      ┌──────────────────────────┐    │
│  │ Durable Objects  │      │ Conversation State       │    │
│  │ - Store messages │      │ - Message history        │    │
│  │ - Persist state  │      │ - Timestamps             │    │
│  │ - Sync updates   │      │ - Conversation metadata  │    │
│  └──────────────────┘      └──────────────────────────┘    │
│                                       │                    │
│                                       ▼                    │
│                        ┌──────────────────────────┐        │
│                        │ Durable Object Storage   │        │
│                        │ (Persistent Key-Value)   │        │
│                        └──────────────────────────┘        │
└─────────────────────────────────────────────────────────────┘
```

## Component Details

### Frontend (React + Tailwind)

#### App.tsx
- **Purpose**: Main application component
- **Responsibilities**:
  - Manage conversation state
  - Handle message sending
  - Toggle between text/voice modes
  - Display error messages
  - Coordinate between components

#### ChatInterface.tsx
- **Purpose**: Text input component
- **Features**:
  - Text input field
  - Send button
  - Disabled state during loading
  - Form submission handling

#### VoiceInput.tsx
- **Purpose**: Voice recording component
- **Features**:
  - Start/stop recording button
  - MediaRecorder API integration
  - Recording indicator
  - Audio blob generation

#### ConversationHistory.tsx
- **Purpose**: Message display component
- **Features**:
  - Message list rendering
  - User vs assistant styling
  - Timestamps
  - Loading indicator
  - Auto-scroll to latest message

### Backend (Cloudflare Workers)

#### worker.ts
- **Purpose**: Main entry point and router
- **Routes**:
  - `POST /api/chat` - Text message handling
  - `POST /api/voice/transcribe` - Voice transcription
  - `GET /api/conversation/:id` - Retrieve history
  - `POST /api/conversation` - Create conversation
  - `GET /health` - Health check
- **Features**:
  - CORS enabled
  - Error handling
  - Request validation

#### handlers/chat.ts
- **Purpose**: Process chat messages
- **Flow**:
  1. Store user message in Durable Object
  2. Retrieve conversation history
  3. Build prompt with context
  4. Call Llama 3.3 via Workers AI
  5. Store assistant response
  6. Return response to client
- **Context**: Uses last 10 messages for context

#### handlers/voice.ts
- **Purpose**: Process voice input
- **Flow**:
  1. Convert audio file to ArrayBuffer
  2. Call Whisper for transcription
  3. Pass transcription to chat handler
  4. Return transcription + response
- **Format**: Expects WAV audio

### State Management (Durable Objects)

#### conversation-state.ts
- **Purpose**: Persistent conversation storage
- **Methods**:
  - `initialize()` - Create new conversation
  - `getState()` - Retrieve full state
  - `addMessage()` - Add message to history
  - `getMessages()` - Get all messages
  - `clearMessages()` - Clear history
- **Storage**: Uses Durable Object storage API
- **Isolation**: Per-conversation isolation

## Data Flow

### Chat Message Flow

```
User Input
    ↓
ChatInterface Component
    ↓
App.tsx (handleSendMessage)
    ↓
POST /api/chat
    ↓
worker.ts (chat route)
    ↓
handlers/chat.ts
    ├─ Add user message to Durable Object
    ├─ Retrieve conversation history
    ├─ Build prompt with context
    ├─ Call Llama 3.3 via Workers AI
    ├─ Add assistant response to Durable Object
    └─ Return response
    ↓
App.tsx (update messages)
    ↓
ConversationHistory Component
    ↓
User sees response
```

### Voice Input Flow

```
User speaks
    ↓
VoiceInput Component (MediaRecorder)
    ↓
Audio Blob
    ↓
App.tsx (handleVoiceInput)
    ↓
POST /api/voice/transcribe (multipart/form-data)
    ↓
worker.ts (voice route)
    ↓
handlers/voice.ts
    ├─ Convert audio to ArrayBuffer
    ├─ Call Whisper for transcription
    ├─ Pass to chat handler
    └─ Return transcription + response
    ↓
App.tsx (update messages)
    ↓
ConversationHistory Component
    ↓
User sees transcription and response
```

## API Contract

### Request/Response Examples

#### Chat Request
```json
{
  "message": "What is the capital of France?",
  "conversationId": "conv_abc123"
}
```

#### Chat Response
```json
{
  "response": "The capital of France is Paris.",
  "messageId": "msg_xyz789"
}
```

#### Voice Request
```
POST /api/voice/transcribe
Content-Type: multipart/form-data

audio: [WAV file]
conversationId: conv_abc123
```

#### Voice Response
```json
{
  "transcription": "What is the capital of France?",
  "response": "The capital of France is Paris.",
  "messageId": "msg_xyz789"
}
```

## Technology Decisions

### Why Hono.js?
- Lightweight and fast
- Great TypeScript support
- Built for Cloudflare Workers
- Excellent middleware ecosystem

### Why React?
- Component-based architecture
- Large ecosystem
- Great for real-time updates
- Easy state management

### Why Tailwind CSS?
- Utility-first approach
- Rapid UI development
- Responsive design built-in
- Dark mode support

### Why Durable Objects?
- Persistent state without database
- Strong consistency guarantees
- Per-conversation isolation
- Automatic scaling

### Why Llama 3.3?
- State-of-the-art performance
- Good context window (4K)
- Fast inference on Workers AI
- Excellent instruction following

### Why Whisper?
- Accurate transcription
- Multiple language support
- Robust to accents
- Available on Workers AI

## Scalability Considerations

### Horizontal Scaling
- Workers: Automatic scaling across Cloudflare network
- Pages: CDN distribution globally
- Durable Objects: Automatic sharding by ID

### Vertical Scaling
- Increase max_tokens for longer responses
- Increase context window (switch models)
- Add caching layer for frequent queries

### Cost Optimization
- Use smaller models for faster responses
- Reduce context window size
- Implement response caching
- Monitor token usage

## Security Considerations

### Input Validation
- Message length limits
- File size limits for audio
- Conversation ID validation
- CORS protection

### Data Privacy
- Durable Objects provide per-conversation isolation
- No data shared between conversations
- Automatic cleanup of old conversations
- No persistent logging of conversations

### API Security
- CORS configured
- Input sanitization
- Error message sanitization
- Rate limiting via Cloudflare

## Performance Metrics

### Expected Latencies
- Chat response: 2-5 seconds (LLM inference)
- Voice transcription: 1-2 seconds
- Network round trip: 100-500ms
- Total end-to-end: 3-7 seconds

### Throughput
- Workers: 100,000+ requests/day (free tier)
- Durable Objects: Millions of requests/day
- Pages: Unlimited requests

### Storage
- Per Durable Object: 1GB limit
- Typical conversation: <100KB
- Supports ~10,000 conversations per object

## Monitoring & Debugging

### Logs
- `wrangler tail` - Real-time worker logs
- Browser console - Frontend errors
- Cloudflare Dashboard - Analytics

### Metrics
- Request count
- Error rate
- Response time
- Token usage

### Debugging
- Add console.log statements
- Use browser DevTools
- Check Cloudflare logs
- Test with curl

## Future Enhancements

### Short Term
- Add conversation export
- Implement conversation search
- Add user preferences
- Add conversation sharing

### Medium Term
- Multi-user support with auth
- Database integration for long-term storage
- Multiple AI model selection
- Advanced conversation features

### Long Term
- Real-time collaboration
- Advanced analytics
- Custom model fine-tuning
- Enterprise features

## Deployment Architecture

```
Git Repository
    ↓
GitHub/GitLab
    ↓
Cloudflare Pages (Auto-deploy)
    ├─ Build: npm run build
    ├─ Deploy: dist/ folder
    └─ CDN: Global distribution
    
Cloudflare Workers
    ├─ Deploy: wrangler deploy
    ├─ Bindings: Workers AI, Durable Objects
    └─ Regions: Global edge network

Durable Objects
    ├─ Namespace: CONVERSATION_STATE
    ├─ Class: ConversationState
    └─ Storage: Persistent key-value
```

## Conclusion

This architecture provides:
- ✅ Scalability across Cloudflare's global network
- ✅ Low latency with edge computing
- ✅ Persistent state without a database
- ✅ Real-time AI responses
- ✅ Voice and text support
- ✅ Cost-effective operation
- ✅ Easy deployment and maintenance
