#!/usr/bin/env bash
# Sets up Handover on a fresh Ubuntu server (22.04 or 24.04, x86_64 or ARM64), for example
# AWS EC2 t3.small or Oracle Cloud's Ampere VM. Servers with under 3.5 GB of memory get a 4 GB swap file.
#
# Clone the repo to /opt/handover (not your home folder: the app runs as its own user), then:
#   sudo git clone https://github.com/LORDS-001/handover /opt/handover
#   cd /opt/handover && sudo bash deploy/setup-server.sh
#
# Safe to run again: it keeps existing keys, passwords, settings and data, and just
# rebuilds and restarts. Options (environment variables):
#   DOMAIN=shop.example.com   your domain (default: <server-ip>.sslip.io, a free name that points at the server)
#   FNN_VERSION=v0.11.0-rc2   Fiber node release (rc2 can refund a payment that is already locked; v0.10.1 can't)
#   APP_PORT=3000
set -euo pipefail

FNN_VERSION="${FNN_VERSION:-v0.11.0-rc2}"
APP_PORT="${APP_PORT:-3000}"
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_USER="handover"
# The Fiber nodes run as their own user, so a bug in the web app can't read their wallet keys.
FIBER_USER="fiber"
ETC=/etc/handover
FIBER_HOME=/var/lib/fiber
DATA_DIR=/var/lib/handover

say() { printf '\n\033[1m== %s\033[0m\n' "$*"; }
die() { printf '\n\033[31mError: %s\033[0m\n' "$*" >&2; exit 1; }
[ "$(id -u)" = 0 ] || die "run with sudo"
[ -f "$REPO_DIR/package.json" ] || die "run this from inside the handover repo"
case "$REPO_DIR" in /home/*|/root/*) die "move the repo out of your home folder first, e.g. sudo mv $REPO_DIR /opt/handover" ;; esac

case "$(uname -m)" in
  x86_64) ARCH=x86_64 ;;
  aarch64|arm64) ARCH=aarch64 ;;
  *) die "unsupported CPU $(uname -m)" ;;
esac

say "Memory"
# Building Next.js next to two Fiber nodes needs more than 2 GB. Small servers get swap.
mem_kb="$(awk '/^MemTotal:/{print $2}' /proc/meminfo)"
swap_kb="$(awk '/^SwapTotal:/{print $2}' /proc/meminfo)"
if [ "$mem_kb" -lt 3500000 ] && [ "$swap_kb" -lt 1000000 ]; then
  if [ ! -f /swapfile ]; then
    fallocate -l 4G /swapfile 2>/dev/null || dd if=/dev/zero of=/swapfile bs=1M count=4096 status=none
    chmod 600 /swapfile
    mkswap /swapfile >/dev/null
  fi
  swapon /swapfile 2>/dev/null || true
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  echo "added a 4 GB swap file ($((mem_kb / 1024)) MB of memory)"
else
  echo "$((mem_kb / 1024)) MB of memory, $((swap_kb / 1024)) MB swap: fine"
fi

say "Packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq curl git ca-certificates python3 build-essential debian-keyring debian-archive-keyring apt-transport-https gnupg iptables-persistent >/dev/null
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null
  apt-get install -y -qq nodejs >/dev/null
fi
if ! command -v caddy >/dev/null; then
  curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -qq && apt-get install -y -qq caddy >/dev/null
fi
echo "node $(node -v), caddy $(caddy version | cut -d' ' -f1)"

say "Firewall (web 80/443, Fiber 8228)"
# Oracle's Ubuntu images block everything but SSH in iptables. Open what we need, keep the rest.
for port in 80 443 8228; do
  if ! iptables -C INPUT -p tcp --dport "$port" -j ACCEPT 2>/dev/null; then
    reject_at="$(iptables -L INPUT --line-numbers -n | awk '$2=="REJECT"{print $1; exit}')"
    if [ -n "$reject_at" ]; then iptables -I INPUT "$reject_at" -p tcp --dport "$port" -j ACCEPT
    else iptables -A INPUT -p tcp --dport "$port" -j ACCEPT; fi
  fi
done
netfilter-persistent save >/dev/null 2>&1 || true
echo "Also open TCP 80, 443 and 8228 in your cloud console."
echo "  AWS: EC2 > Security Groups > inbound rules.  Oracle: VCN > Security List > Ingress rules."

say "User and folders"
id "$APP_USER" >/dev/null 2>&1 || useradd --system --create-home --shell /usr/sbin/nologin "$APP_USER"
id "$FIBER_USER" >/dev/null 2>&1 || useradd --system --no-create-home --home-dir "$FIBER_HOME" --shell /usr/sbin/nologin "$FIBER_USER"
mkdir -p "$ETC" "$DATA_DIR/uploads" "$FIBER_HOME"
chown -R "$APP_USER:$APP_USER" "$DATA_DIR"
# The node program is root's; each node's folder (keys, channel data) belongs to the fiber user alone.
chown root:root "$FIBER_HOME"
chmod 755 "$FIBER_HOME"
# The app user reads handover.env at build time (group-readable); fiber.env stays root-only.
chown root:"$APP_USER" "$ETC"
chmod 750 "$ETC"
git config --global --add safe.directory "$REPO_DIR"

say "Fiber node $FNN_VERSION ($ARCH)"
if [ ! -x "$FIBER_HOME/bin/fnn" ] || [ "$(cat "$FIBER_HOME/bin/VERSION" 2>/dev/null)" != "$FNN_VERSION" ]; then
  ASSET_URL="$(curl -fsSL "https://api.github.com/repos/nervosnetwork/fiber/releases/tags/$FNN_VERSION" | python3 -c "
import json, sys
assets = json.load(sys.stdin).get('assets', [])
want = [a for a in assets if '$ARCH-linux' in a['name'] and a['name'].endswith('.tar.gz')]
want.sort(key=lambda a: 'portable' not in a['name'])
print(want[0]['browser_download_url'] if want else '')")"
  [ -n "$ASSET_URL" ] || die "no Linux $ARCH download for Fiber $FNN_VERSION. Try FNN_VERSION=v0.10.1"
  tmp="$(mktemp -d)"
  curl -fsSL "$ASSET_URL" -o "$tmp/fnn.tar.gz"
  tar -xzf "$tmp/fnn.tar.gz" -C "$tmp"
  mkdir -p "$FIBER_HOME/bin"
  install -m 755 "$(find "$tmp" -type f -name fnn | head -1)" "$FIBER_HOME/bin/fnn"
  cli="$(find "$tmp" -type f -name fnn-cli | head -1)"; [ -n "$cli" ] && install -m 755 "$cli" "$FIBER_HOME/bin/fnn-cli"
  echo "$FNN_VERSION" > "$FIBER_HOME/bin/VERSION"
  rm -rf "$tmp"
fi
"$FIBER_HOME/bin/fnn" --version || true

CONFIG_URL="https://raw.githubusercontent.com/nervosnetwork/fiber/$FNN_VERSION/config/testnet/config.yml"
curl -fsSL "$CONFIG_URL" -o "$FIBER_HOME/config.testnet.yml" || die "couldn't fetch the testnet config from $CONFIG_URL"

if [ ! -f "$ETC/fiber.env" ]; then
  echo "FIBER_SECRET_KEY_PASSWORD=$(openssl rand -hex 24)" > "$ETC/fiber.env"
  chmod 600 "$ETC/fiber.env"
fi

# platform: receives the locked payments (RPC 8227, P2P 8228, public)
# buyer:    the hosted demo wallet that pays (RPC 8237, P2P 8238, local only)
setup_node() {
  local name=$1 rpc_port=$2 p2p_port=$3 p2p_host=$4 dir="$FIBER_HOME/$1"
  mkdir -p "$dir/ckb"
  sed -e "s#/ip4/0.0.0.0/tcp/8228#/ip4/$p2p_host/tcp/$p2p_port#" \
      -e "s#127.0.0.1:8227#127.0.0.1:$rpc_port#" \
      "$FIBER_HOME/config.testnet.yml" > "$dir/config.yml"
  grep -q "127.0.0.1:$rpc_port" "$dir/config.yml" || die "couldn't set the RPC port in $dir/config.yml"
  if [ ! -f "$dir/ckb/key" ]; then
    # A fresh 32-byte private key, 64 hex characters without 0x, as fnn expects. fnn encrypts it on first start.
    openssl rand -hex 32 > "$dir/ckb/key"
    chmod 600 "$dir/ckb/key"
    echo "  new wallet key created for the $name node"
  fi
  chown -R "$FIBER_USER:$FIBER_USER" "$dir"
  chmod 700 "$dir"
  cat > "/etc/systemd/system/fiber-$name.service" <<UNIT
[Unit]
Description=Fiber node ($name) for Handover
After=network-online.target
Wants=network-online.target

[Service]
User=$FIBER_USER
WorkingDirectory=$dir
EnvironmentFile=$ETC/fiber.env
Environment=RUST_LOG=info
ExecStart=$FIBER_HOME/bin/fnn -c $dir/config.yml -d $dir
Restart=always
RestartSec=5
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=full
ProtectHome=yes
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
RestrictSUIDSGID=yes
LockPersonality=yes

[Install]
WantedBy=multi-user.target
UNIT
}
setup_node platform 8227 8228 0.0.0.0
setup_node buyer 8237 8238 127.0.0.1
systemctl daemon-reload
systemctl enable --now fiber-platform fiber-buyer >/dev/null
systemctl restart fiber-platform fiber-buyer

say "App settings"
PUBLIC_IP="$(curl -fsS4 https://api.ipify.org || curl -fsS4 https://ifconfig.me || hostname -I | awk '{print $1}')"
DOMAIN="${DOMAIN:-${PUBLIC_IP//./-}.sslip.io}"
if [ ! -f "$ETC/handover.env" ]; then
  cat > "$ETC/handover.env" <<ENV
# Handover settings. Edit, then: sudo bash deploy/setup-server.sh  (rebuilds and restarts)
NODE_ENV=production
APP_URL=https://$DOMAIN
DATABASE_PATH=$DATA_DIR/handover.db
UPLOADS_DIR=$DATA_DIR/uploads
PORT=$APP_PORT

# Payments. Start simulated; switch to fiber after "node deploy/fiber.mjs test-hold" passes.
ESCROW_MODE=simulated
NEXT_PUBLIC_PAYMENT_ASSET=CKB
FIBER_SELLER_RPC_URL=http://127.0.0.1:8227
FIBER_BUYER_RPC_URL=http://127.0.0.1:8237
FIBER_CURRENCY=Fibt
# Demo rate: naira per CKB (not the market price; keeps test orders small).
NAIRA_PER_RUSD=1600
ORDER_HOLD_HOURS=72
INVOICE_FINAL_EXPIRY_HOURS=96

# Sign-in emails (see .env.example for Gmail / Resend / Brevo)
SMTP_HOST=
SMTP_PORT=465
SMTP_USER=
SMTP_PASS=
EMAIL_FROM=

# 1 shows "Try the demo shop" (no email needed; cash-out is off there). Needs: npm run seed:demo -- --catalog-only
DEMO_SIGNIN=0
ENV
  chmod 640 "$ETC/handover.env"
  chgrp "$APP_USER" "$ETC/handover.env"
  echo "  wrote $ETC/handover.env (add your SMTP details there)"
fi
# Older installs used a 12-hour hold. Move the untouched old defaults to 3 days; custom values are left alone.
if grep -qx 'ORDER_HOLD_HOURS=12' "$ETC/handover.env" && grep -qx 'INVOICE_FINAL_EXPIRY_HOURS=20' "$ETC/handover.env"; then
  sed -i 's/^ORDER_HOLD_HOURS=12$/ORDER_HOLD_HOURS=72/; s/^INVOICE_FINAL_EXPIRY_HOURS=20$/INVOICE_FINAL_EXPIRY_HOURS=96/' "$ETC/handover.env"
  echo "  hold is now 3 days (ORDER_HOLD_HOURS=72, INVOICE_FINAL_EXPIRY_HOURS=96)"
fi
DOMAIN="$(sed -n 's#^APP_URL=https\?://##p' "$ETC/handover.env" | head -1)"

say "Build"
cd "$REPO_DIR"
chown -R "$APP_USER:$APP_USER" "$REPO_DIR"
# The type check needs more than Node's default heap on a 1 GB server; swap covers the rest.
sudo -u "$APP_USER" -H bash -c "set -a; . '$ETC/handover.env' || exit 1; set +a; npm ci --include=dev --no-audit --no-fund && NODE_OPTIONS=\"\${NODE_OPTIONS:---max-old-space-size=2048}\" node node_modules/next/dist/bin/next build" \
  || die "build failed (see above)"

cat > /etc/systemd/system/handover.service <<UNIT
[Unit]
Description=Handover web app
After=network-online.target fiber-platform.service fiber-buyer.service
Wants=network-online.target

[Service]
User=$APP_USER
WorkingDirectory=$REPO_DIR
EnvironmentFile=$ETC/handover.env
ExecStart=$(command -v node) $REPO_DIR/node_modules/next/dist/bin/next start -p $APP_PORT -H 127.0.0.1
Restart=always
RestartSec=5
Environment=NEXT_TELEMETRY_DISABLED=1
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=full
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
RestrictSUIDSGID=yes
LockPersonality=yes

[Install]
WantedBy=multi-user.target
UNIT

cat > /etc/caddy/Caddyfile <<CADDY
$DOMAIN {
  encode zstd gzip
  request_body {
    max_size 10MB
  }
  reverse_proxy 127.0.0.1:$APP_PORT
}
CADDY
systemctl daemon-reload
systemctl enable --now handover >/dev/null
systemctl restart handover
systemctl reload caddy || systemctl restart caddy

say "Waiting for the app"
for i in $(seq 1 30); do
  curl -fsS -o /dev/null "http://127.0.0.1:$APP_PORT/login" && break
  sleep 2
done
curl -fsS -o /dev/null "http://127.0.0.1:$APP_PORT/login" && echo "App is up." || echo "App didn't answer yet: sudo journalctl -u handover -n 50"

say "Fiber wallets"
sleep 5
sudo -u "$APP_USER" node "$REPO_DIR/deploy/fiber.mjs" status || echo "Fiber nodes still starting. Run: node deploy/fiber.mjs status"

cat <<DONE

Done. Your site: https://$DOMAIN   (the HTTPS certificate can take a minute on first visit)

Next:
  1. Put your SMTP details in $ETC/handover.env, then run this script again.
  2. Paste the two "Fund this address" lines into https://faucet.nervos.org
  3. cd $REPO_DIR && node deploy/fiber.mjs open-channel 1000
  4. node deploy/fiber.mjs test-hold
  5. If both checks pass, set ESCROW_MODE=fiber in $ETC/handover.env and run this script again.

Back up $FIBER_HOME/*/ckb, $ETC and $DATA_DIR. Losing the Fiber keys loses the funds in them.
DONE
