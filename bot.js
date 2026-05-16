import { EventBus } from './eventBus.js';
import { ToolManager } from './toolManager.js';
import { Bonjour } from 'bonjour-service';
import * as dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { Telegraf } from 'telegraf';
import { normalizeTelegramUpdate } from './telegramAdapter.js';
import { getDB } from './db.js';
import { updateLlmConfig, getCurrentModel, executeLlm, executeEmbedding } from './agents/LlmClient.js';
import { logSystemBoot, saveCheckpoint } from './checkpoint.js';
import { getDueRevisions, handleStudyRequest } from './agents/StudyExpert.js';
import { handleGeneralChat } from './agents/GeneralAgent.js';
import { generateSpeech } from './agents/TtsClient.js';
import { getHistory } from './eventStore.js';
import { fileURLToPath } from 'url';
import os from 'os';
import { DiscoveryExpert } from './agents/DiscoveryExpert.js';

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const discovery = new DiscoveryExpert();

const token = process.env.TELEGRAM_BOT_TOKEN;
const myChatId = process.env.TELEGRAM_MY_CHAT_ID;
const platform = process.env.NODE_ENV_PLATFORM || "Unknown";

let bot = null;
if (token) {
    try {
        bot = new Telegraf(token);
    } catch (e) {
        console.error("Failed to init Telegraf:", e.message);
    }
}

const bus = new EventBus();
const tools = new ToolManager();
const app = express();
const bonjour = new Bonjour();
const PORT = process.env.PORT || 3000;

const instanceId = Math.random().toString(36).substring(7);
bonjour.publish({ name: `dizzi-brain-${instanceId}`, type: 'http', port: PORT });
console.log(`[mDNS] Broadcasting dizzi-brain-${instanceId}.local on port ${PORT}`);

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../src')));

// API Ping for discovery
app.get('/api/ping', (req, res) => res.json({ ok: true, name: 'dizzi-brain' }));

// API System Stats
app.get('/api/system/stats', async (req, res) => {
    const mem = process.memoryUsage();
    res.json({
        ram: {
            used: Math.round(mem.rss / 1024 / 1024),
            total: Math.round(os.totalmem() / 1024 / 1024),
            free: Math.round(os.freemem() / 1024 / 1024),
            dizzi_heap: Math.round(mem.heapUsed / 1024 / 1024)
        },
        model: getCurrentModel(),
        platform: process.env.NODE_ENV_PLATFORM || "Termux",
        uptime: Math.round(process.uptime())
    });
});

// API Skill Install
app.post('/api/skills/install', async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: "Missing URL" });
    const skillName = path.basename(url).replace('.git', '');
    const targetDir = path.join(__dirname, 'skills', skillName);

    try {
        const { exec } = await import('child_process');
        exec(`git clone ${url} ${targetDir}`, (err) => {
            if (err) return res.status(500).json({ ok: false, error: err.message });
            tools.loadSkills(); // Hot reload
            res.json({ ok: true, skill: skillName });
        });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

// API for PWA
app.post('/api/chat', async (req, res) => {
    const { text, userId } = req.body;
    if (text === "/startup") {
        const greeting = await triggerStartupProtocol();
        return res.json({ response: greeting });
    }
    const event = {
        source: 'browser',
        type: 'inbox_text',
        data: { text },
        chat_id: userId || 'browser-user',
        timestamp: Date.now()
    };
    const response = await bus.emit(event);
    res.json({ response });
});

async function triggerStartupProtocol() {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const prompt = `System: Perform Startup Protocol. User: Rohan. Context: Time is ${timeStr}, Day/Date is ${dateStr}. Action: Generate a greeting for Rohan, mention the time/date, and give a blunt Now Directive. Max 50 words.`;
    return await handleGeneralChat('system', prompt);
}

// AI Gateways
app.post('/api/llm/complete', async (req, res) => {
    try { res.json({ result: await executeLlm(req.body.prompt, req.body.options) }); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/llm/embed', async (req, res) => {
    try { res.json({ embedding: await executeEmbedding(req.body.text) }); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

// Telegram Handlers
if (bot) {
    bot.on('message', async (ctx) => {
        const event = normalizeTelegramUpdate(ctx.update);
        if (!event) return;
        const reply = await bus.emit(event);
        await ctx.reply(reply).catch(e => console.error("Telegram reply failed:", e.message));
    });
}

// Periodic Tasks
setInterval(async () => {
    await discovery.checkHandoff(); // Check if we need to shift services
    const db = await getDB();
    try {
        const now = new Date();
        const today = now.toISOString().split('T')[0];
        const schedule = await db.get('SELECT * FROM user_routines WHERE date = ?', [today]);
        if (!schedule && bot && myChatId) {
            await bot.telegram.sendMessage(myChatId, "Dizzi: Rohan, you still haven't told me your daily schedule for today. Spit it out.").catch(() => {});
        }
    } finally {
        await db.close();
    }
}, 1000 * 60 * 60 * 2);

app.listen(PORT, '0.0.0.0', () => console.log(`Dizzi Gateway: http://localhost:${PORT}`));

tools.loadSkills();
tools.startOrbeetle();
  tools.startAlakazam();
await logSystemBoot(platform);

process.on('unhandledRejection', (reason) => {
    console.error('Unhandled Rejection:', reason);
});

if (bot) {
    bot.launch().then(async () => {
        console.log(`Dizzi OS Telegram: Online`);
        if (myChatId) {
            const response = await triggerStartupProtocol();
            await bot.telegram.sendMessage(myChatId, response).catch(() => {});
        }
    }).catch(err => {
        console.error('Dizzi Bot failed to reach Telegram. Local Server remains ONLINE.', err.message);
    });
}

process.once('SIGINT', async () => { 
    await discovery.triggerHandoff();
    tools.stopAll(); 
    if (bot) bot.stop('SIGINT'); 
});
process.once('SIGTERM', async () => { 
    await discovery.triggerHandoff();
    tools.stopAll(); 
    if (bot) bot.stop('SIGTERM'); 
});
