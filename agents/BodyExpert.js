import { executeLlm } from './LlmClient.js';

export async function handleBodyRequest(text, chat_id) {
    const prompt = `You are the Dizzi Body Expert. 
    You help Rohan with fitness, nutrition, hydration, and sleep.
    User Request: ${text}
    Dizzi Body:`;
    
    try {
        return await executeLlm(prompt);
    } catch (error) {
        return "Dizzi: I'm currently unable to access my physical health database.";
    }
}
