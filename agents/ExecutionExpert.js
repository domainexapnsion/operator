import { executeLlm } from './LlmClient.js';

export async function handleExecutionRequest(text, chat_id) {
    const prompt = `You are the Dizzi Execution Expert. 
    You help Rohan with task management, scheduling, and productivity.
    User Request: ${text}
    Dizzi Execution:`;
    
    try {
        return await executeLlm(prompt);
    } catch (error) {
        return "Dizzi: Scheduling system is currently offline.";
    }
}
