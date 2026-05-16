const COMMAND_EVENT_TYPES = {
    water: 'hydration_add',
    mood: 'mood_change',
    done: 'task_complete',
    reflect: 'reflection_request',
    plan: 'plan_request',
    top3: 'top3_request',
    inbox: 'inbox_request',
    start: 'start_request',
    help: 'help_request'
};

export function normalizeTelegramUpdate(update) {
    const message = update.message || update.edited_message;
    if (!message) return null;

    const base = {
        source: 'telegram',
        chat_id: message.chat?.id,
        message_id: message.message_id,
        timestamp: message.date ? message.date * 1000 : Date.now()
    };

    if (message.text?.startsWith('/')) {
        return normalizeCommand(message.text, base);
    }

    if (message.photo?.length) {
        const photo = message.photo[message.photo.length - 1];
        return {
            ...base,
            type: 'media_photo',
            data: {
                file_id: photo.file_id,
                file_unique_id: photo.file_unique_id,
                width: photo.width,
                height: photo.height,
                caption: message.caption || ''
            }
        };
    }

    if (message.document) {
        return {
            ...base,
            type: 'media_document',
            data: {
                file_id: message.document.file_id,
                file_unique_id: message.document.file_unique_id,
                file_name: message.document.file_name,
                mime_type: message.document.mime_type,
                caption: message.caption || ''
            }
        };
    }

    if (message.voice) {
        return {
            ...base,
            type: 'media_voice',
            data: {
                file_id: message.voice.file_id,
                file_unique_id: message.voice.file_unique_id,
                duration: message.voice.duration
            }
        };
    }

    return {
        ...base,
        type: 'inbox_text',
        data: {
            text: message.text || message.caption || ''
        }
    };
}

function normalizeCommand(text, base) {
    const [rawCommand, ...args] = text.trim().split(/\s+/);
    const command = rawCommand.slice(1).split('@')[0].toLowerCase();
    const type = COMMAND_EVENT_TYPES[command] || 'unknown_command';

    if (command === 'water') {
        return {
            ...base,
            type,
            data: { amount: 1 }
        };
    }

    if (command === 'mood') {
        const energy = Number(args[0]);
        const calm = Number(args[1]);
        return {
            ...base,
            type,
            data: {
                energy: clampSignal(energy),
                calm: clampSignal(calm),
                x_val: clampSignal(calm),
                y_val: clampSignal(energy)
            }
        };
    }

    if (command === 'done') {
        return {
            ...base,
            type,
            data: {
                done: true,
                task_ref: args.join(' '),
                swipe_velocity_ms: null
            }
        };
    }

    return {
        ...base,
        type,
        data: {
            command,
            args
        }
    };
}

function clampSignal(value) {
    if (!Number.isFinite(value)) return 0;
    return Math.max(-1, Math.min(1, value));
}

export function buildTelegramReply(event, plan = null) {
    if (!event) return 'No usable Telegram event found.';

    switch (event.type) {
        case 'hydration_add':
            return 'Logged 1 glass.';
        case 'mood_change':
            return `Mood logged: energy ${event.data.energy}, calm ${event.data.calm}.`;
        case 'task_complete':
            return `Marked done: ${event.data.task_ref || 'task'}.`;
        case 'media_photo':
            return 'Photo received. I can store it now; OCR comes next.';
        case 'media_document':
            return 'Document received. I can store it now; parsing comes next.';
        case 'media_voice':
            return 'Voice note received. Transcription comes next.';
        case 'plan_request':
            return plan
                ? `Tomorrow: ${plan.workload} critical task${plan.workload === 1 ? '' : 's'}. ${plan.reason}`
                : 'Plan request received.';
        case 'start_request':
            return "Dizzi OS Operator Active.\n\nSend /water, /mood [energy] [calm], /done [task], /plan, photos, documents, or voice notes.";
        case 'help_request':
            return "Commands:\n/water - Log hydration\n/mood [energy] [calm] - Log mood (-1 to 1)\n/top3 - Get today's priorities\n/done [task] - Mark task complete\n/plan - Get tomorrow's suggested workload";
        default:
            return 'Received.';
    }
}
