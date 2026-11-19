#!/usr/bin/env bash
# ============================================================
# 重置数据库：停止容器并清空 database/data（所有数据将丢失）
# 用法：./reset.sh         交互确认
#      ./reset.sh --yes   跳过确认（脚本/CI 用）
# 说明：只删除 database/data 这个 PostgreSQL 数据目录，
#      不会动项目其他任何文件。执行后下次 ./start.sh 会重新初始化。
# ============================================================
set -euo pipefail

cd "$(dirname "$0")"
# shellcheck disable=SC1091
source ./_common.sh
db_init

DATA_DIR="$(pwd)/data"

if [[ ! -d "$DATA_DIR" ]]; then
  warn "数据目录不存在：$DATA_DIR（已经是空库状态）"
fi

printf "${RED}⚠️  即将删除本地数据库的全部数据：${NC}%s\n" "$DATA_DIR"
printf "${YELLOW}   此操作不可恢复。${NC}\n"

if [[ "${1:-}" != "--yes" ]]; then
  printf "确认请输入 yes："
  read -r answer
  [[ "$answer" == "yes" ]] || { warn "已取消。"; exit 0; }
fi

info "停止并移除容器..."
"${COMPOSE[@]}" down --remove-orphans

if [[ -d "$DATA_DIR" ]]; then
  info "删除数据目录..."
  if ! rm -rf "$DATA_DIR" 2>/dev/null; then
    warn "无法自动删除数据目录（可能被系统/安全工具拦截，或文件被占用）。"
    warn "请手动执行：rm -rf \"$DATA_DIR\""
    warn "容器已移除，数据未被改动。删除该目录后重新运行 ./start.sh 即可重建。"
    exit 1
  fi
fi

# 重建：重新启动容器会触发 init/*.sql，自动建表 + 写入种子账号
info "重新初始化数据库..."
bash ./start.sh

info "重置完成，数据库是全新状态。"
printf "${CYAN}种子账号${NC} : username=liuhui（password 为 bcrypt hash，见 init/02-seed.sql）\n"
