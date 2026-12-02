# 山河九渡后端设计

本文是《山河九渡》后端的事实性设计文档，覆盖 Go API、MySQL、Redis、鉴权、接口契约、Linux 部署与运维。实现必须与本文和 `server/db/init/01_schema.sql` 保持一致。

## 1. 目标与边界

- 技术栈固定为 Go + MySQL 8.0 + Redis 7.x，三个服务由 `server/docker-compose.yml` 编排。
- 前端 `index.html`、`main.js`、`core/`、`data/`、`systems/`、`ui/` 不改动。后端只提供 REST 接口与持久化，前端服务层按 ISS-014 的规划接入。
- 核心表控制在 7 张：账号、刷新令牌、角色投影、存档快照、战斗记录、排行榜、事件与风控。
- 背包、装备、任务、章节进度、签到、成就、帮派贡献等玩法数据全部放在 `player_snapshots.payload` JSON 中。服务端按域读取和改写这份 JSON，不新增逐字段表。
- 原型阶段信任客户端的战斗演出与存档内容。服务端负责结构校验、数值区间裁剪、幂等、限流、风控评分与可追溯记录。把战斗模拟迁移到服务端属于后续硬化项。
- Go 侧第三方依赖只保留 `github.com/go-sql-driver/mysql` 与 `github.com/redis/go-redis/v9`。JWT 使用标准库 HMAC 实现，密码哈希使用 Go 1.24 标准库 `crypto/pbkdf2`。

## 2. 目录结构

```text
fantasy-mobile-game/
├─ index.html                     现有前端入口，不改
├─ main.js / core / data / systems / ui   现有前端拆分目录，不改
├─ docs/
│  └─ backend-design.md           本文
└─ server/
   ├─ ctl                         启停、日志、备份、状态入口
   ├─ docker-compose.yml          api / mysql / redis
   ├─ Dockerfile                  Go 多阶段构建
   ├─ .env.example                环境变量模板
   ├─ .dockerignore
   ├─ .gitignore
   ├─ go.mod
   ├─ go.sum
   ├─ cmd/
   │  └─ api/main.go              进程入口、优雅退出
   ├─ internal/
   │  ├─ config/config.go         环境变量
   │  ├─ httpapi/router.go        路由
   │  ├─ httpapi/middleware.go    requestId、访问日志、panic 兜底
   │  ├─ httpapi/response.go      统一响应与错误码
   │  ├─ handler/health.go        /healthz、/readyz
   │  └─ platform/
   │     ├─ mysql.go              MySQL 连接池
   │     └─ redis.go              Redis 连接，地址为空时降级
   ├─ db/
   │  ├─ conf/mysql.cnf           2C4G 调优
   │  └─ init/
   │     ├─ 01_schema.sql         7 张表 DDL
   │     └─ 02_seed.sql           本地演示账号与初始存档
   └─ deploy/
      └─ shanhe.service           systemd unit 模板
```

后续业务代码建议按域继续拆：`internal/auth`、`internal/player`、`internal/battle`、`internal/inventory`、`internal/quest`、`internal/guild`、`internal/rank`、`internal/sign`、`internal/achievement`、`internal/events`。每个域内部再分 handler、service、store，跨域事务放在 service 层。

## 3. 运行形态与资源预算

### 3.1 三个服务

| 服务 | 镜像 | 对外端口 | 数据 | 健康检查 |
| --- | --- | --- | --- | --- |
| api | 本地构建 `shanhe-api` | `${API_BIND}:${API_PORT}` 到容器 8080 | 无状态 | `wget /readyz` |
| mysql | `mysql:8.0` | `${MYSQL_BIND}:${MYSQL_PORT}` 默认只绑 127.0.0.1 | 具名卷 `shanhe_mysql_data` | `mysqladmin ping` |
| redis | `redis:7.2-alpine` | `${REDIS_BIND}:${REDIS_PORT}` 默认只绑 127.0.0.1 | 具名卷 `shanhe_redis_data` | `redis-cli ping` |

- `api` 通过 `depends_on` 等待 MySQL 健康后再启动。Redis 依赖标记为 `required: false`，用于本地只跑 api + mysql 的降级模式。
- 三个服务都配置 `restart: unless-stopped`、JSON 日志轮转（单文件 10 MB，保留 3 份）、`mem_limit` 与 `cpus`。
- API 的 `stop_grace_period` 为 20 秒，覆盖 2 秒摘流加 15 秒在途等待。MySQL 为 60 秒，Redis 为 20 秒。

### 3.2 2C4G 资源分配

| 服务 | 内存上限 | CPU | 关键限制 |
| --- | --- | --- | --- |
| mysql | 1200 MB | 1.0 | buffer pool 96 MB，max_connections 80，performance_schema 关闭 |
| redis | 256 MB | 0.5 | maxmemory 128 MB，volatile-lru，AOF everysec |
| api | 256 MB | 0.5 | GOMEMLIMIT 192 MiB，GOMAXPROCS 2，连接池 20 |
| 合计 | 约 1.7 GB | 2.0 | 给系统、页缓存和突发留出约 2 GB |

### 3.3 请求链路

1. 客户端带 `Authorization: Bearer <accessToken>` 与 `Idempotency-Key` 调用 `/api/v1/*`。
2. API 校验 JWT，取出 `accountId` 与 `playerId`，不接受客户端传入的归属参数。
3. 写请求先查 Redis 幂等键，再获取玩家行锁，读取最新快照。
4. 校验业务规则，改写快照 JSON，写新 revision，更新角色投影。
5. 提交后失效玩家缓存，同步排行榜 zset，返回新 revision 与领域视图。
6. 关键路径事件写入 `event_logs`，高风险事件同时写入 `risk_level` 与 `risk_tags`。

## 4. MySQL 设计

### 4.1 设计口径

- 存储引擎 InnoDB，字符集 utf8mb4，排序规则 utf8mb4_0900_ai_ci。
- 主键统一使用 `BIGINT UNSIGNED AUTO_INCREMENT`，排行榜使用联合主键。
- 时间字段使用 `DATETIME(3)`，默认 `CURRENT_TIMESTAMP(3)`，时区固定 `+08:00`。
- 金额、经验、积分、贡献全部用无符号整数或带符号整数，禁止浮点。概率与暴击率放在 JSON 中，读取时按 0 到 1 校验。
- 账号与角色使用 `status` 做软删除，`1` 正常、`2` 锁定或封禁、`3` 注销。物理删除只用于合规清理，删除账号会级联删除角色及其快照、战斗与排行。

### 4.2 表清单

| 表 | 作用 | 主键 | 关键唯一键 | 外键 |
| --- | --- | --- | --- | --- |
| `accounts` | 账号、密码、状态 | `id` | `uk_accounts_username(username)` | 无 |
| `refresh_tokens` | 刷新令牌与轮转家族 | `id` | `uk_refresh_token_hash(token_hash)` | `account_id` 到 `accounts`，级联删除 |
| `players` | 角色身份与查询投影 | `id` | `uk_players_account(account_id)` | `account_id` 到 `accounts`，级联删除 |
| `player_snapshots` | 完整存档快照，玩法数据事实源 | `id` | `uk_snapshot_player_revision(player_id, revision)` | `player_id` 到 `players`，级联删除 |
| `battle_records` | 战斗记录、结算审计、风控 | `id` | `uk_battle_idempotency(player_id, idempotency_key)` | `player_id` 到 `players`，级联删除 |
| `rank_entries` | 赛季排行榜持久化快照 | `(season_key, player_id)` | 主键即唯一 | `player_id` 到 `players`，级联删除 |
| `event_logs` | 关键路径埋点与风控事件 | `id` | 无 | 无外键，允许游客和高写入 |

### 4.3 玩法域落点

| 域 | 存储位置 | 说明 |
| --- | --- | --- |
| 账号与登录 | `accounts`、`refresh_tokens` | 密码哈希、状态、刷新令牌与轮转家族 |
| 角色 | `players` | 身份、门派、等级与排行投影 |
| 角色存档 | `player_snapshots` | 完整存档 JSON，所有玩法字段的事实源 |
| 背包与装备 | `player_snapshots.payload.bag`、`.equip`、`.gear` | 物品数量、六部位穿戴、装备实例与词条 |
| 任务与章节进度 | `player_snapshots.payload.main`、`.side`、`.sectQ` | 主线索引、支线状态、师门环数 |
| 战斗记录 | `battle_records` | 结果、幂等键、种子、奖励、风控 |
| 排行榜 | `rank_entries` 与 Redis zset | MySQL 持久化，Redis 实时榜 |
| 签到 | `player_snapshots.payload.sign` 与 `event_logs` | 最近签到日、连续天数、总次数 |
| 成就 | `player_snapshots.payload.ach` 与 `event_logs` | 解锁状态与领取记录 |
| 关键路径埋点 | `event_logs` | 事件名、批次、风险等级与原始负载 |

这张映射表是本次“收薄”的核心约定。背包、装备、任务、签到、成就的读写都走快照 JSON，API 返回领域视图，不新增逐字段表。需要关系查询或交易行、真实帮派、邮件等强事务功能时，再单独加表并从快照回填。

### 4.4 账号与登录

`accounts`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `username` | VARCHAR(64) | 登录名，排序规则大小写不敏感，应用层统一 trim |
| `password_hash` | VARCHAR(255) | `pbkdf2_sha256$210000$salt(base64)$hash(base64)` |
| `status` | TINYINT UNSIGNED | 1 正常，2 锁定，3 注销 |
| `last_login_at` | DATETIME(3) | 最近登录时间 |
| `created_at` / `updated_at` | DATETIME(3) | 审计时间 |

索引：`uk_accounts_username` 支撑登录查询并防止重名。密码哈希不建索引。

`refresh_tokens`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `account_id` | BIGINT UNSIGNED | 归属账号 |
| `family_id` | CHAR(36) | 轮转家族 UUID，检测刷新令牌重放 |
| `token_hash` | CHAR(64) | 不透明刷新令牌的 SHA-256 十六进制 |
| `expires_at` | DATETIME(3) | 过期时间，默认 30 天 |
| `revoked_at` | DATETIME(3) | 撤销时间 |
| `replaced_by_id` | BIGINT UNSIGNED | 轮转后的新令牌 id |
| `user_agent` / `ip` | VARCHAR(255) / VARCHAR(45) | 登录环境 |
| `created_at` | DATETIME(3) | 签发时间 |

索引：`token_hash` 唯一，刷新时按哈希精确命中；`(account_id, revoked_at, expires_at)` 支撑列出与清理某账号的有效会话；`family_id` 支撑整族撤销；`expires_at` 支撑过期清理任务。

外键：`account_id` 级联删除。账号注销时刷新令牌一并清理。

### 4.5 角色投影

`players`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 角色 id |
| `account_id` | BIGINT UNSIGNED | 一个账号一个角色，唯一 |
| `name` | VARCHAR(32) | 角色名，不做全局唯一，避免六个预设名冲突 |
| `sect` | ENUM | `jian`、`yin`、`fa`、`shou`，对应四个门派 |
| `level` | SMALLINT UNSIGNED | 从快照投影，供查询与排行展示 |
| `arena_points` | INT | 从快照投影，擂台积分 |
| `guild_contrib` | INT UNSIGNED | 从快照投影，漕河帮贡献 |
| `revision` | BIGINT UNSIGNED | 当前已落库的最新快照修订号，乐观锁版本 |
| `schema_version` | INT UNSIGNED | 当前存档结构版本，`jz_world_v2` 对应 2 |
| `last_scene_id` | VARCHAR(32) | 最近场景，用于运营查询 |
| `status` | TINYINT UNSIGNED | 1 正常，2 封禁，3 注销 |
| `last_saved_at` | DATETIME(3) | 最近存档时间 |
| `created_at` / `updated_at` | DATETIME(3) | 审计时间 |

索引：`uk_players_account` 保证一账号一角色；`idx_players_name` 支撑按名搜索；`idx_players_arena(arena_points DESC)` 支撑排行榜冷启动与数据库兜底；`idx_players_guild` 支撑帮贡榜。

投影字段只用于查询和排行展示。权威值在最新快照中，投影在每次快照写入的同一事务内更新，可从快照重建。

### 4.6 存档快照

`player_snapshots`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `player_id` | BIGINT UNSIGNED | 归属角色 |
| `revision` | BIGINT UNSIGNED | 从 1 开始递增的修订号 |
| `schema_version` | INT UNSIGNED | 存档结构版本 |
| `reason` | VARCHAR(32) | `autosave`、`battle`、`sign`、`shop`、`quest`、`achievement`、`manual`、`pre_restore` |
| `payload` | JSON | 完整游戏存档 |
| `payload_bytes` | INT UNSIGNED | UTF-8 字节数，写入前由服务端计算 |
| `created_at` | DATETIME(3) | 写入时间 |

索引与约束：`(player_id, revision)` 唯一，保证同一玩家不会写出两个相同 revision；`(player_id, created_at)` 支撑按时间清理；`CHECK payload_bytes <= 1048576` 作为数据库兜底，API 层上限默认 256 KiB。

快照中的 JSON 与前端 `newGame()`、`normalizeSave()` 对齐，包含以下分组：

- 身份与基础：`sect`、`name`、`lv`、`exp`、`gold`、`jade`、`hp`、`mp`。
- 装备与背包：`equip`（六个部位）、`gear`（装备实例）、`bag`（物品 key 到数量）。
- 养成：`skLv`、`cult`、`mount`、`art`、`pets`、`petOn`。
- 任务与进度：`main`、`sectQ`、`side`、`ghost`、`seal`、`dun`。
- 社交与排行：`arena`、`guild`、`echoWins`。
- 签到与成就：`sign`、`ach`。
- 设置与位置：`guide`、`audioOn`、`scene`、`pos`、`mountOn`。
- 统计与终局：`wins`、`lose`、`counts`、`daily`、`ended`、`epi`、`pendingEnding`、`party`。

服务端只对少数投影字段做逐字段读取，其余字段只做结构校验和范围校验。需要按背包、任务、成就做 SQL 查询时，走 `event_logs` 或异步抽取，不直接查询 JSON。

### 4.7 乐观锁与写入事务

`revision` 是唯一并发控制依据。客户端每次写请求必须带 `expectedRevision`，服务端按以下顺序处理：

```sql
START TRANSACTION;

SELECT revision
FROM players
WHERE id = ?
FOR UPDATE;

-- 应用层校验 expectedRevision = 查询到的 revision，否则回滚并返回 409 VERSION_CONFLICT

INSERT INTO player_snapshots
  (player_id, revision, schema_version, reason, payload, payload_bytes)
VALUES
  (?, ? + 1, ?, ?, CAST(? AS JSON), ?);

UPDATE players
SET revision = revision + 1,
    level = ?,
    arena_points = ?,
    guild_contrib = ?,
    last_scene_id = ?,
    schema_version = ?,
    last_saved_at = CURRENT_TIMESTAMP(3)
WHERE id = ? AND revision = ?;

COMMIT;
```

提交后执行 `DEL cache:player:{id}:latest`，并在擂台相关写入后执行 `ZADD rank:arena:{season}`。Redis 更新失败不影响 MySQL 事实，下一次存档或排行榜重建任务会修正。

### 4.8 战斗记录

`battle_records`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `player_id` | BIGINT UNSIGNED | 归属角色 |
| `battle_type` | ENUM | `campaign`、`side`、`sect`、`ghost`、`seal`、`dungeon`、`arena`、`echo` |
| `ref_id` | VARCHAR(64) | 章节、支线、秘境、擂台对手等业务标识，空串表示无 |
| `result` | ENUM | `win`、`lose`、`abort` |
| `idempotency_key` | VARCHAR(64) | 客户端幂等键，服务端最终去重依据 |
| `snapshot_revision` | BIGINT UNSIGNED | 本次结算后的存档修订号 |
| `seed` | BIGINT UNSIGNED | 战斗随机种子，便于复现 |
| `turns_digest` | CHAR(71) | `sha256:` 加 64 位十六进制，客户端回合摘要 |
| `duration_ms` | INT UNSIGNED | 战斗时长 |
| `rewards` | JSON | 服务端裁剪后实际发放的奖励 |
| `risk_score` | TINYINT UNSIGNED | 0 到 100 的风控评分 |
| `client_ts` | BIGINT | 客户端毫秒时间戳，仅参考 |
| `created_at` | DATETIME(3) | 服务端接收时间 |

索引：`(player_id, idempotency_key)` 唯一，防止重复结算；`(player_id, created_at)` 支撑个人战史分页；`(battle_type, ref_id, created_at)` 支撑按玩法统计；`created_at` 支撑归档与保留策略。

外键：`player_id` 级联删除。战斗记录属于高写入表，归档后可按月分区或迁移到冷存储，分区时主键需包含时间列。

### 4.9 排行榜

`rank_entries`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `season_key` | VARCHAR(32) | 赛季标识，默认 `S1`，来自 `RANK_SEASON` |
| `player_id` | BIGINT UNSIGNED | 角色 |
| `score` | INT | 擂台积分 |
| `wins` | INT UNSIGNED | 赛季胜场 |
| `losses` | INT UNSIGNED | 赛季负场 |
| `rank_no` | INT UNSIGNED | 赛季结算时固化名次，赛季中为空 |
| `updated_at` | DATETIME(3) | 最近更新 |

主键 `(season_key, player_id)`。索引 `(season_key, score DESC, updated_at ASC)` 支撑数据库兜底榜单；`player_id` 支撑查个人赛季记录。

Redis zset 是赛季中的实时榜，MySQL 是持久化快照与结算依据。每次快照写入的同一事务内 upsert `rank_entries` 的 `score`、`wins`、`losses`，提交后执行 `ZADD rank:arena:{season}`。Redis 异常时可用 `rank_entries` 或 `players.arena_points` 全量重建。

### 4.10 事件与风控

`event_logs`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `account_id` | BIGINT UNSIGNED | 可空，登录前事件为空 |
| `player_id` | BIGINT UNSIGNED | 可空，游客事件为空 |
| `event_name` | VARCHAR(64) | 事件名，与前端 `track()` 对齐 |
| `batch_id` | CHAR(36) | 批次 UUID，客户端重试去重 |
| `client_event_id` | VARCHAR(64) | 单事件 id，可选 |
| `client_ts` | BIGINT | 客户端毫秒时间戳 |
| `server_ts` | DATETIME(3) | 服务端接收时间 |
| `session_id` | CHAR(36) | 会话 id |
| `scene_id` | VARCHAR(32) | 场景 |
| `ip` / `user_agent` | VARCHAR(45) / VARCHAR(255) | 来源信息 |
| `risk_level` | TINYINT UNSIGNED | 0 正常，1 关注，2 拦截 |
| `risk_tags` | VARCHAR(255) | 逗号分隔的风险标签 |
| `payload` | JSON | 事件附加字段 |

索引：`(player_id, server_ts)`、`(account_id, server_ts)`、`(event_name, server_ts)`、`batch_id`、`server_ts`。事件表不建外键，原因是高写入、允许游客、账号删除后仍需保留审计样本。

保留策略建议 90 天。高写入时按月分区，主键调整为 `(id, server_ts)`，归档后再删除分区。

### 4.11 外键与级联的取舍

- 账号到角色、角色到快照、战斗、排行使用外键与级联删除。这些关系稳定，删除账号时需要一致清理。
- `event_logs` 不使用外键。写量大，且需要接受未登录事件与账号删除后的审计数据。
- 快照的 `snapshot_revision` 不建复合外键。快照会按保留策略删除，外键会阻断清理。
- 高写入表的外键会增加写入开销。当前规模可接受；达到百万级战斗记录后，改为应用层校验并归档。

### 4.12 MySQL 调优

配置文件 `server/db/conf/mysql.cnf`，compose 通过 `configs` 挂载到 `/etc/mysql/shanhe.cnf`，容器入口再复制为 `/etc/mysql/conf.d/99-shanhe.cnf` 并设为 0644。Docker Desktop 在 Windows 上把挂载文件呈现为 0777，MySQL 会忽略 world-writable 的选项文件，这一步复制保证本地与 Linux 都按本文件启动。

| 配置 | 值 | 目的 |
| --- | --- | --- |
| `innodb_buffer_pool_size` | 96M | 2C4G 下给系统与 Redis 留足内存，命中当前数据量 |
| `innodb_buffer_pool_instances` | 1 | 小缓冲池下避免多实例管理开销 |
| `performance_schema` | OFF | 降低常驻内存与采样开销 |
| `skip_name_resolve` | ON | 跳过连接反解，降低登录延迟 |
| `max_connections` | 80 | 覆盖 API 连接池 20 与运维连接，防止打满 |
| `table_open_cache` | 400 | 匹配小表数量 |
| `max_allowed_packet` | 16M | 允许 1 MiB 内快照写入 |
| `innodb_flush_log_at_trx_commit` | 2 | 原型阶段降低磁盘同步频率，生产改 1 |
| `skip-log-bin` | ON | 单实例原型减少磁盘写入，生产如做主从必须关闭此项 |
| `slow_query_log` | ON，阈值 0.5s | 发现慢查询 |
| `character-set-server` | utf8mb4 | 中文与 emoji 安全 |
| `default-time-zone` | +08:00 | 与业务日期一致 |

### 4.13 快照保留与清理

- 每个玩家保留最近 20 个 revision。清理任务按小时运行，删除 `revision <= max_revision - 20` 的快照。
- `reason = 'manual'` 与 `reason = 'pre_restore'` 的快照可额外保留 30 天，作为恢复点。
- 清理使用小批量删除，每批 500 行，避免长事务。
- `payload_bytes` 超过 128 KiB 的记录进入观察名单，超过 256 KiB 由 API 直接拒绝。

## 5. Redis 设计

### 5.1 键设计

| 键模式 | 类型 | TTL | 用途 | 失效方式 |
| --- | --- | --- | --- | --- |
| `auth:refresh:{tokenHash}` | String | 剩余有效期，最长 30 天 | 刷新令牌快速查询缓存 | 撤销时删除 |
| `auth:revoked:jti:{jti}` | String | 访问令牌剩余有效期，最长 30 分钟 | 登出后立即失效访问令牌 | 自然过期 |
| `rank:arena:{season}` | ZSET | 无 | 擂台实时榜，member 为 playerId，score 为积分 | 赛季切换时归档 |
| `rank:arena:top:{season}:{limit}` | String | 30 秒 | 榜单前 N 名 JSON 缓存 | 到期或赛季结算 |
| `cache:player:{playerId}:latest` | String | 120 秒 | 最新快照 JSON 缓存 | 写入快照后删除 |
| `cache:player:{playerId}:view:{domain}` | String | 60 秒 | 背包、任务、成就等派生视图 | 对应域写入后删除 |
| `cache:defs:{contentVersion}` | String | 1 小时 | 物品、成就、签到奖励等静态定义 | 发布新版本时换版本号 |
| `rl:{scope}:{identity}:{bucket}` | String | 窗口长度的 2 倍 | 固定窗口计数 | 自然过期 |
| `idem:{accountId}:{route}:{key}` | String | 10 分钟 | 幂等键到响应或处理中标记 | 自然过期 |
| `lock:player:{playerId}` | String | 3 秒 | 玩家写操作短锁，降低行锁竞争 | 主动删除或超时 |
| `lock:sign:{playerId}:{date}` | String | 26 小时 | 防止跨实例重复签到 | 次日自然过期 |
| `presence:{playerId}` | String | 60 秒 | 在线状态与最后活跃时间 | 心跳覆盖 |
| `evt:batch:{identity}:{batchId}` | String | 24 小时 | 事件批次去重 | 自然过期 |
| `lock:rank:settle:{season}` | String | 60 秒 | 赛季结算单飞锁 | 主动删除或超时 |

`identity` 的取值：登录与注册用 IP，登录后写操作用 `accountId`，读接口用 IP 或 `accountId`。

### 5.2 淘汰与持久化

- compose 中 Redis 启动参数：`maxmemory 128mb`、`maxmemory-policy volatile-lru`、`appendonly yes`、`appendfsync everysec`、关闭 RDB 快照。
- `volatile-lru` 只淘汰带 TTL 的键。排行榜 zset 没有 TTL，不会被内存淘汰。会话与缓存键都可能被淘汰，最坏结果是重新登录或缓存回源。
- 内存达到上限且只剩无 TTL 键时，写入会失败。监控 `used_memory` 超过 70% 即告警。生产建议把缓存与会话、排行榜拆到不同 Redis 实例，排行榜实例使用 `noeviction`。
- AOF everysec 保证最多丢失 1 秒数据。排行榜可从 MySQL 的 `rank_entries` 与 `players` 重建，会话丢失可通过刷新令牌恢复。

### 5.3 会话与令牌

- 访问令牌为 JWT，默认 30 分钟，服务端默认无状态校验。
- 刷新令牌为 32 字节随机值，Base64URL 编码，数据库只保存 SHA-256。Redis 缓存 `auth:refresh:{tokenHash}` 加速刷新，数据库仍是最终事实。
- 刷新时轮转：旧令牌标记撤销，写入 `replaced_by_id`，同一 `family_id` 签发新令牌。检测到已撤销令牌再次使用时，撤销整个家族并要求重新登录。
- 登出时撤销刷新令牌，并把访问令牌 `jti` 写入 `auth:revoked:jti:{jti}`，TTL 为访问令牌剩余时间。

### 5.4 排行榜

- 赛季键默认 `S1`，来自 `RANK_SEASON`。
- 每次快照写入后执行 `ZADD rank:arena:S1 <arena_points> <playerId>`。
- 榜单读取使用 `ZREVRANGE`，同分时 Redis 按 member 字典序排列。需要严格同分排序时，回源 `rank_entries` 按 `score DESC, updated_at ASC`。
- 赛季结算任务获取 `lock:rank:settle:{season}`，按 zset 顺序写入 `rank_entries.rank_no`，导出快照后切换赛季键。

### 5.5 限流

固定窗口计数：

```text
key = rl:{scope}:{identity}:{unixWindow}
INCR key
if result == 1: EXPIRE key <window * 2>
if result > limit: 429 RATE_LIMITED
```

建议阈值：

| 场景 | 限制 |
| --- | --- |
| 注册 | 3 次每分钟每 IP |
| 登录 | 5 次每分钟每 IP，20 次每小时每账号 |
| 刷新 | 20 次每分钟每账号 |
| 保存快照 | 20 次每分钟每角色 |
| 战斗提交 | 30 次每分钟每角色 |
| 事件批量 | 60 次每分钟每角色或 IP |
| 默认读写 | 120 次每分钟每角色 |

Redis 不可用时，本地单实例降级为进程内计数；多实例生产环境必须保持 Redis 可用。

### 5.6 幂等

- 所有奖励、货币、进度写入接口必须带 `Idempotency-Key`，建议使用 UUID v4。
- 处理流程：

```text
key = idem:{accountId}:{route}:{idempotencyKey}
SET key "processing" NX EX 600
若失败且值为 processing：返回 409 IDEMPOTENCY_IN_PROGRESS
若失败且已有完成响应：校验请求指纹，一致则原样返回，标记 Idempotency-Replayed: true
若成功：执行业务，事务提交后用 SET key <response> EX 600 覆盖
```

- 请求指纹为规范化 JSON 的 SHA-256。同一幂等键携带不同请求体时返回 409 IDEMPOTENCY_CONFLICT。
- 数据库唯一键是最终兜底：`battle_records(player_id, idempotency_key)`、`player_snapshots(player_id, revision)`。
- 签到额外使用 `lock:sign:{playerId}:{date}`，防止两个实例同时通过日期校验。

## 6. REST API 契约

### 6.1 通用约定

- 基础路径 `/api/v1`，后续不兼容变更升版本。
- 请求与响应均为 `application/json; charset=utf-8`。
- 受保护接口使用 `Authorization: Bearer <accessToken>`。
- 写接口使用 `Idempotency-Key: <uuid>`。读接口不需要。
- 时间使用 RFC3339，带时区。金额为整数。概率为 0 到 1 的小数。
- 分页统一使用 `limit` 与 `cursor`，默认 `limit=20`，上限 100。
- 角色归属只来自 JWT 的 `pid`。路径或请求体中的 `playerId` 必须与 `pid` 一致，否则返回 403。

统一响应：

```json
{
  "code": "OK",
  "message": "ok",
  "requestId": "8f3c2a1b9d0e4f67",
  "data": {}
}
```

失败响应：

```json
{
  "code": "VERSION_CONFLICT",
  "message": "revision mismatch",
  "requestId": "8f3c2a1b9d0e4f67",
  "data": {
    "currentRevision": 42
  }
}
```

### 6.2 错误码

| code | HTTP | 含义 |
| --- | --- | --- |
| `OK` | 200 / 201 / 202 | 成功 |
| `VALIDATION_FAILED` | 400 | 字段缺失、类型错误、范围错误 |
| `UNAUTHORIZED` | 401 | 缺少令牌或令牌无效 |
| `TOKEN_EXPIRED` | 401 | 访问令牌过期，应走刷新 |
| `INVALID_CREDENTIALS` | 401 | 账号或密码错误 |
| `REFRESH_INVALID` | 401 | 刷新令牌无效或已过期 |
| `REFRESH_REUSED` | 401 | 刷新令牌重放，家族已撤销 |
| `FORBIDDEN` | 403 | 归属不匹配或权限不足 |
| `ACCOUNT_LOCKED` | 403 | 账号被锁定 |
| `NOT_FOUND` | 404 | 通用资源不存在 |
| `PLAYER_NOT_FOUND` | 404 | 角色不存在 |
| `SNAPSHOT_NOT_FOUND` | 404 | 存档修订不存在 |
| `ITEM_NOT_FOUND` | 404 | 物品不存在 |
| `EQUIPMENT_NOT_FOUND` | 404 | 装备实例不存在 |
| `QUEST_NOT_FOUND` | 404 | 任务不存在 |
| `ACHIEVEMENT_NOT_FOUND` | 404 | 成就不存在 |
| `CONFLICT` | 409 | 通用冲突 |
| `USERNAME_TAKEN` | 409 | 登录名已占用 |
| `VERSION_CONFLICT` | 409 | 存档 revision 不一致 |
| `IDEMPOTENCY_IN_PROGRESS` | 409 | 同一幂等键正在处理 |
| `IDEMPOTENCY_CONFLICT` | 409 | 同一幂等键对应不同请求 |
| `SLOT_OCCUPIED` | 409 | 装备位冲突且未允许替换 |
| `QUEST_STATE_INVALID` | 409 | 任务状态不允许该操作 |
| `ALREADY_SIGNED` | 409 | 今日已签到 |
| `ACHIEVEMENT_NOT_CLAIMABLE` | 409 | 成就未达成或已领取 |
| `GUILD_LIMIT_REACHED` | 409 | 帮派商店限购 |
| `PAYLOAD_TOO_LARGE` | 413 | 存档超过上限 |
| `UNSUPPORTED_SCHEMA_VERSION` | 422 | 存档结构版本高于服务端 |
| `INSUFFICIENT_CURRENCY` | 422 | 银两或仙玉不足 |
| `INSUFFICIENT_ITEM` | 422 | 物品数量不足 |
| `INSUFFICIENT_MATERIAL` | 422 | 强化材料不足 |
| `INSUFFICIENT_CONTRIBUTION` | 422 | 帮贡不足 |
| `BATTLE_REF_INVALID` | 422 | 战斗类型与 refId 不匹配 |
| `REWARD_OUT_OF_RANGE` | 422 | 奖励超出服务端上限 |
| `PROGRESS_OUT_OF_RANGE` | 422 | 任务进度增量异常 |
| `RATE_LIMITED` | 429 | 触发限流 |
| `DEPENDENCY_UNAVAILABLE` | 503 | MySQL 或 Redis 不可用 |
| `INTERNAL` | 500 | 服务端异常 |

### 6.3 核心 DTO

`PlayerState`

```json
{
  "playerId": 1,
  "name": "沈知白",
  "sect": "jian",
  "revision": 42,
  "schemaVersion": 2,
  "savedAt": "2026-12-02T10:00:00+08:00",
  "state": {
    "sect": "jian",
    "name": "沈知白",
    "lv": 7,
    "exp": 320,
    "gold": 2600,
    "jade": 60,
    "hp": 0,
    "mp": 0,
    "equip": {"wep": null, "hat": null, "clo": null, "belt": null, "shoe": null, "acc": null},
    "gear": [],
    "bag": {"potion": 3, "mana": 2, "stone": 4, "wash": 1, "book": 1, "forge": 3},
    "pets": [],
    "petOn": -1,
    "skLv": [1, 1, 1, 1],
    "cult": 0,
    "mount": 0,
    "art": {"kunlun": 0, "qiankun": 0, "taixu": 0},
    "main": {"idx": 1, "prog": 2, "ready": false},
    "sectQ": {"idx": 0, "prog": 0, "done": 0},
    "ghost": {"win": 0},
    "seal": {"day": "", "list": []},
    "dun": {"clears": {}},
    "arena": {"pts": 1024, "wins": 1, "lose": 0},
    "guild": {"contrib": 3, "shopDay": "", "bought": {}},
    "echoWins": 0,
    "side": {},
    "ach": {"unlocked": {}},
    "sign": {"last": "", "streak": 0, "total": 0},
    "guide": {"seen": {}, "fin": false, "skip": false},
    "wins": 1,
    "lose": 0,
    "daily": {"day": "", "c": {}, "claimed": []},
    "scene": "bamboo",
    "pos": {"x": 500, "y": 1060},
    "mountOn": false,
    "audioOn": true,
    "ended": false,
    "epi": 0,
    "pendingEnding": false,
    "party": [{"n": "谢临", "sect": "jian"}, {"n": "阿箬", "sect": "yin"}],
    "counts": {"kill": 3, "sect": 0, "ghost": 0, "seal": 0, "dungeon": 0, "arena": 1, "catch": 0, "upgrade": 0, "talk": 1, "buy": 0, "wash": 0}
  }
}
```

`MutationResult`

```json
{
  "revision": 43,
  "savedAt": "2026-12-02T10:01:00+08:00",
  "state": {},
  "result": {}
}
```

`state` 为写入后的完整存档，`result` 为本次操作的领域结果。除 `savePlayerState` 只返回 `{revision,savedAt}` 外，其余领域写接口都返回这个结构，客户端可以直接覆盖本地存档。

### 6.4 auth

| 方法 | 路径 | 服务层方法 | 请求 | 响应 data | 鉴权 | 幂等 | 错误码 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| POST | `/auth/register` | `register` | `{username,password,name,sect,deviceId?}` | `{accountId,playerId,accessToken,refreshToken,expiresIn,player}` | 无 | 需要 | 400,409 USERNAME_TAKEN,429 |
| POST | `/auth/login` | `login` | `{username,password,deviceId?}` | 同上 | 无 | 不需要 | 401 INVALID_CREDENTIALS,403 ACCOUNT_LOCKED,429 |
| POST | `/auth/refresh` | `refreshToken` | `{refreshToken}` | `{accessToken,refreshToken,expiresIn}` | 无 | 不需要 | 401 REFRESH_INVALID,401 REFRESH_REUSED,429 |
| POST | `/auth/logout` | `logout` | `{refreshToken?}` | `{ok:true}` | Bearer | 不需要 | 401 |
| GET | `/auth/me` | `fetchMe` | 无 | `{accountId,playerId,name,sect,level,status}` | Bearer | 不需要 | 401,404 |

注册在同一事务内创建 `accounts`、`players`、revision 1 的快照。初始快照按 `sect` 与 `name` 生成，其余字段与前端 `newGame()` 一致。

### 6.5 player

| 方法 | 路径 | 服务层方法 | 请求 | 响应 data | 鉴权 | 幂等 | 错误码 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/player/state` | `fetchPlayerState` | 无 | `PlayerState` | Bearer | 不需要 | 401,404 PLAYER_NOT_FOUND |
| PUT | `/player/state` | `savePlayerState` | `{schemaVersion,revision,reason,state}` | `{revision,savedAt}` | Bearer | 需要 | 400,409 VERSION_CONFLICT,413,422 UNSUPPORTED_SCHEMA_VERSION |
| GET | `/player/snapshots?limit=20` | `listSnapshots` | `limit` | `{items:[{revision,schemaVersion,reason,payloadBytes,createdAt}]}` | Bearer | 不需要 | 401 |
| POST | `/player/snapshots/{revision}/restore` | `restoreSnapshot` | `{expectedRevision}` | `MutationResult` | Bearer | 需要 | 401,404 SNAPSHOT_NOT_FOUND,409 VERSION_CONFLICT |

`fetchPlayerState` 读取最新快照，缓存命中直接返回。`savePlayerState` 用于移动、设置、离线进度与客户端批量存档。`restoreSnapshot` 会把目标修订复制为新的 revision，并写入一条 `pre_restore` 快照。

`fetchPlayerState` 响应示例，`state` 为节选，实际返回完整存档：

```json
{
  "code": "OK",
  "message": "ok",
  "requestId": "a1b2c3",
  "data": {
    "playerId": 1,
    "name": "沈知白",
    "sect": "jian",
    "revision": 42,
    "schemaVersion": 2,
    "savedAt": "2026-12-02T10:00:00+08:00",
    "state": {
      "sect": "jian",
      "name": "沈知白",
      "lv": 7,
      "exp": 320,
      "gold": 2600,
      "jade": 60,
      "bag": {"potion": 3},
      "main": {"idx": 1, "prog": 2, "ready": false},
      "scene": "bamboo"
    }
  }
}
```

`savePlayerState` 请求示例：

```json
{
  "schemaVersion": 2,
  "revision": 42,
  "reason": "autosave",
  "state": {
    "sect": "jian",
    "name": "沈知白",
    "lv": 7,
    "exp": 320,
    "gold": 2600,
    "jade": 60,
    "bag": {"potion": 3},
    "main": {"idx": 1, "prog": 2, "ready": false},
    "scene": "bamboo",
    "pos": {"x": 500, "y": 1060}
  }
}
```

### 6.6 battle

| 方法 | 路径 | 服务层方法 | 请求 | 响应 data | 鉴权 | 幂等 | 错误码 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| POST | `/battles` | `submitBattleResult` | `BattleSubmitRequest` | `MutationResult`，`result` 含 `{battleId,accepted,rewards}` | Bearer | 需要 | 400,409 VERSION_CONFLICT,409 IDEMPOTENCY_CONFLICT,422 BATTLE_REF_INVALID,422 REWARD_OUT_OF_RANGE,429 |
| GET | `/battles?limit=20&cursor=` | `fetchBattleHistory` | `limit`、`cursor` | `{items:[BattleRecord],nextCursor}` | Bearer | 不需要 | 401 |
| GET | `/battles/{id}` | `fetchBattleDetail` | 无 | `BattleRecord` | Bearer | 不需要 | 401,404 NOT_FOUND |

`BattleSubmitRequest`

```json
{
  "battleType": "arena",
  "refId": "luqing",
  "result": "win",
  "seed": 1730000000,
  "turnsDigest": "sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
  "durationMs": 45000,
  "expectedRevision": 42,
  "rewardClaims": {
    "exp": 120,
    "gold": 300,
    "jade": 0,
    "items": {"stone": 2}
  },
  "clientTs": 1764600000000
}
```

服务端处理顺序：

1. 校验幂等键，查询是否已有记录。命中则直接返回原响应。
2. 开启事务，锁定玩家行，校验 `expectedRevision`。
3. 校验 `battleType` 与 `refId` 组合，校验 `result` 与奖励声明。
4. 按玩法上限裁剪 `rewardClaims`。擂台按前端规则，胜场 +24 分，负场 -12 分且不低于 800。
5. 在快照 JSON 上应用经验、银两、仙玉、物品、胜负计数与擂台积分。
6. 写入 `battle_records` 与新 revision 快照，更新 `players` 投影。
7. 提交后更新 Redis 排行榜与缓存，保存幂等响应。

`submitBattleResult` 响应示例，`state` 为节选：

```json
{
  "code": "OK",
  "message": "ok",
  "requestId": "b7c8d9",
  "data": {
    "revision": 43,
    "savedAt": "2026-12-02T10:01:00+08:00",
    "state": {
      "sect": "jian",
      "lv": 7,
      "exp": 440,
      "gold": 2900,
      "arena": {"pts": 1024, "wins": 1, "lose": 0}
    },
    "result": {
      "battleId": 1001,
      "accepted": true,
      "rewards": {"exp": 120, "gold": 300, "jade": 0, "items": {"stone": 2}}
    }
  }
}
```

### 6.7 inventory

| 方法 | 路径 | 服务层方法 | 请求 | 响应 data | 鉴权 | 幂等 | 错误码 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/inventory` | `fetchInventory` | 无 | `{bag,equip,gear,gold,jade}` | Bearer | 不需要 | 401 |
| POST | `/inventory/use` | `useItem` | `{itemKey,count,expectedRevision}` | `MutationResult`，`result` 含 `{itemKey,count,remaining}` | Bearer | 需要 | 400,404 ITEM_NOT_FOUND,409 VERSION_CONFLICT,422 INSUFFICIENT_ITEM |
| POST | `/inventory/equip` | `equipItem` | `{equipmentId,expectedRevision}` | `MutationResult`，`result` 含 `{slot,previousEquipmentId}` | Bearer | 需要 | 401,404 EQUIPMENT_NOT_FOUND,409 VERSION_CONFLICT |
| POST | `/inventory/unequip` | `unequipItem` | `{slot,expectedRevision}` | `MutationResult` | Bearer | 需要 | 401,404 EQUIPMENT_NOT_FOUND,409 VERSION_CONFLICT |
| POST | `/inventory/enhance` | `enhanceEquipment` | `{equipmentId,expectedRevision}` | `MutationResult`，`result` 含 `{level,materials}` | Bearer | 需要 | 401,404,409 VERSION_CONFLICT,422 INSUFFICIENT_MATERIAL |
| POST | `/inventory/purchase` | `purchaseItem` | `{itemKey,count,currency,expectedRevision}` | `MutationResult` | Bearer | 需要 | 401,404 ITEM_NOT_FOUND,409 VERSION_CONFLICT,422 INSUFFICIENT_CURRENCY |

`currency` 取值 `gold` 或 `jade`。购买价格来自静态物品定义，服务端不信任客户端传入价格。

### 6.8 quest

| 方法 | 路径 | 服务层方法 | 请求 | 响应 data | 鉴权 | 幂等 | 错误码 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/quests` | `fetchQuestState` | 无 | `{main,sectQ,side,chapters,ghost,seal,dun}` | Bearer | 不需要 | 401 |
| POST | `/quests/accept` | `acceptQuest` | `{questType,questKey,expectedRevision}` | `MutationResult` | Bearer | 需要 | 401,404 QUEST_NOT_FOUND,409 QUEST_STATE_INVALID,409 VERSION_CONFLICT |
| POST | `/quests/progress` | `reportQuestProgress` | `{questType,questKey,delta,expectedRevision}` | `MutationResult`，`result` 含 `{progress,target,ready}` | Bearer | 需要 | 401,404,409 QUEST_STATE_INVALID,409 VERSION_CONFLICT,422 PROGRESS_OUT_OF_RANGE |
| POST | `/quests/turn-in` | `turnInQuest` | `{questType,questKey,expectedRevision}` | `MutationResult`，`result` 含 `{rewards,nextQuestKey}` | Bearer | 需要 | 401,404,409 QUEST_STATE_INVALID,409 VERSION_CONFLICT |

任务进度落在快照的 `main`、`side`、`sectQ` 中。章节解锁由 `main.idx` 派生，不单独建表。交差要求 `prog` 达到 `need`，并且 `ready` 为 true。

### 6.9 guild

| 方法 | 路径 | 服务层方法 | 请求 | 响应 data | 鉴权 | 幂等 | 错误码 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/guild` | `fetchGuild` | 无 | `{name,rankTitle,contribution,nextRankContrib}` | Bearer | 不需要 | 401 |
| GET | `/guild/members` | `fetchGuildMembers` | 无 | `{items:[{name,title,contribution,isMe}]}` | Bearer | 不需要 | 401 |
| GET | `/guild/shop` | `fetchGuildShop` | 无 | `{items:[{itemKey,name,quantity,cost,dailyLimit,boughtToday}]}` | Bearer | 不需要 | 401 |
| POST | `/guild/shop/purchase` | `purchaseGuildItem` | `{itemKey,count,expectedRevision}` | `MutationResult` | Bearer | 需要 | 401,404 ITEM_NOT_FOUND,409 GUILD_LIMIT_REACHED,409 VERSION_CONFLICT,422 INSUFFICIENT_CONTRIBUTION |

漕河帮为固定帮派。成员名册来自静态配置，当前玩家的贡献与购买记录来自快照的 `guild` 字段。后续需要真实帮派时，再增加帮派表并迁移。

### 6.10 rank

| 方法 | 路径 | 服务层方法 | 请求 | 响应 data | 鉴权 | 幂等 | 错误码 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/rank/arena` | `fetchArenaRank` | 无 | `{seasonKey,score,rank,wins,losses}` | Bearer | 不需要 | 401 |
| GET | `/rank/leaderboard?season=S1&limit=50` | `fetchLeaderboard` | `season`、`limit` | `{seasonKey,items:[{rank,playerId,name,sect,level,score}]}` | 可选 | 不需要 | 429 |
| GET | `/rank/arena/opponents` | `fetchArenaOpponents` | 无 | `{items:[{id,name,sect,ai,level}],refreshAt}` | Bearer | 不需要 | 401 |

榜单优先读 Redis，Redis 不可用时回源 `rank_entries`。对手列表按赛季、日期与积分生成，保持同一天稳定。

### 6.11 sign

| 方法 | 路径 | 服务层方法 | 请求 | 响应 data | 鉴权 | 幂等 | 错误码 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/sign/status` | `fetchSignStatus` | 无 | `{signedToday,lastSignDate,streak,dayIndex,nextReward}` | Bearer | 不需要 | 401 |
| POST | `/sign` | `signIn` | `{expectedRevision}` | `MutationResult`，`result` 含 `{dayIndex,streak,rewards}` | Bearer | 需要 | 401,409 ALREADY_SIGNED,409 VERSION_CONFLICT |

签到按自然日判断，连续签到七日循环。第七日额外发放仙玉。签到状态来自快照的 `sign` 字段，服务端用 Redis `lock:sign` 防止并发重复。

### 6.12 achievement

| 方法 | 路径 | 服务层方法 | 请求 | 响应 data | 鉴权 | 幂等 | 错误码 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/achievements` | `fetchAchievements` | 无 | `{items:[{key,category,name,description,progress,target,unlocked,claimed,reward}]}` | Bearer | 不需要 | 401 |
| POST | `/achievements/{key}/claim` | `claimAchievement` | `{expectedRevision}` | `MutationResult`，`result` 含 `{key,rewards}` | Bearer | 需要 | 401,404 ACHIEVEMENT_NOT_FOUND,409 ACHIEVEMENT_NOT_CLAIMABLE,409 VERSION_CONFLICT |

成就定义来自静态配置。进度从快照的 `counts`、`main.idx`、`wins`、`arena`、`bag` 等字段计算。领取后写入 `ach.unlocked`，奖励应用到快照。

### 6.13 events

| 方法 | 路径 | 服务层方法 | 请求 | 响应 data | 鉴权 | 幂等 | 错误码 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| POST | `/events/batch` | `trackEvents` | `{batchId,events:[{eventId,name,clientTs,sceneId,payload}]}` | `{accepted,rejected}`，HTTP 202 | 可选 | 批次去重 | 400,429 |

- 单批最多 50 条事件，单条 payload 最大 4 KiB。
- 已登录请求绑定 `accountId` 与 `playerId`；未登录请求允许，使用 IP 与 `sessionId` 关联。
- `batchId` 写入 Redis `evt:batch` 24 小时，重复批次直接返回已接收。
- 服务端对事件名做白名单校验，未知事件记入 `risk_tags`，不返回 4xx。
- 风控规则示例：短时间大量战斗胜利、奖励声明超过上限、签到跨时区异常、同一 IP 多账号高频注册。

### 6.14 服务层方法对齐

| 前端服务文件 | 方法 |
| --- | --- |
| `services/auth.js` | `register`、`login`、`refreshToken`、`logout`、`fetchMe` |
| `services/player.js` | `fetchPlayerState`、`savePlayerState`、`listSnapshots`、`restoreSnapshot` |
| `services/battle.js` | `submitBattleResult`、`fetchBattleHistory`、`fetchBattleDetail` |
| `services/inventory.js` | `fetchInventory`、`useItem`、`equipItem`、`unequipItem`、`enhanceEquipment`、`purchaseItem` |
| `services/quest.js` | `fetchQuestState`、`acceptQuest`、`reportQuestProgress`、`turnInQuest` |
| `services/guild.js` | `fetchGuild`、`fetchGuildMembers`、`fetchGuildShop`、`purchaseGuildItem` |
| `services/rank.js` | `fetchArenaRank`、`fetchLeaderboard`、`fetchArenaOpponents` |
| `services/sign.js` | `fetchSignStatus`、`signIn` |
| `services/achievement.js` | `fetchAchievements`、`claimAchievement` |
| `services/events.js` | `trackEvents` |

`core/api.js` 统一负责 baseURL、令牌注入、错误码映射、超时重试、请求埋点与后端不可用时的本地存档降级。`systems` 只调用对应 client，不直接 `fetch`。

## 7. 鉴权方案

### 7.1 密码

- 算法 PBKDF2-HMAC-SHA256，210000 次迭代，16 字节随机 salt，32 字节输出。
- 存储格式 `pbkdf2_sha256$210000$<salt-base64>$<hash-base64>`。
- 校验使用常量时间比较。登录失败统一返回 `INVALID_CREDENTIALS`，避免账号枚举。
- 后续如果引入 `golang.org/x/crypto/argon2`，需要单独评审依赖，再迁移到 argon2id。

### 7.2 访问令牌

- 算法 HS256，密钥来自 `JWT_SECRET`，至少 32 字节。
- Header：`{"alg":"HS256","typ":"JWT","kid":"1"}`。`kid` 为后续密钥轮转预留。
- Claims：

```json
{
  "iss": "shanhe-api",
  "aud": "shanhe-client",
  "sub": "12",
  "pid": 34,
  "typ": "access",
  "jti": "5f0f0d3e-6d0f-4f3f-9f4e-2b1c8a7d6e5f",
  "iat": 1764600000,
  "exp": 1764601800
}
```

- `sub` 为账号 id，`pid` 为角色 id。服务端只信这两个值。
- 默认 30 分钟。校验 `alg`、`typ`、`iss`、`aud`、`exp`、`iat`，允许 60 秒时钟偏差。
- 签名使用 `crypto/hmac` 与 `crypto/sha256`，不引入第三方 JWT 库。

### 7.3 刷新令牌

- 32 字节随机值，Base64URL 编码后返回客户端。
- 数据库只保存 SHA-256 十六进制，Redis 缓存同一哈希。
- 默认 30 天。每次刷新轮转，旧令牌撤销，`family_id` 保持不变。
- 已撤销令牌再次出现时，撤销整个 `family_id`，返回 `REFRESH_REUSED`。
- 单账号最多 5 个活跃刷新令牌，超出时撤销最早的一个。该上限待确认。

### 7.4 服务端归属校验

- 所有受保护路由从 JWT 取 `pid`，写入请求上下文。
- 数据访问只使用上下文中的 `playerId`，不接受请求体或查询参数中的 `playerId`。
- 如果路径包含 `playerId`，必须与上下文一致，否则 403。
- 更新语句统一带 `WHERE player_id = ?`，防止越权。
- 管理接口使用单独的 `scope=admin` 令牌，不与玩家令牌混用。

### 7.5 登出与撤销

- 登出撤销当前刷新令牌，并写入 `auth:revoked:jti:{jti}`，TTL 为访问令牌剩余时间。
- 账号锁定或密码修改时，撤销该账号全部刷新令牌，并写入账号级撤销标记 `auth:revoked:account:{accountId}`，TTL 等于访问令牌最长有效期。
- 访问令牌默认无状态。对安全敏感的接口可额外检查撤销集合。

## 8. 本地开发与生产差异

| 项目 | 本地 / compose | 生产建议 |
| --- | --- | --- |
| Redis | 可跳过，`SKIP_REDIS=1` 只跑 mysql + api | 必须部署，缓存、会话、排行榜、限流、幂等全部依赖 |
| MySQL 刷盘 | `innodb_flush_log_at_trx_commit=2`，关闭 binlog | 改为 1，开启 binlog，配置主从与定期全量备份 |
| Redis 淘汰 | `volatile-lru`，128 MB | 缓存实例可用 `allkeys-lru`，排行榜与幂等实例用 `noeviction` |
| 密钥 | `.env` 中的开发密钥 | 密钥管理系统注入，定期轮转，`kid` 支持多版本 |
| TLS | 无，直接 HTTP | 反向代理终止 TLS，API 只监听内网 |
| 副本 | 单 api | 两副本以上，前置 nginx 或 traefik，滚动发布 |
| 日志 | compose json-file 10 MB × 3 | 采集到集中日志系统，保留 30 天以上 |
| 备份 | `ctl backup` 到本地目录 | 本地加异地对象存储，定期恢复演练 |
| 监控 | `/healthz`、`/readyz` | 增加指标、慢查询、Redis 内存、连接数与错误率告警 |

本地只跑 api + mysql：

```bash
cd server
SKIP_REDIS=1 ./ctl start
```

`ctl` 会把 `REDIS_ADDR` 置空，API 以单实例降级模式运行。`/readyz` 返回 200，`checks.redis.status` 为 `disabled`。直接运行 Go 二进制时，未设置 `REDIS_ADDR` 也会关闭 Redis；compose 会显式注入 `redis:6379`。该模式不支持多实例共享限流、排行榜与幂等。

## 9. Linux 首次部署与运维

### 9.1 前置条件

- Linux x86_64，2 vCPU、4 GB 内存起步。
- Docker Engine 24 及以上，Docker Compose v2.24 及以上（需要 `depends_on.required` 与 `mem_limit` 支持）。
- `curl`、`gzip`、`find`、`systemd`。
- 如果 API 直接对外，放行 `API_PORT`。推荐放在 nginx 或 traefik 后面，只暴露 80/443。

### 9.2 首次部署

```bash
sudo mkdir -p /opt/shanhe
sudo chown "$USER":"$USER" /opt/shanhe
git clone <仓库地址> /opt/shanhe
cd /opt/shanhe/server

cp .env.example .env
# 修改 MYSQL_ROOT_PASSWORD、MYSQL_PASSWORD、JWT_SECRET
chmod +x ctl

./ctl start
```

首次启动会完成以下动作：

1. 拉取 MySQL 8.0、Redis 7.2 与 Go 构建镜像。
2. 编译 API 镜像。
3. 创建具名卷 `shanhe_mysql_data` 与 `shanhe_redis_data`。
4. MySQL 首次初始化时按文件名顺序执行 `db/init/01_schema.sql` 与 `db/init/02_seed.sql`。
5. 等待 MySQL 健康后启动 API，`ctl` 继续等待 `/readyz` 通过。

### 9.3 验证

直接用 compose 验证：

```bash
cd /opt/shanhe/server
docker compose up -d --build
docker compose ps
curl -s http://127.0.0.1:8080/healthz
curl -s http://127.0.0.1:8080/readyz
```

旧版命令 `docker-compose up -d --build` 等价，本文统一使用 Compose v2 语法。

也可以使用 ctl：

```bash
cd /opt/shanhe/server

./ctl status
docker compose ps

curl -s http://127.0.0.1:8080/healthz
curl -s http://127.0.0.1:8080/readyz

docker compose exec -T mysql sh -c \
  'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" -e "SHOW TABLES; SELECT id, username FROM accounts;"'

docker compose exec -T redis redis-cli ping
```

预期 `SHOW TABLES` 返回 7 张表：`accounts`、`refresh_tokens`、`players`、`player_snapshots`、`battle_records`、`rank_entries`、`event_logs`。`/readyz` 中 `mysql` 与 `redis` 都为 `ok`，本地无 Redis 模式为 `disabled`。

### 9.4 systemd 开机自启

```bash
sudo cp /opt/shanhe/server/deploy/shanhe.service /etc/systemd/system/shanhe.service
sudo vi /etc/systemd/system/shanhe.service
# 确认 WorkingDirectory 与 ExecStart 指向实际部署目录
sudo systemctl daemon-reload
sudo systemctl enable --now shanhe.service
sudo systemctl status shanhe.service
```

unit 使用 `Type=oneshot` 与 `RemainAfterExit=yes`，由 `ctl start` 拉起 compose，由 `ctl stop` 优雅停止。容器层由 `restart: unless-stopped` 负责单容器崩溃重启。

### 9.5 常用运维

```bash
cd /opt/shanhe/server

./ctl status
./ctl logs api
./ctl logs mysql
./ctl restart
./ctl backup
./ctl stop
./ctl start
```

日志轮转由 compose 的 `json-file` 驱动完成，每个服务单文件 10 MB，保留 3 份。

### 9.6 备份与恢复

`./ctl backup` 使用 `mysqldump --single-transaction` 导出到 `BACKUP_DIR`，默认 `server/backups`，文件名带时间戳，自动保留最近 `BACKUP_RETAIN` 份。

建议每日凌晨执行：

```cron
0 3 * * * cd /opt/shanhe/server && ./ctl backup >> backups/backup.log 2>&1
```

恢复流程：

```bash
cd /opt/shanhe/server
./ctl stop
gunzip -c backups/shanhe_20261202_030000.sql.gz | \
  docker compose exec -T mysql sh -c \
  'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"'
./ctl start
```

恢复前确认备份文件时间与大小，恢复后检查 `SHOW TABLES` 与 `players` 行数。

### 9.7 升级

```bash
cd /opt/shanhe
git pull
cd server
./ctl restart
```

初始化 SQL 只在数据卷为空时执行。表结构变更需要新增迁移脚本，并按发布流程手工执行或使用一次性迁移容器。不要把新 DDL 直接追加到 `01_schema.sql` 后重启，已有数据卷不会重新执行。

### 9.8 本地无 Redis

```bash
cd server
SKIP_REDIS=1 ./ctl start
```

`ctl` 会跳过 Redis 容器与健康检查，导出空 `REDIS_ADDR`。API 的 `/readyz` 将 Redis 标记为 `disabled`，进程内限流与缓存生效。该模式仅用于本地单实例开发。

## 10. 健康检查与优雅重启

### 10.1 两个探针

- `GET /healthz`：进程存活探针。只要 HTTP 服务可响应就返回 200，包含版本、启动时长与当前时间。优雅退出期间仍返回 200。
- `GET /readyz`：就绪探针。并行探测 MySQL 与 Redis。全部可用返回 200，任一不可用返回 503，`checks` 中给出每个依赖的状态与延迟。收到 SIGTERM 后立即返回 503，状态为 `draining`。

compose 中 API 健康检查使用 `/readyz`。这样 MySQL 或 Redis 断开时容器标记为不健康，便于外部代理摘流。

### 10.2 进程层优雅退出

`cmd/api/main.go` 的顺序：

1. `signal.NotifyContext` 捕获 SIGTERM 与 SIGINT。
2. 收到信号后调用 `health.SetDraining(true)`，`/readyz` 立刻返回 503。
3. 等待 `DRAIN_DELAY`，默认 2 秒，给负载均衡与代理留出摘流时间。
4. 调用 `srv.Shutdown`，停止接受新连接，等待在途请求完成，超时 `SHUTDOWN_TIMEOUT` 默认 15 秒。
5. 关闭 MySQL 连接池与 Redis 客户端。
6. 进程退出。

compose 的 `stop_grace_period: 20s` 大于 2 秒摘流加 15 秒在途等待，避免 Docker 提前 SIGKILL。

### 10.3 部署层重启

`./ctl restart` 的顺序：

1. 构建新 API 镜像。
2. 确保 MySQL 与 Redis 健康。
3. 用同一镜像启动热身实例，容器名 `shanhe-api-canary`，临时监听 `API_PORT + 1`。
4. 等待热身实例 `/readyz` 通过。失败时保留旧实例，终止重启。
5. 重新创建正式 `api` 容器，等待正式端口 `/readyz` 通过。
6. 删除热身实例。

该流程保证新二进制在替换旧实例前已经完成数据库与 Redis 连通性验证。单个发布端口仍然存在短暂的重绑窗口，进程层已经做到在途请求排空。真正零中断需要前置代理与两副本轮转，作为后续开启项。

### 10.4 零中断方案（未启用）

后续可选方案：

- 前置 nginx 或 traefik，占住对外端口。API 容器不再发布宿主机端口，只暴露给代理网络。
- 同时运行两个 API 副本，蓝绿或 `--scale api=2`。新版本启动后先加入 upstream，等待 `/readyz` 通过，代理 reload 后保留旧副本 15 秒排空，再移除旧副本。
- 代理配置短连接与健康检查，失败节点自动摘除。数据库与 Redis 保持单实例或主从，API 保持无状态。
- 该方案需要额外的 compose override 与代理配置，本次未启用，避免改变当前三服务结构。

### 10.5 重启期间请求验证

终端 A 持续探测：

```bash
while true; do
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 2 http://127.0.0.1:8080/healthz || echo "conn_error")
  printf '%s %s\n' "$(date +%H:%M:%S)" "$code"
  sleep 0.2
done
```

终端 B 执行：

```bash
cd /opt/shanhe/server
./ctl restart
```

判定口径：

- 旧进程在收到 SIGTERM 前的在途请求应全部完成，不出现 5xx。
- 在 `stop_grace_period` 内不应出现进程被 SIGKILL 的日志。
- 当前单端口热身重启可能出现极短的连接失败。如果要求统计零失败，需要启用 10.4 的代理与双副本方案，再重复同一探测，期望全部为 200。
- API 日志中应出现 `shutdown_signal_received`、`graceful_shutdown_complete`，不应出现 `graceful_shutdown_failed`。

## 11. 关键设计点待确认

1. 战斗信任模型：当前接受客户端上报结果与奖励声明，服务端按上限裁剪并记录风控。是否需要把战斗模拟迁移到服务端，作为下一阶段硬性目标。
2. 快照上限：默认 256 KiB，保留 20 个 revision。是否需要缩短保留数量或增加每日检查点。
3. 角色名策略：当前允许重名，因为前端提供六个预设名。是否需要增加改名与唯一名校验。
4. 刷新令牌多设备上限：当前建议 5 个活跃会话，是否需要按设备类型区分。
5. 排行榜同分排序：Redis 按 member 字典序。是否需要引入 `updated_at` 复合分数或直接回源 MySQL。
6. 赛季周期与结算方式：默认 `S1` 长期运行，尚未定义赛季重置与奖励发放。
7. Redis 生产形态：单实例、主从或拆分缓存与排行榜实例，需要结合预算确认。
8. 零中断发布：是否在下一轮启用 nginx 或 traefik 前置与双副本。
9. 事件保留期：建议 90 天，是否需要按事件类型分级保留。
10. 存档结构迁移：`schema_version` 升级时由服务端统一 `normalize` 还是由前端迁移后上传，需要与前端拆分进度对齐。
