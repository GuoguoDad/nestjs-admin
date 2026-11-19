-- ============================================================
-- 种子数据：默认测试账号
-- 执行时机：与 01-init.sql 相同 —— database/data 为空（全新初始化）时执行一次。
-- 因此每次 ./reset.sh（或 npm run db:reset）后重新建库，都会自动插入这条账号。
--
-- 表结构以 src/entity/user.entity.ts 为准（TypeORM synchronize: true 负责维护）。
-- 这里用 CREATE TABLE IF NOT EXISTS 只是为了让种子在"应用尚未启动、表还没建"时
-- 也能落库；若实体后续增删字段，TypeORM 下次启动会自动补齐差异，不会冲突。
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  _id      uuid              NOT NULL DEFAULT uuid_generate_v4(),
  username character varying NOT NULL,
  password character varying NOT NULL,
  email    character varying NOT NULL,
  mobile   character varying NOT NULL,
  qq       character varying NOT NULL,
  company  character varying NOT NULL,
  PRIMARY KEY (_id)
);

-- 幂等插入：已存在同名账号则跳过，重复执行不会报错也不会产生重复数据
INSERT INTO users (username, password, email, mobile, qq, company)
SELECT
  'liuhui',
  '$2b$10$InzTTbwNKuB4vQdpSUoMQ.z5TGJLd/em.FaTTxNnkyVMZkMoQRa82',
  '',
  '',
  '',
  ''
WHERE NOT EXISTS (
  SELECT 1 FROM users WHERE username = 'liuhui'
);

DO $$
DECLARE
  cnt integer;
BEGIN
  SELECT count(*) INTO cnt FROM users WHERE username = 'liuhui';
  RAISE NOTICE 'seed user "liuhui" present, total matched rows: %', cnt;
END $$;
