type Env = {
  CONVERSATION_STATE: DurableObjectNamespace;
  AI: Ai;
};

export async function handleChat(
  env: Env,
  message: string,
  conversationId: string
): Promise<{ response: string; messageId: string }> {
  try {
    // Add user message to conversation state
    const id = env.CONVERSATION_STATE.idFromName(conversationId);
    const stub = env.CONVERSATION_STATE.get(id);
    const addMessageResponse = await stub.fetch('http://internal/add-message', {
      method: 'POST',
      body: JSON.stringify({ role: 'user', content: message }),
    });

    if (!addMessageResponse.ok) {
      throw new Error('Failed to store user message');
    }

    // Get conversation history for context
    const historyResponse = await stub.fetch('http://internal/get-messages', {
      method: 'GET',
    });

    if (!historyResponse.ok) {
      throw new Error('Failed to retrieve conversation history');
    }

    const { messages } = await historyResponse.json();

    const systemPrompt = `You are a helpful AI assistant. Answer the user's question briefly and directly.`;

    // Do NOT include any conversation history - just answer the current question
    const fullPrompt = `${systemPrompt}\n\nUser: ${message}\n\nAssistant:`;

    // Call Llama 3.3 via Workers AI
    const response = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      prompt: fullPrompt,
      max_tokens: 150,
      temperature: 0.3,
    });

    // Extract the generated text
    const assistantMessage = (response as any).response || '';

    // Store assistant response in conversation state
    const storeResponse = await stub.fetch('http://internal/add-message', {
      method: 'POST',
      body: JSON.stringify({ role: 'assistant', content: assistantMessage }),
    });

    if (!storeResponse.ok) {
      throw new Error('Failed to store assistant message');
    }

    const storedMessage = await storeResponse.json();

    return {
      response: assistantMessage,
      messageId: storedMessage.id,
    };
  } catch (error) {
    console.error('Chat handler error:', error);
    throw error;
  }
}
