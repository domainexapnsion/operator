import { executeLlm } from './LlmClient.js';

export async function handleStudyRequest(text, chat_id) {
    const prompt = `You are the Dizzi Study Expert (Alakazam). 
    You help Rohan with learning, revision, and academic organization.
    User Request: ${text}
    Dizzi Study:`;
    
    try {
        return await executeLlm(prompt);
    } catch (error) {
        return "Dizzi: Study brain is a bit foggy. Try again later.";
    }
}

export async function getDueRevisions() { 
    return []; 
}
