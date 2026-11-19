#!/usr/bin/env bash
# 进入容器内的 psql 交互终端
# 用法：./psql.sh              进入默认库
#      ./psql.sh -c "select 1" 执行单条 SQL
#      ./psql.sh other_db      指定数据库
set -euo pipefail

cd "$(dirname "$0")"
# shellcheck disable=SC1091
source ./_common.sh
db_init

db_running || fail "容器 $CONTAINER_NAME 未运行，请先执行 ./start.sh"

# 交互终端才分配 TTY（-t），否则在脚本/CI 中会报
# "cannot attach stdin to a TTY-enabled container"
if [[ -t 0 ]]; then
  exec docker exec -it "$CONTAINER_NAME" \
    psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" "$@"
else
  exec docker exec -i "$CONTAINER_NAME" \
    psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" "$@"
fi
