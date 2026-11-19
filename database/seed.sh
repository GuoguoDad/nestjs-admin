#!/usr/bin/env bash
# ============================================================
# 幂等写入/补齐种子账号（username=liuhui）
# 可在任意时刻重复执行：已存在则跳过，不存在则创建表并插入。
# 通常由 start.sh 在数据库就绪后自动调用，也可手动执行：
#   ./seed.sh   或   npm run db:seed
# ============================================================
set -euo pipefail

cd "$(dirname "$0")"
# shellcheck disable=SC1091
source ./_common.sh
db_init

SEED_FILE="./init/02-seed.sql"
[[ -f "$SEED_FILE" ]] || fail "找不到种子脚本：$SEED_FILE"

db_running || fail "容器 $CONTAINER_NAME 未运行，请先执行 ./start.sh"

# 捕获输出，成功时保持静默（psql 的 NOTICE 不打扰启动日志），失败时原样打印
if output="$(docker exec -i "$CONTAINER_NAME" \
  psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -q -v ON_ERROR_STOP=1 < "$SEED_FILE" 2>&1)"; then
  info "种子账号已就绪（username=liuhui）"
else
  warn "种子账号写入失败，psql 输出如下："
  printf '%s\n' "$output"
  exit 1
fi
