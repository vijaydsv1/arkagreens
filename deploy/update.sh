#!/usr/bin/env bash
# Run on the server after uploading new code:  bash /opt/arkagreens/deploy/update.sh
set -euo pipefail
cd /opt/arkagreens
git pull --ff-only
npm ci --no-audit --no-fund
npm run build
cd backend
[ -d venv ] || python3 -m venv venv
./venv/bin/pip install -q -r requirements.txt
sudo cp /opt/arkagreens/deploy/arkagreens.service /etc/systemd/system/arkagreens.service
sudo cp /opt/arkagreens/deploy/Caddyfile /etc/caddy/Caddyfile
sudo systemctl daemon-reload
sudo systemctl enable --now arkagreens
sudo systemctl restart arkagreens
sudo systemctl reload caddy || sudo systemctl restart caddy
echo done
