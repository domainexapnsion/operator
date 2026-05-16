import readline from 'readline';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDB } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const question = query => new Promise(resolve => rl.question(query, resolve));

async function runSetup() {
    console.log('🌀 Dizzy OS Onboarding & Config Wizard\n');

    // Load existing .env if it exists
    const envPath = path.join(process.cwd(), '.env');
    let existingEnv = {};
    if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, 'utf-8');
        content.split('\n').forEach(line => {
            const [key, value] = line.split('=');
            if (key && value) existingEnv[key.trim()] = value.trim();
        });
        console.log('📦 Existing configuration detected.');
    }

    const config = { ...existingEnv };

    const askIfNeeded = async (key, prompt, secret = false) => {
        if (config[key]) {
            const change = await question(`${prompt} (Current: ${secret ? '********' : config[key]}) [Press Enter to keep, or type new value]: `);
            if (change.trim()) config[key] = change.trim();
        } else {
            const val = await question(`${prompt}: `);
            if (val.trim()) config[key] = val.trim();
        }
    };

    await askIfNeeded('TELEGRAM_BOT_TOKEN', '1. Telegram Bot Token');
    await askIfNeeded('GEMINI_API_KEY', '2. Gemini API Key', true);
    await askIfNeeded('GROQ_API_KEY', '3. Groq API Key', true);
    await askIfNeeded('OPENROUTER_API_KEY', '4. OpenRouter API Key', true);
    await askIfNeeded('XAI_API_KEY', '5. xAI (Grok) API Key', true);
    await askIfNeeded('TELEGRAM_MY_CHAT_ID', '6. Telegram Chat ID');
    
    if (!config['PORT']) config['PORT'] = '3000';

    const envContent = Object.entries(config)
        .map(([k, v]) => `${k}=${v}`)
        .join('\n');

    fs.writeFileSync(envPath, envContent);
    console.log('\n✅ Configuration updated.');

    console.log('\nInitializing database...');
    await initDB();

    console.log('\n🚀 Setup complete! Start the brain with: node bot.js or start_dizzi.bat');
    rl.close();
}

runSetup().catch(err => {
    console.error('Setup failed:', err);
    rl.close();
});
