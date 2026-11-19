#!/usr/bin/env bash
# ============================================================
# 一键启动本地 PostgreSQL（Docker）
# 用法：./start.sh          启动（已在运行则直接查看状态）
#      ./start.sh --logs   启动后跟随查看容器日志
# ============================================================
set -euo pipefail

cd "$(dirname "$0")"

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[0;33m'
CYAN='\033[0;36m'
NC='\033[0m'
info() { printf "${GREEN}[db]${NC} %s\n" "$1"; }
warn() { printf "${YELLOW}[db]${NC} %s\n" "$1"; }
fail() { printf "${RED}[db]${NC} %s\n" "$1" >&2; exit 1; }

# ---------- 读取 database/.env ----------
if [[ -f ./.env ]]; then
  set -a
  # shellcheck disable=SC1091
  source ./.env
  set +a
else
  warn ".env 不存在，使用 docker-compose.yml 里的默认值"
fi

POSTGRES_USER="${POSTGRES_USER:-postgres}"
POSTGRES_DB="${POSTGRES_DB:-postgres}"
PG_HOST_PORT="${PG_HOST_PORT:-5432}"
CONTAINER_NAME="${CONTAINER_NAME:-nestjs-admin-postgres}"

# ---------- 检查 Docker ----------
command -v docker >/dev/null 2>&1 || fail "未找到 docker 命令。请先安装 Docker Desktop / OrbStack：https://www.docker.com/products/docker-desktop/"

if ! docker info >/dev/null 2>&1; then
  if [[ -d /Applications/Docker.app ]]; then
    warn "Docker 未运行，正在启动 Docker Desktop..."
    open -a Docker
    for _ in $(seq 1 60); do
      docker info >/dev/null 2>&1 && break
      printf "."
      sleep 2
    done
    printf "\n"
    docker info >/dev/null 2>&1 || fail "Docker Desktop 启动超时（120s）。请手动打开 Docker 应用，等图标变为运行状态后重试。"
    info "Docker 已就绪"
  else
    fail "Docker 未运行，且未找到 /Applications/Docker.app。请先启动 Docker 后重试。"
  fi
fi

if docker compose version >/dev/null 2>&1; then
  COMPOSE=(docker compose)
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE=(docker-compose)
else
  fail "未找到 docker compose（v2 插件或独立命令），请升级 Docker Desktop。"
fi

# ---------- 已运行则直接报告 ----------
if docker ps --format '{{.Names}}' 2>/dev/null | grep -qx "$CONTAINER_NAME"; then
  info "容器 $CONTAINER_NAME 已在运行，无需重复启动。"
else
  # 端口占用检查（排除本容器）
  if command -v lsof >/dev/null 2>&1 && lsof -nP -iTCP:"$PG_HOST_PORT" -sTCP:LISTEN >/dev/null 2>&1; then
    printf "${RED}[db]${NC} 端口 %s 已被占用：\n" "$PG_HOST_PORT" >&2
    lsof -nP -iTCP:"$PG_HOST_PORT" -sTCP:LISTEN >&2 || true
    fail "请修改 database/.env 里的 PG_HOST_PORT（例如 5433）后重试。"
  fi

  info "启动 PostgreSQL 容器..."
  "${COMPOSE[@]}" up -d
fi

# ---------- 等待健康检查通过 ----------
info "等待数据库就绪..."
for i in $(seq 1 60); do
  status="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$CONTAINER_NAME" 2>/dev/null || echo unknown)"
  case "$status" in
    healthy)
      break
      ;;
    unhealthy|exited|dead)
      printf "\n"
      docker logs --tail 40 "$CONTAINER_NAME" >&2 || true
      fail "容器状态异常（$status），上面是最近的日志。"
      ;;
    *)
      printf "."
      sleep 1
      ;;
  esac
  if [[ "$i" -eq 60 ]]; then
    printf "\n"
    docker logs --tail 40 "$CONTAINER_NAME" >&2 || true
    fail "等待超时（60s），数据库仍未就绪。"
  fi
done
printf "\n"

# ---------- 确保种子账号（每次启动都幂等补齐，表不存在则先建表） ----------
bash ./seed.sh || warn "种子账号未写入，可稍后手动执行：./seed.sh"

# ---------- 输出连接信息 ----------
info "数据库已就绪 ✅"
printf '\n'
printf '  %bHost%b     : 127.0.0.1\n' "$CYAN" "$NC"
printf '  %bPort%b     : %s\n' "$CYAN" "$NC" "$PG_HOST_PORT"
printf '  %bDatabase%b : %s\n' "$CYAN" "$NC" "$POSTGRES_DB"
printf '  %bUser%b     : %s\n' "$CYAN" "$NC" "$POSTGRES_USER"
printf '  %bPassword%b : (见 database/.env)\n' "$CYAN" "$NC"
printf '\n'
printf '  %b连接串%b   : postgresql://%s:***@127.0.0.1:%s/%s\n' "$CYAN" "$NC" "$POSTGRES_USER" "$PG_HOST_PORT" "$POSTGRES_DB"
printf '  %b进入 psql%b: ./psql.sh\n' "$CYAN" "$NC"
printf '  %b查看日志%b : ./logs.sh\n' "$CYAN" "$NC"
printf '  %b停止%b     : ./stop.sh\n' "$CYAN" "$NC"
printf '\n'

if [[ "${1:-}" == "--logs" ]]; then
  info "follow 容器日志（Ctrl+C 退出，不影响数据库运行）"
  exec "${COMPOSE[@]}" logs -f postgres
fi
