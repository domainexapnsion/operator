import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONTEXT_FILE = path.join(__dirname, 'session_context.jsonl');
const MAX_CONTEXT_LINES = 20;

/**
 * OpenClaw-style Session Context
 * Maintains a high-velocity short-term memory buffer in JSONL format.
 */
export class SessionContext {
    static async append(event) {
        const line = JSON.stringify(event) + '\n';
        fs.appendFileSync(CONTEXT_FILE, line);
        this.trim();
    }

    static get() {
        if (!fs.existsSync(CONTEXT_FILE)) return [];
        const lines = fs.readFileSync(CONTEXT_FILE, 'utf-8').trim().split('\n');
        return lines.map(l => JSON.parse(l));
    }

    static trim() {
        const lines = this.get();
        if (lines.length > MAX_CONTEXT_LINES) {
            const trimmed = lines.slice(-MAX_CONTEXT_LINES);
            fs.writeFileSync(CONTEXT_FILE, trimmed.map(l => JSON.stringify(l)).join('\n') + '\n');
        }
    }

    static getPromptSummary() {
        const events = this.get();
        if (events.length === 0) return "No recent history.";
        return events.map(e => `[${new Date(e.timestamp).toLocaleTimeString()}] ${e.source}: ${e.type}`).join('\n');
    }
}
