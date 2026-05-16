import { executeLlm } from './LlmClient.js';

export async function handleInsightRequest(text, chat_id) {
    const prompt = `You are the Dizzi Behavior Expert. 
    You analyze Rohan's patterns, mood, and habits to provide insights.
    User Request: ${text}
    Dizzi Insight:`;
    
    try {
        return await executeLlm(prompt);
    } catch (error) {
        return "Dizzi: Behavior analysis engine is warming up. Try again later.";
    }
}
