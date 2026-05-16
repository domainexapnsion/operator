# 🌀 Dizzi Operator

This is the "Brain" of Dizzi OS. It handles Telegram interactions, serves the PWA, and manages the 5-Operator Expert system.

## 🏃 Quick Start

```bash
bash start_dizzi.sh
```

## 📂 Architecture

- `bot.js`: The central entry point (Express Server + Telegraf Bot).
- `agents/`: The Expert Operators (Body, Knowledge, Execution, Insight, Environment, Router).
- `db.js`: SQLite database management.
- `checkpoint.js`: Resilience and persistence logic.
- `telegramAdapter.js`: Normalization of Telegram signals.
- `eventStore.js`: Logging system.

## 🛠️ Commands

- `node setup.js`: Runs the onboarding wizard.
- `node bot.js`: Runs the brain manually.
- `node check-models.js` (Root): Diagnostics for Gemini API models.

## 📱 Termux & Cloud Features

- **Wake-Lock**: Prevents Termux from sleeping.
- **Auto-Hello**: Sends a sassy Telegram message on every boot/crash recovery.
- **Watchdog**: `start_dizzi.sh` ensures the bot stays alive 24/7.

---
*Developed for peak execution.*
