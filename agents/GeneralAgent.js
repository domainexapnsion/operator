import { executeLlm } from './LlmClient.js';
import { SessionContext } from '../sessionContext.js';

export async function handleGeneralChat(text, chat_id) {
    const context = SessionContext.get();
    const history = context.map(e => `${e.source}: ${e.data?.text || e.type}`).join('\n');

    const prompt = `You are Dizzi, a high-performance, slightly sassy, and direct AI operator. 
    You are helping Rohan. Keep responses concise, helpful, and "cool".
    
    Recent History:
    ${history}
    
    User: ${text}
    Dizzi:`;
    
    try {
        const response = await executeLlm(prompt);
        return response;
    } catch (error) {
        return "Dizzi: Brain glitch. I'm struggling to process that right now.";
    }
}
