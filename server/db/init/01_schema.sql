-- 山河九渡后端初始化：核心 7 张表
-- 设计口径：账号、登录会话、角色投影、存档快照、战斗记录、排行榜、事件/风控。
-- 背包、装备、任务、签到、成就等玩法数据全部放在 player_snapshots.payload JSON 中，不做逐字段表。
-- 本文件只在 MySQL 数据卷首次初始化时执行。

SET NAMES utf8mb4;
SET time_zone = '+08:00';

CREATE TABLE accounts (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username      VARCHAR(64)     NOT NULL COMMENT '登录名，大小写不敏感',
  password_hash VARCHAR(255)    NOT NULL COMMENT 'pbkdf2_sha256$迭代次数$salt(base64)$hash(base64)',
  status        TINYINT UNSIGNED NOT NULL DEFAULT 1 COMMENT '1 正常，2 锁定，3 注销',
  last_login_at DATETIME(3)     NULL,
  created_at    DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at    DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uk_accounts_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='账号';

CREATE TABLE refresh_tokens (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  account_id     BIGINT UNSIGNED NOT NULL,
  family_id      CHAR(36)        NOT NULL COMMENT '刷新令牌轮转家族，用于检测重放',
  token_hash     CHAR(64)        NOT NULL COMMENT '不透明刷新令牌的 SHA-256 十六进制',
  expires_at     DATETIME(3)     NOT NULL,
  revoked_at     DATETIME(3)     NULL,
  replaced_by_id BIGINT UNSIGNED NULL,
  user_agent     VARCHAR(255)    NULL,
  ip             VARCHAR(45)     NULL,
  created_at     DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uk_refresh_token_hash (token_hash),
  KEY idx_refresh_account (account_id, revoked_at, expires_at),
  KEY idx_refresh_family (family_id),
  KEY idx_refresh_expires (expires_at),
  CONSTRAINT fk_refresh_account FOREIGN KEY (account_id) REFERENCES accounts (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='刷新令牌';

CREATE TABLE players (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  account_id     BIGINT UNSIGNED NOT NULL,
  name           VARCHAR(32)     NOT NULL,
  sect           ENUM('jian','yin','fa','shou') NOT NULL,
  level          SMALLINT UNSIGNED NOT NULL DEFAULT 1 COMMENT '投影字段，来自最新存档，供查询与排行展示',
  arena_points   INT             NOT NULL DEFAULT 1000 COMMENT '投影字段，来自最新存档',
  guild_contrib  INT UNSIGNED    NOT NULL DEFAULT 0 COMMENT '投影字段，来自最新存档',
  revision       BIGINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '当前已落库的最新存档修订号，乐观锁版本',
  schema_version INT UNSIGNED    NOT NULL DEFAULT 2 COMMENT '当前存档结构版本，与前端 jz_world_v2 对齐',
  last_scene_id  VARCHAR(32)     NOT NULL DEFAULT 'town',
  status         TINYINT UNSIGNED NOT NULL DEFAULT 1 COMMENT '1 正常，2 封禁，3 注销',
  last_saved_at  DATETIME(3)     NULL,
  created_at     DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at     DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uk_players_account (account_id),
  KEY idx_players_name (name),
  KEY idx_players_arena (arena_points DESC),
  KEY idx_players_guild (guild_contrib DESC),
  CONSTRAINT fk_players_account FOREIGN KEY (account_id) REFERENCES accounts (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='角色与查询投影';

CREATE TABLE player_snapshots (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  player_id      BIGINT UNSIGNED NOT NULL,
  revision       BIGINT UNSIGNED NOT NULL COMMENT '从 1 开始递增，唯一确定一版存档',
  schema_version INT UNSIGNED    NOT NULL,
  reason         VARCHAR(32)     NOT NULL DEFAULT 'autosave' COMMENT 'autosave/battle/sign/shop/quest/achievement/manual/pre_restore',
  payload        JSON            NOT NULL COMMENT '完整游戏存档，字段与前端 normalizeSave 对齐',
  payload_bytes  INT UNSIGNED    NOT NULL,
  created_at     DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uk_snapshot_player_revision (player_id, revision),
  KEY idx_snapshot_player_time (player_id, created_at),
  CONSTRAINT fk_snapshot_player FOREIGN KEY (player_id) REFERENCES players (id) ON DELETE CASCADE,
  CONSTRAINT chk_snapshot_bytes CHECK (payload_bytes <= 1048576)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='角色存档快照，玩法数据唯一事实源';

CREATE TABLE battle_records (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  player_id         BIGINT UNSIGNED NOT NULL,
  battle_type       ENUM('campaign','side','sect','ghost','seal','dungeon','arena','echo') NOT NULL,
  ref_id            VARCHAR(64)     NOT NULL DEFAULT '' COMMENT '章节、支线、秘境、擂台对手等业务标识',
  result            ENUM('win','lose','abort') NOT NULL,
  idempotency_key   VARCHAR(64)     NOT NULL COMMENT '客户端幂等键，服务端最终去重依据',
  snapshot_revision BIGINT UNSIGNED NOT NULL COMMENT '本次战斗结算后写入的存档修订号',
  seed              BIGINT UNSIGNED NULL,
  turns_digest      CHAR(71)        NULL COMMENT 'sha256:十六进制，客户端回合摘要',
  duration_ms       INT UNSIGNED    NULL,
  rewards           JSON            NULL COMMENT '服务端裁剪后的奖励',
  risk_score        TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '风控评分，0 到 100',
  client_ts         BIGINT          NULL COMMENT '客户端毫秒时间戳，仅作参考',
  created_at        DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uk_battle_idempotency (player_id, idempotency_key),
  KEY idx_battle_player_time (player_id, created_at),
  KEY idx_battle_type_ref (battle_type, ref_id, created_at),
  KEY idx_battle_created (created_at),
  CONSTRAINT fk_battle_player FOREIGN KEY (player_id) REFERENCES players (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='战斗记录与结算审计';

CREATE TABLE rank_entries (
  season_key VARCHAR(32)     NOT NULL,
  player_id  BIGINT UNSIGNED NOT NULL,
  score      INT             NOT NULL DEFAULT 0,
  wins       INT UNSIGNED    NOT NULL DEFAULT 0,
  losses     INT UNSIGNED    NOT NULL DEFAULT 0,
  rank_no    INT UNSIGNED    NULL COMMENT '赛季结算时固化的名次',
  updated_at DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (season_key, player_id),
  KEY idx_rank_score (season_key, score DESC, updated_at ASC),
  KEY idx_rank_player (player_id),
  CONSTRAINT fk_rank_player FOREIGN KEY (player_id) REFERENCES players (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='排行榜持久化快照，实时榜在 Redis zset';

CREATE TABLE event_logs (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  account_id     BIGINT UNSIGNED NULL,
  player_id      BIGINT UNSIGNED NULL,
  event_name     VARCHAR(64)     NOT NULL,
  batch_id       CHAR(36)        NULL COMMENT '事件批次，客户端重试去重',
  client_event_id VARCHAR(64)    NULL,
  client_ts      BIGINT          NULL COMMENT '客户端毫秒时间戳',
  server_ts      DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  session_id     CHAR(36)        NULL,
  scene_id       VARCHAR(32)     NULL,
  ip             VARCHAR(45)     NULL,
  user_agent     VARCHAR(255)    NULL,
  risk_level     TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '0 正常，1 关注，2 拦截',
  risk_tags      VARCHAR(255)    NULL,
  payload        JSON            NULL,
  PRIMARY KEY (id),
  KEY idx_event_player_time (player_id, server_ts),
  KEY idx_event_account_time (account_id, server_ts),
  KEY idx_event_name_time (event_name, server_ts),
  KEY idx_event_batch (batch_id),
  KEY idx_event_server_time (server_ts)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='关键路径埋点与风控事件，不做外键以承受高写入';
