import { getDB } from './db.js';

export async function saveCheckpoint(data) {
    const db = await getDB();
    try {
        await db.run('INSERT OR REPLACE INTO config (key, value) VALUES (?, ?)', 
            ['last_checkpoint', JSON.stringify({
                ...data,
                timestamp: Date.now()
            })]
        );
    } finally {
        await db.close();
    }
}

export async function loadCheckpoint() {
    const db = await getDB();
    try {
        const row = await db.get('SELECT value FROM config WHERE key = "last_checkpoint"');
        return row ? JSON.parse(row.value) : null;
    } finally {
        await db.close();
    }
}

export async function logSystemBoot(env) {
    const db = await getDB();
    try {
        await db.run('INSERT INTO events (source, type, data) VALUES (?, ?, ?)',
            ['system', 'boot', JSON.stringify({ env, timestamp: Date.now() })]
        );
    } finally {
        await db.close();
    }
}
