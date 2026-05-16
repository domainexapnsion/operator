import { executeLlm } from './LlmClient.js';

export async function handleEnvironmentRequest(text, chat_id) {
    const prompt = `You are the Dizzi Environment Expert. 
    You help Rohan with his surroundings, smart home setup, and ambient optimization.
    User Request: ${text}
    Dizzi Environment:`;
    
    try {
        return await executeLlm(prompt);
    } catch (error) {
        return "Dizzi: I can't feel the room right now.";
    }
}
