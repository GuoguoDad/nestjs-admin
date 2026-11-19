# 本地 PostgreSQL（Docker）

NestJS 项目（TypeORM + pg）的本地开发数据库。所有内容都集中在 `database/` 目录内，数据落在 `database/data`。

## 前置条件

- Docker Desktop 或 OrbStack 已安装并运行
- 本机不需要安装 PostgreSQL，容器内有完整服务端

## 一键启动

在项目根目录（推荐）：

```bash
npm run start:all     # 先起数据库，再跑 npm run start
```

或者只进 database 目录操作：

```bash
cd database
./start.sh
```

## 根目录 npm scripts

`package.json` 里已挂好，不用记路径：

| 命令 | 作用 |
| --- | --- |
| `npm run start:all` | 先启动数据库（等待就绪），成功后执行 `npm run start` |
| `npm run db:up` | 只启动数据库 |
| `npm run db:down` | 停止数据库，数据保留 |
| `npm run db:logs` | 查看容器日志 |
| `npm run db:psql` | 进入 psql |
| `npm run db:seed` | 幂等补齐种子账号（不重建库） |
| `npm run db:reset` | ⚠️ 清空数据重建（需输入 yes） |

首次启动会自动：拉取 `postgres:17-alpine` → 初始化数据目录 → 执行 `init/*.sql`（扩展、时区、种子账号）→ 等健康检查通过 → 调用 `seed.sh` 幂等补齐种子 → 打印连接信息。

启动后可直接在项目里跑 `pnpm start:dev`，表结构由 TypeORM 的 `synchronize: true` 自动创建。

## 脚本一览

| 命令 | 作用 |
| --- | --- |
| `./start.sh` | 一键启动（已在运行则只做状态检查） |
| `./start.sh --logs` | 启动并跟随容器日志 |
| `./stop.sh` | 停止容器，数据保留 |
| `./logs.sh [行数]` | 查看/跟随日志，默认最近 100 行 |
| `./psql.sh` | 进入 psql 交互终端 |
| `./psql.sh -c "select 1"` | 执行单条 SQL |
| `./seed.sh` | 幂等补齐种子账号 |
| `./reset.sh` | ⚠️ 清空全部数据并重建（需输入 yes 确认） |

等价的原始命令（在 `database/` 下执行）：

```bash
docker compose up -d
docker compose ps
docker compose logs -f postgres
docker compose down
```

## 连接信息

| 项 | 值 |
| --- | --- |
| Host | `127.0.0.1` |
| Port | `5432` |
| Database | `postgres` |
| User | `postgres` |
| Password | `nestjs-admin` |

连接串：`postgresql://postgres:nestjs-admin@127.0.0.1:5432/postgres`

这些值都在 `database/.env` 里，账号密码刻意与项目 `config/dev.env` 保持一致，切换本地库时只需改 Host 和 Port 两行。

## 让 NestJS 连本地库

把 `database/dev.env.local.example` 里的 5 行覆盖到 `config/dev.env` 的同名配置：

```ini
DB_HOST=127.0.0.1
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=nestjs-admin
DB_NAME=postgres
```

在云端 Supabase 与本地库之间来回切换时，只改这几行即可，不用改代码。

## 种子账号

`init/02-seed.sql` 定义了一个测试账号，并通过两条路径保证它一定存在：

| username | password | 其他字段 |
| --- | --- | --- |
| `liuhui` | bcrypt hash（`$2b$10$InzTTbwNKuB4vQdpSUoMQ.z5TGJLd/em.FaTTxNnkyVMZkMoQRa82`） | email / mobile / qq / company 为空串 |

1. **首次初始化**：`data/` 为空时，postgres 镜像自动执行 `init/*.sql`
2. **每次启动**：`start.sh` 在健康检查通过后调用 `seed.sh` 幂等补齐

所以 `npm run start:all`、`npm run db:up`、`./start.sh` 都会确保这条数据存在：表不存在会先建表，行不存在会插入，已存在则跳过（不会产生重复行）。

- 表结构以 `src/entity/user.entity.ts` 为准，seed 里的 `CREATE TABLE IF NOT EXISTS` 只作兜底；TypeORM 的 `synchronize: true` 启动时会补齐差异，不会重建表或清数据
- 换账号/改密码直接编辑 `init/02-seed.sql`，之后执行 `npm run db:seed` 即可生效，无需 reset
- 手动补齐：`npm run db:seed`（或 `./seed.sh`）

## 目录结构

```
database/
├── docker-compose.yml       # PostgreSQL 服务定义
├── .env                     # 镜像/账号/端口/时区（compose 读取）
├── init/01-init.sql         # 首次初始化：扩展 + 时区
├── init/02-seed.sql         # 种子账号（建表 + 幂等插入）
├── data/                    # 数据库物理文件（git 忽略，删掉即重置）
├── dev.env.local.example    # 覆盖到 config/dev.env 的本地连接配置
├── _common.sh               # 脚本公共函数
├── start.sh  stop.sh  logs.sh  psql.sh  seed.sh  reset.sh
└── README.md
```

## 常见问题

**端口 5432 被占用**：改 `database/.env` 里的 `PG_HOST_PORT=5433`，然后同步改 `config/dev.env` 的 `DB_PORT`。

**改了 `init/01-init.sql` 但没生效**：初始化脚本只在 `data/` 为空时执行一次，需 `./reset.sh` 后重启。种子账号是例外——`npm run db:seed` 可随时单独补齐，不用重建库。

**容器起不来 / 数据目录版本不兼容**：`docker compose logs postgres` 看报错；如果是旧版本数据目录，`./reset.sh` 重建（会丢数据）。

**想先确认 Docker 是否可用**：`docker info` 能返回信息即正常；报错通常是 Docker Desktop 没启动。

**M 系列 Mac**：`postgres:17-alpine` 有原生 arm64 镜像，无需 `platform` 指定，性能正常。
