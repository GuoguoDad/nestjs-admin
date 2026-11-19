#!/usr/bin/env bash
# 查看容器日志（默认最近 100 行后跟随）
# 用法：./logs.sh        跟随日志
#      ./logs.sh 200    先显示最近 200 行再跟随
set -euo pipefail

cd "$(dirname "$0")"
# shellcheck disable=SC1091
source ./_common.sh
db_init

TAIL="${1:-100}"
exec docker logs -f --tail "$TAIL" "$CONTAINER_NAME"
