import { handleChat } from './chat';

type Env = {
  CONVERSATION_STATE: DurableObjectNamespace;
  AI: Ai;
};

export async function handleVoiceTranscription(
  env: Env,
  audioFile: File,
  conversationId: string
): Promise<{ transcription: string; response: string; messageId: string }> {
  try {
    // Convert file to byte array for Whisper
    const arrayBuffer = await audioFile.arrayBuffer();
    const audioArray = Array.from(new Uint8Array(arrayBuffer));

    // Pass audio as byte array to Whisper
    const transcriptionResponse = await env.AI.run('@cf/openai/whisper', {
      audio: audioArray,
    });

    // Extract transcription from response
    const transcription = (transcriptionResponse as any).text || '';

    if (!transcription) {
      console.error('No transcription found in response:', transcriptionResponse);
      throw new Error('Failed to transcribe audio - no transcription returned');
    }

    // Process the transcribed text through chat handler
    const chatResponse = await handleChat(env, transcription, conversationId);

    return {
      transcription,
      response: chatResponse.response,
      messageId: chatResponse.messageId,
    };
  } catch (error) {
    console.error('Voice transcription handler error:', error);
    throw error;
  }
}
