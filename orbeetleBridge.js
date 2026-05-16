import axios from 'axios';

const ORBEETLE_URL = process.env.ORBEETLE_API_URL || 'http://localhost:8000';

export async function queryOrbeetle(query, notebookId = null) {
    console.log(`[Orbeetle Bridge] Routing query to Orbeetle: ${query}`);
    
    try {
        const response = await axios.post(`${ORBEETLE_URL}/chat/query`, {
            query: query,
            notebook_id: notebookId,
            mode: 'precise' // Use precise mode for medical/study accuracy
        });
        
        if (response.data && response.data.answer) {
            return response.data.answer;
        }
        
        return "Dizzi: Orbeetle returned an empty response. Check its logs.";
    } catch (err) {
        console.error('[Orbeetle Bridge Error]', err.message);
        if (err.code === 'ECONNREFUSED') {
            return "Dizzi: Orbeetle (the knowledge base) is currently offline. You need to start it separately or wait for me to auto-boot it.";
        }
        return "Dizzi: Error communicating with Orbeetle.";
    }
}
