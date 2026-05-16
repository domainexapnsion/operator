#!/bin/bash

# 🌀 Dizzi OS: Universal Boot & Recovery Script
# Optimized for Termux, Google Colab, and Kaggle.

echo "🌀 Dizzi OS is waking up..."

# Ensure we are in the operator directory
cd "$(dirname "$0")"

# 1. Environment Detection
if [ -d "/content" ]; then
    ENV="Google Colab"
elif [ -d "/kaggle" ]; then
    ENV="Kaggle"
elif [ ! -z "$TERMUX_VERSION" ]; then
    ENV="Termux"
else
    ENV="Local/Cloud VM"
fi

echo "📍 Detected Environment: $ENV"

# 2. Setup Check
if [ ! -f ".env" ]; then
    echo "⚠️ Configuration missing (.env not found)."
    echo "🛠️ Starting Onboarding Wizard..."
    node setup.js
    
    # Check if setup was successful
    if [ ! -f ".env" ]; then
        echo "❌ Setup failed or cancelled. Cannot start Dizzi."
        exit 1
    fi
fi

# 3. Prevent Sleep (Termux Specific)
if [ "$ENV" == "Termux" ]; then
    termux-wake-lock
    echo "⚡ Wake-lock acquired."
fi

# 4. Dependency Check
if [ ! -d "node_modules" ]; then
    echo "📦 First time setup: Installing dependencies..."
    npm install
fi

# 5. Infinite Watchdog Loop
while true
do
    echo "🚀 Starting Dizzi Brain (Process Watchdog Active)..."
    
    # Run the bot and pass the environment flag
    (cd ~/dizzi/operator && NODE_ENV_PLATFORM="$ENV" /data/data/com.termux/files/usr/bin/node bot.js)
    
    EXIT_CODE=$?
    echo "⚠️ Dizzi process exited with code $EXIT_CODE."
    
    if [ $EXIT_CODE -eq 0 ]; then
        echo "🛑 Manual stop detected. Exiting loop."
        break
    fi

    echo "🔄 Crash detected. Rebooting in 5 seconds..."
    sleep 5
done
