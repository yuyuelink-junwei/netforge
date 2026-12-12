#!/usr/bin/env bash
# 一键部署到 Debian / Ubuntu VPS（root 运行）
#   bash deploy/install.sh            # 只装应用 + systemd
#   bash deploy/install.sh --nginx    # 额外装 Nginx 站点
set -euo pipefail

APP_DIR=/opt/netforge
APP_USER=netforge
WITH_NGINX=0
[[ "${1:-}" == "--nginx" ]] && WITH_NGINX=1

if [[ $EUID -ne 0 ]]; then
  echo "请用 root 运行：sudo bash deploy/install.sh" >&2
  exit 1
fi

echo "==> 1/6 安装基础依赖"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq curl ca-certificates rsync unzip >/dev/null

echo "==> 2/6 检查 Node.js（需要 >= 22.5）"
NEED_NODE=1
if command -v node >/dev/null 2>&1; then
  MAJOR=$(node -v | sed 's/^v//' | cut -d. -f1)
  MINOR=$(node -v | sed 's/^v//' | cut -d. -f2)
  if [[ "$MAJOR" -gt 22 || ( "$MAJOR" -eq 22 && "$MINOR" -ge 5 ) ]]; then
    NEED_NODE=0
    echo "    已装 $(node -v)，跳过"
  fi
fi
if [[ "$NEED_NODE" == "1" ]]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null
  apt-get install -y -qq nodejs >/dev/null
  echo "    已安装 $(node -v)"
fi

echo "==> 3/6 准备运行用户与目录"
if ! id -u "$APP_USER" >/dev/null 2>&1; then
  useradd -r -s /usr/sbin/nologin -d "$APP_DIR" "$APP_USER"
fi
mkdir -p "$APP_DIR"
rsync -a --delete \
  --exclude node_modules --exclude data --exclude .env --exclude .git --exclude backups \
  "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/" "$APP_DIR/"

echo "==> 4/6 生成配置与安装依赖"
cd "$APP_DIR"
if [[ ! -f .env ]]; then
  ADMIN_PASS="$(head -c 64 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 16)"
  SESSION_SECRET="$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  cat > .env <<EOF
PORT=3000
HOST=0.0.0.0
ADMIN_USER=admin
ADMIN_PASS=$ADMIN_PASS
SESSION_SECRET=$SESSION_SECRET
TZ=Asia/Shanghai
EOF
  chmod 600 .env
  NEW_PASS="$ADMIN_PASS"
else
  echo "    .env 已存在，保留原配置"
  NEW_PASS="$(grep -E '^ADMIN_PASS=' .env | cut -d= -f2- || true)"
fi

# 小内存机器给 npm 一点余量
if [[ ! -f /swapfile ]] && [[ "$(free -m | awk '/Mem:/{print $2}')" -lt 900 ]]; then
  echo "    内存较小，创建 1G swap"
  fallocate -l 1G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=1024 status=none
  chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
fi

npm ci --omit=dev --no-audit --no-fund || npm install --omit=dev --no-audit --no-fund
mkdir -p data public/uploads
chown -R "$APP_USER:$APP_USER" "$APP_DIR"

echo "==> 5/6 安装 systemd 服务"
install -m 644 deploy/netforge.service /etc/systemd/system/netforge.service
systemctl daemon-reload
systemctl enable netforge >/dev/null 2>&1 || true
systemctl restart netforge
sleep 2
if ! systemctl is-active --quiet netforge; then
  echo "服务启动失败，最近日志：" >&2
  journalctl -u netforge -n 40 --no-pager >&2
  exit 1
fi
echo "    服务已启动并设为开机自启"

echo "==> 6/6 可选：Nginx"
if [[ "$WITH_NGINX" == "1" ]]; then
  apt-get install -y -qq nginx >/dev/null
  install -m 644 deploy/nginx.conf /etc/nginx/sites-available/netforge
  ln -sf /etc/nginx/sites-available/netforge /etc/nginx/sites-enabled/netforge
  rm -f /etc/nginx/sites-enabled/default
  nginx -t && systemctl reload nginx
  echo "    Nginx 已配置，记得把 /etc/nginx/sites-available/netforge 里的 server_name 改成你的域名"
fi

IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
echo
echo "================ 部署完成 ================"
echo "  前台（本机）  http://127.0.0.1:3000/"
echo "  前台（外网）  http://${IP:-<服务器IP>}:3000/"
echo "  英文          http://${IP:-<服务器IP>}:3000/en"
echo "  后台          http://${IP:-<服务器IP>}:3000/admin"
echo "  管理员账号    admin"
echo "  管理员密码    ${NEW_PASS:-见 /opt/netforge/.env}"
echo
echo "  健康检查      curl -fsS http://127.0.0.1:3000/healthz"
echo "  服务状态      systemctl status netforge --no-pager"
echo "  查看日志      journalctl -u netforge -f"
echo "  备份          cd /opt/netforge && bash scripts/backup.sh"
echo "=========================================="
