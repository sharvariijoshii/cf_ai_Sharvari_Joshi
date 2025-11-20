import { nanoid } from 'nanoid';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface ConversationData {
  id: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export class ConversationState implements DurableObject {
  private state!: ConversationData;
  private storage: DurableObjectStorage;
  private id: string;

  constructor(state: DurableObjectState) {
    this.storage = state.storage;
    this.id = state.id.toString();
  }

  async initialize(): Promise<void> {
    this.state = {
      id: this.id,
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await this.storage.put('state', JSON.stringify(this.state));
  }

  async getState(): Promise<ConversationData> {
    const stored = await this.storage.get('state');
    if (stored) {
      this.state = JSON.parse(stored as string);
    } else {
      await this.initialize();
    }
    return this.state;
  }

  async addMessage(role: 'user' | 'assistant', content: string): Promise<Message> {
    const state = await this.getState();
    const message: Message = {
      id: nanoid(),
      role,
      content,
      timestamp: Date.now(),
    };
    state.messages.push(message);
    state.updatedAt = Date.now();
    await this.storage.put('state', JSON.stringify(state));
    this.state = state;
    return message;
  }

  async getMessages(): Promise<Message[]> {
    const state = await this.getState();
    return state.messages;
  }

  async clearMessages(): Promise<void> {
    const state = await this.getState();
    state.messages = [];
    state.updatedAt = Date.now();
    await this.storage.put('state', JSON.stringify(state));
    this.state = state;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (path === '/get-state' && request.method === 'GET') {
        const state = await this.getState();
        return new Response(JSON.stringify(state), {
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (path === '/initialize' && request.method === 'POST') {
        await this.initialize();
        return new Response(JSON.stringify({ success: true }), {
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (path === '/add-message' && request.method === 'POST') {
        const { role, content } = await request.json();
        const message = await this.addMessage(role, content);
        return new Response(JSON.stringify(message), {
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (path === '/get-messages' && request.method === 'GET') {
        const messages = await this.getMessages();
        return new Response(JSON.stringify({ messages }), {
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (path === '/clear-messages' && request.method === 'POST') {
        await this.clearMessages();
        return new Response(JSON.stringify({ success: true }), {
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return new Response('Not Found', { status: 404 });
    } catch (error) {
      console.error('Durable Object error:', error);
      return new Response(JSON.stringify({ error: 'Internal error' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }
}
