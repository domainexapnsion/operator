#!/bin/bash

# 🌀 Dizzi OS: Universal Cloud Boot & Tunnel Script
# Use this for Google Colab, Kaggle, or any ephemeral Cloud VM.

echo "🌐 Preparing Dizzi Cloud Environment..."

# 1. Detect Environment
if [ -d "/content" ]; then
    ENV_NAME="Google Colab"
elif [ -d "/kaggle" ]; then
    ENV_NAME="Kaggle"
else
    ENV_NAME="Cloud VM"
fi

echo "📍 Detected: $ENV_NAME"

# 2. Install cloudflared (Tunnel)
if ! command -v cloudflared &> /dev/null; then
    echo "📦 Installing Cloudflare Tunnel..."
    curl -L --output cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
    sudo dpkg -i cloudflared.deb &> /dev/null
    rm cloudflared.deb
fi

# 3. Ensure Node.js is present
if ! command -v node &> /dev/null; then
    echo "📦 Installing Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
    sudo apt-get install -y nodejs &> /dev/null
fi

# 4. Sync to internal storage (avoiding symlink issues on mounted drives)
mkdir -p ~/dizzi_cloud
cp -r ../operator ~/dizzi_cloud/
cp -r ../src ~/dizzi_cloud/
cp -r ../tools ~/dizzi_cloud/

# 5. Start Tunnel in Background
echo "⚡ Starting Tunnel..."
cloudflared tunnel --url http://localhost:3000 > ~/tunnel.log 2>&1 &

# 6. Boot the Brain
echo "🚀 Booting Dizzi Brain..."
cd ~/dizzi_cloud/operator
npm install --no-bin-links

# Give tunnel a moment to generate URL
sleep 5
TUNNEL_URL=$(grep -o 'https://[-a-z0-9.]*trycloudflare.com' ~/tunnel.log | head -n 1)

echo "----------------------------------------------------"
echo "✅ DIZZI IS LIVE IN THE CLOUD"
echo "🌍 Public URL: $TUNNEL_URL"
echo "----------------------------------------------------"

# Register URL with Discovery Hub
node -e "import('./agents/DiscoveryExpert.js').then(m => new m.DiscoveryExpert().register('$TUNNEL_URL'))"

NODE_ENV_PLATFORM="$ENV_NAME" node bot.js
