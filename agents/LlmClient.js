import { GoogleGenerativeAI } from '@google/generative-ai';
import { OpenAI } from 'openai';
import Groq from 'groq-sdk';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let clients = {
    gemini: null,
    groq: null,
    openrouter: null,
    xai: null
};

let modelNames = {
    gemini: "gemini-1.5-flash",
    groq: "llama-3.3-70b-versatile",
    openrouter: "google/gemini-2.0-flash-001",
    xai: "grok-beta"
};

async function init() {
    // 1. Gemini Init
    let geminiKey = process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY_FALLBACK;
    if (geminiKey) {
        try {
            const genAI = new GoogleGenerativeAI(geminiKey);
            clients.gemini = genAI.getGenerativeModel({ model: modelNames.gemini });
            console.log("[LlmClient] Gemini initialized.");
        } catch (e) { console.error("[LlmClient] Gemini Init Error:", e.message); }
    }

    // 2. Groq Init
    if (process.env.GROQ_API_KEY) {
        try {
            clients.groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
            console.log("[LlmClient] Groq initialized.");
        } catch (e) { console.error("[LlmClient] Groq Init Error:", e.message); }
    }

    // 3. OpenRouter Init
    if (process.env.OPENROUTER_API_KEY) {
        try {
            clients.openrouter = new OpenAI({
                baseURL: "https://openrouter.ai/api/v1",
                apiKey: process.env.OPENROUTER_API_KEY,
                defaultHeaders: {
                    "HTTP-Referer": "https://github.com/dizzi-os",
                    "X-Title": "Dizzi OS"
                }
            });
            console.log("[LlmClient] OpenRouter initialized.");
        } catch (e) { console.error("[LlmClient] OpenRouter Init Error:", e.message); }
    }

    // 4. xAI Init
    if (process.env.XAI_API_KEY) {
        try {
            clients.xai = new OpenAI({
                apiKey: process.env.XAI_API_KEY,
                baseURL: "https://api.x.ai/v1",
            });
            console.log("[LlmClient] xAI initialized.");
        } catch (e) { console.error("[LlmClient] xAI Init Error:", e.message); }
    }
}

init();

export async function executeLlm(prompt, options = {}) {
    // Priority: Gemini -> Groq -> OpenRouter -> xAI
    
    // Attempt Gemini
    if (clients.gemini) {
        try {
            const result = await clients.gemini.generateContent(prompt);
            return (await result.response).text();
        } catch (err) {
            console.error("[LlmClient] Gemini failure, trying Groq...", err.message);
        }
    }

    // Attempt Groq
    if (clients.groq) {
        try {
            const chatCompletion = await clients.groq.chat.completions.create({
                messages: [{ role: 'user', content: prompt }],
                model: modelNames.groq,
            });
            return chatCompletion.choices[0].message.content;
        } catch (err) {
            console.error("[LlmClient] Groq failure, trying OpenRouter...", err.message);
        }
    }

    // Attempt OpenRouter
    if (clients.openrouter) {
        try {
            const completion = await clients.openrouter.chat.completions.create({
                model: modelNames.openrouter,
                messages: [{ role: "user", content: prompt }]
            });
            return completion.choices[0].message.content;
        } catch (err) {
            console.error("[LlmClient] OpenRouter failure, trying xAI...", err.message);
        }
    }

    // Attempt xAI
    if (clients.xai) {
        try {
            const completion = await clients.xai.chat.completions.create({
                model: modelNames.xai,
                messages: [{ role: "user", content: prompt }]
            });
            return completion.choices[0].message.content;
        } catch (err) {
            console.error("[LlmClient] xAI failure.", err.message);
        }
    }

    return "Dizzi: All my brains are offline. Check your API keys or connection.";
}

export async function executeEmbedding(text) {
    if (clients.gemini) {
        try {
            const result = await clients.gemini.embedContent(text);
            return result.embedding.values;
        } catch (e) {
            console.error("[LlmClient] Gemini Embedding failed:", e.message);
        }
    }
    return new Array(768).fill(0);
}

export function getCurrentModel() {
    return "Multi-Brain (Priority: Gemini)";
}

export async function updateLlmConfig(config) {
    if (config.model) modelNames.gemini = config.model; // Only updates gemini for now
    await init();
    return true;
}
