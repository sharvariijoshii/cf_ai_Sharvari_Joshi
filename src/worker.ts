import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { ConversationState } from './durable-objects/conversation-state';
import { handleChat } from './handlers/chat';
import { handleVoiceTranscription } from './handlers/voice';

type Env = {
  CONVERSATION_STATE: DurableObjectNamespace;
  AI: Ai;
};

const app = new Hono<{ Bindings: Env }>();

// Enable CORS for frontend communication
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'OPTIONS'],
  allowHeaders: ['Content-Type'],
}));

// Health check endpoint
app.get('/health', (c) => {
  return c.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Chat endpoint - handles text input and LLM inference
app.post('/api/chat', async (c) => {
  try {
    const { message, conversationId } = await c.req.json();
    
    if (!message || !conversationId) {
      return c.json({ error: 'Missing message or conversationId' }, 400);
    }

    const response = await handleChat(c.env, message, conversationId);
    return c.json(response);
  } catch (error) {
    console.error('Chat error:', error);
    return c.json({ error: 'Failed to process chat message' }, 500);
  }
});

// Voice transcription endpoint
app.post('/api/voice/transcribe', async (c) => {
  try {
    const formData = await c.req.formData();
    const audioFile = formData.get('audio') as File;
    const conversationId = formData.get('conversationId') as string;

    console.log('Voice endpoint - audioFile:', audioFile?.name, 'size:', audioFile?.size, 'type:', audioFile?.type);

    if (!audioFile || !conversationId) {
      console.error('Missing audio file or conversationId', { audioFile: !!audioFile, conversationId });
      return c.json({ error: 'Missing audio file or conversationId' }, 400);
    }

    if (audioFile.size === 0) {
      console.error('Audio file is empty');
      return c.json({ error: 'Audio file is empty' }, 400);
    }

    const response = await handleVoiceTranscription(c.env, audioFile, conversationId);
    return c.json(response);
  } catch (error) {
    console.error('Voice transcription error:', error);
    return c.json({ error: 'Failed to transcribe audio', details: String(error) }, 500);
  }
});

// Get conversation history
app.get('/api/conversation/:id', async (c) => {
  try {
    const conversationId = c.req.param('id');
    const id = c.env.CONVERSATION_STATE.idFromName(conversationId);
    const stub = c.env.CONVERSATION_STATE.get(id);
    const state = await stub.fetch('http://internal/get-state');
    
    if (!state.ok) {
      return c.json({ error: 'Conversation not found' }, 404);
    }

    const data = await state.json();
    return c.json(data);
  } catch (error) {
    console.error('Get conversation error:', error);
    return c.json({ error: 'Failed to retrieve conversation' }, 500);
  }
});

// Create new conversation
app.post('/api/conversation', async (c) => {
  try {
    const { conversationId } = await c.req.json();
    
    if (!conversationId) {
      return c.json({ error: 'Missing conversationId' }, 400);
    }

    const id = c.env.CONVERSATION_STATE.idFromName(conversationId);
    const stub = c.env.CONVERSATION_STATE.get(id);
    const response = await stub.fetch('http://internal/initialize', {
      method: 'POST',
    });

    if (!response.ok) {
      return c.json({ error: 'Failed to create conversation' }, 500);
    }

    return c.json({ conversationId, created: true });
  } catch (error) {
    console.error('Create conversation error:', error);
    return c.json({ error: 'Failed to create conversation' }, 500);
  }
});

// Export Durable Object
export { ConversationState };

// Export worker
export default app;
