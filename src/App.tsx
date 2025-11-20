import React, { useState, useRef, useEffect } from 'react';
import { nanoid } from 'nanoid';
import ChatInterface from './components/ChatInterface';
import VoiceInput from './components/VoiceInput';
import ConversationHistory from './components/ConversationHistory';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export default function App() {
  const [conversationId] = useState(() => nanoid());
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inputMode, setInputMode] = useState<'text' | 'voice'>('text');

  // Initialize conversation on mount
  useEffect(() => {
    const initializeConversation = async () => {
      try {
        const response = await fetch('/api/conversation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ conversationId }),
        });

        if (!response.ok) {
          throw new Error('Failed to initialize conversation');
        }

        // Fetch initial conversation state
        const historyResponse = await fetch(`/api/conversation/${conversationId}`);
        if (historyResponse.ok) {
          const data = await historyResponse.json();
          setMessages(data.messages || []);
        }
      } catch (err) {
        console.error('Initialization error:', err);
        setError('Failed to initialize conversation');
      }
    };

    initializeConversation();
  }, [conversationId]);

  const handleSendMessage = async (message: string) => {
    if (!message.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, conversationId }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const data = await response.json();

      // Fetch updated conversation to get both messages
      const historyResponse = await fetch(`/api/conversation/${conversationId}`);
      if (historyResponse.ok) {
        const historyData = await historyResponse.json();
        setMessages(historyData.messages || []);
      }
    } catch (err) {
      console.error('Send message error:', err);
      setError(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = async (audioBlob: Blob) => {
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      const extension = audioBlob.type.includes('webm') ? 'webm' : 'mp4';
      formData.append('audio', audioBlob, `audio.${extension}`);
      formData.append('conversationId', conversationId);

      const response = await fetch('/api/voice/transcribe', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to process voice input');
      }

      const data = await response.json();

      // Fetch updated conversation
      const historyResponse = await fetch(`/api/conversation/${conversationId}`);
      if (historyResponse.ok) {
        const historyData = await historyResponse.json();
        setMessages(historyData.messages || []);
      }
    } catch (err) {
      console.error('Voice input error:', err);
      setError(err instanceof Error ? err.message : 'Failed to process voice input');
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    try {
      const stub = fetch(`/api/conversation/${conversationId}`, {
        method: 'DELETE',
      });
      setMessages([]);
    } catch (err) {
      console.error('Clear history error:', err);
      setError('Failed to clear history');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="max-w-5xl mx-auto h-screen flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-b from-slate-800/80 to-slate-800/40 backdrop-blur-xl border-b border-slate-700/30 px-8 py-6 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <span className="text-lg">✨</span>
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                  AI Assistant
                </h1>
                <p className="text-xs text-slate-400 mt-1">Powered by Llama 3.3 on Cloudflare Workers</p>
              </div>
            </div>
            <div className="flex gap-4 items-center">
              {/* Input Mode Toggle */}
              <div className="flex gap-2 bg-slate-700/50 p-1.5 rounded-xl border border-slate-600/50 shadow-lg">
                <button
                  onClick={() => setInputMode('text')}
                  className={`px-4 py-2 rounded-lg transition-all duration-200 font-semibold text-sm flex items-center gap-2 ${
                    inputMode === 'text'
                      ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <span>📝</span>
                  <span>Text</span>
                </button>
                <button
                  onClick={() => setInputMode('voice')}
                  className={`px-4 py-2 rounded-lg transition-all duration-200 font-semibold text-sm flex items-center gap-2 ${
                    inputMode === 'voice'
                      ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <span>🎤</span>
                  <span>Voice</span>
                </button>
              </div>

              {/* Clear Button */}
              <button
                onClick={handleClearHistory}
                className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-slate-700 to-slate-600 hover:from-slate-600 hover:to-slate-500 text-white transition-all duration-200 text-sm font-semibold shadow-md hover:shadow-lg hover:scale-105 flex items-center gap-2"
              >
                <span>🗑️</span>
                <span>Clear</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {/* Conversation History */}
          <ConversationHistory messages={messages} loading={loading} />

          {/* Error Message */}
          {error && (
            <div className="px-8 py-4 bg-gradient-to-r from-red-900/30 to-red-800/20 border border-red-600/40 text-red-200 rounded-xl mx-6 mb-4 shadow-lg backdrop-blur-sm animate-pulse">
              <div className="flex items-center gap-2">
                <span className="text-lg">⚠️</span>
                <span className="font-medium">{error}</span>
              </div>
            </div>
          )}

          {/* Input Area */}
          <div className="border-t border-slate-700/30 bg-gradient-to-t from-slate-800/60 to-slate-800/30 backdrop-blur-xl p-8 shadow-2xl">
            {inputMode === 'text' ? (
              <ChatInterface onSendMessage={handleSendMessage} disabled={loading} />
            ) : (
              <VoiceInput onVoiceInput={handleVoiceInput} disabled={loading} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
