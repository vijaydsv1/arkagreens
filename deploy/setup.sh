#!/usr/bin/env bash
# Run once on a fresh Ubuntu droplet as root:  bash setup.sh
set -euo pipefail
apt-get update
apt-get install -y python3-venv python3-pip git ufw debian-keyring debian-archive-keyring apt-transport-https curl
# Caddy (web server + automatic HTTPS)
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
apt-get update && apt-get install -y caddy
curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && apt-get install -y nodejs
# 1 GB servers need swap to build the frontend
[ -f /swapfile ] || { fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile && echo '/swapfile none swap sw 0 0' >> /etc/fstab; }
id arka >/dev/null 2>&1 || useradd -m -s /bin/bash arka
mkdir -p /opt/arkagreens && chown arka:arka /opt/arkagreens
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
echo "Server ready. Next: clone the repo into /opt/arkagreens."
