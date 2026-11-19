-- ============================================================
-- 首次启动初始化脚本
-- 执行时机：database/data 为空（全新初始化）时，由 postgres 镜像的
--          docker-entrypoint-initdb.d 机制自动执行一次。
-- 之后修改本文件不会再次生效，除非执行 ./reset.sh 重置数据。
-- 表结构由 TypeORM（synchronize: true）自动创建，这里只做扩展与基础设置。
-- ============================================================

-- 常用扩展：uuid 生成
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
  RAISE NOTICE 'extension uuid-ossp ready';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'skip uuid-ossp: %', SQLERRM;
END $$;

-- 常用扩展：模糊搜索 / 相似度（可选，失败不影响启动）
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_trgm;
  RAISE NOTICE 'extension pg_trgm ready';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'skip pg_trgm: %', SQLERRM;
END $$;

-- 会话默认时区（与 compose 中的 TZ 保持一致）
DO $$
BEGIN
  EXECUTE format('ALTER DATABASE %I SET timezone TO %L', current_database(), 'Asia/Shanghai');
  RAISE NOTICE 'timezone set for database %', current_database();
END $$;

-- 默认 public schema 权限（PostgreSQL 15+ 默认已收紧，这里显式授权）
GRANT ALL ON SCHEMA public TO CURRENT_USER;
