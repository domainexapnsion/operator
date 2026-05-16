import { getDB } from './db.js';
import { SessionContext } from './sessionContext.js';
import { handleBodyRequest } from './agents/BodyExpert.js';
import { handleExecutionRequest } from './agents/ExecutionExpert.js';
import { handleStudyRequest } from './agents/StudyExpert.js';
import { handleInsightRequest } from './agents/BehaviorExpert.js';
import { handleEnvironmentRequest } from './agents/EnvironmentExpert.js';
import { handleGeneralChat } from './agents/GeneralAgent.js';

/**
 * Dizzi Event Bus (OpenClaw Pattern)
 * Central hub for routing all universal events (messages, sensory data, crons).
 */
export class EventBus {
    constructor() {
        this.experts = {
            'STUDY': handleStudyRequest,
            'BODY': handleBodyRequest,
            'EXECUTION': handleExecutionRequest,
            'INSIGHT': handleInsightRequest,
            'ENVIRONMENT': handleEnvironmentRequest,
            'DIRECTIVE': handleGeneralChat
        };
    }

    /**
     * Standardized event processing
     * @param {Object} event - The universal event (OpenClaw schema)
     * @returns {Promise<string>} - Sassy response from Dizzi
     */
    async emit(event) {
        const { type, source, data, timestamp } = event;
        const ts = timestamp || Date.now();
        console.log(`[EventBus] ${type} from ${source}`);

        // 1. Log to persistent store
        await this.logToDB(event);

        // 2. Append to Short-Term Context (Memory Buffer)
        await SessionContext.append({ ...event, timestamp: ts });

        // 3. Handle based on type
        if (type === 'inbox_text' || type === 'command') {
            return this.routeByIntent(data.text || data.command, event);
        }

        if (type === 'media_photo' || type === 'media_voice') {
            return this.experts['STUDY'](data.text || 'Process media', 'system');
        }

        if (type === 'mood_change') {
            const moodResponse = await this.experts['INSIGHT'](`Evaluate mood: ${JSON.stringify(data)}`);
            return moodResponse;
        }

        return "Dizzi: Signal received and cataloged.";
    }

    async routeByIntent(text, event) {
        const { classifyIntent } = await import('./agents/Router.js');
        const intent = await classifyIntent(text);
        
        const handler = this.experts[intent] || handleGeneralChat;
        return await handler(text, event.chat_id || 'user');
    }

    async logToDB(event) {
        const db = await getDB();
        try {
            await db.run(
                'INSERT INTO events (source, type, data, timestamp) VALUES (?, ?, ?, ?)',
                [event.source, event.type, JSON.stringify(event.data), new Date(event.timestamp || Date.now()).toISOString()]
            );
        } finally {
            await db.close();
        }
    }
}
