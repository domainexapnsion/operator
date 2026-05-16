import { getDB } from './db.js';

export async function logEvent(event) {
    if (!event) return;
    
    const db = await getDB();
    try {
        await db.run(
            'INSERT INTO events (source, type, data, timestamp) VALUES (?, ?, ?, ?)',
            [
                event.source || 'unknown',
                event.type,
                JSON.stringify(event.data || {}),
                event.timestamp ? new Date(event.timestamp).toISOString() : new Date().toISOString()
            ]
        );
        console.log(`[SQLite] Logged: ${event.type}`);
    } catch (err) {
        console.error('[DB Error] Failed to log event:', err);
    } finally {
        await db.close();
    }
}

export async function getHistory(limit = 50) {
    const db = await getDB();
    try {
        const rows = await db.all('SELECT * FROM events ORDER BY id DESC LIMIT ?', [limit]);
        return rows.map(row => ({
            ...row,
            data: JSON.parse(row.data)
        })).reverse();
    } catch (err) {
        console.error('[DB Error] Failed to fetch history:', err);
        return [];
    } finally {
        await db.close();
    }
}
