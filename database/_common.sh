#!/usr/bin/env bash
# 公共函数库，供 database 目录下的各个脚本 source 使用
# 注意：本文件以 _ 开头，不直接执行

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[0;33m'
CYAN='\033[0;36m'
NC='\033[0m'

info() { printf "${GREEN}[db]${NC} %s\n" "$1"; }
warn() { printf "${YELLOW}[db]${NC} %s\n" "$1"; }
fail() { printf "${RED}[db]${NC} %s\n" "$1" >&2; exit 1; }

# 加载 database/.env（调用前请先 cd 到 database 目录）
db_init() {
  if [[ -f ./.env ]]; then
    set -a
    # shellcheck disable=SC1091
    source ./.env
    set +a
  fi
  POSTGRES_USER="${POSTGRES_USER:-postgres}"
  POSTGRES_DB="${POSTGRES_DB:-postgres}"
  PG_HOST_PORT="${PG_HOST_PORT:-5432}"
  CONTAINER_NAME="${CONTAINER_NAME:-nestjs-admin-postgres}"

  command -v docker >/dev/null 2>&1 || fail "未找到 docker 命令，请先安装 Docker Desktop / OrbStack。"
  docker info >/dev/null 2>&1 || fail "Docker 未运行，请先启动 Docker Desktop（或 OrbStack）。"

  if docker compose version >/dev/null 2>&1; then
    COMPOSE=(docker compose)
  elif command -v docker-compose >/dev/null 2>&1; then
    COMPOSE=(docker-compose)
  else
    fail "未找到 docker compose，请升级 Docker Desktop。"
  fi
}

db_running() {
  docker ps --format '{{.Names}}' 2>/dev/null | grep -qx "$CONTAINER_NAME"
}
