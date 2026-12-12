#!/usr/bin/env bash
# 备份数据库与上传文件，保留最近 7 份
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-$APP_DIR/backups}"
KEEP="${KEEP:-7}"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"

cd "$APP_DIR"

# 优先用 sqlite3 的 .backup（WAL 模式下更安全），没有就整目录打包
if command -v sqlite3 >/dev/null 2>&1 && [[ -f data/site.db ]]; then
  sqlite3 data/site.db ".backup '$BACKUP_DIR/site-$STAMP.db'"
  tar -czf "$BACKUP_DIR/uploads-$STAMP.tar.gz" -C public uploads 2>/dev/null || true
  echo "已备份到 $BACKUP_DIR（site-$STAMP.db + uploads-$STAMP.tar.gz）"
else
  tar -czf "$BACKUP_DIR/netforge-$STAMP.tar.gz" data public/uploads 2>/dev/null || true
  echo "已备份到 $BACKUP_DIR/netforge-$STAMP.tar.gz"
fi

# 清理老备份
ls -1t "$BACKUP_DIR"/*.db "$BACKUP_DIR"/*.tar.gz 2>/dev/null | tail -n +$((KEEP + 1)) | xargs -r rm -f

echo "当前备份："
ls -lh "$BACKUP_DIR" | tail -n +2 | awk '{print "  " $9 "  " $5}'
