#!/usr/bin/env bash
# 停止本地 PostgreSQL 容器（保留数据）
# 用法：./stop.sh
set -euo pipefail

cd "$(dirname "$0")"
# shellcheck disable=SC1091
source ./_common.sh
db_init

if ! db_running; then
  warn "容器 $CONTAINER_NAME 未运行。"
  exit 0
fi

info "停止容器（数据保留在 database/data）..."
"${COMPOSE[@]}" stop
info "已停止。下次 ./start.sh 即可恢复。"
