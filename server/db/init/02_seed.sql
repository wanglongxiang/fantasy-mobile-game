-- 本地演示数据，仅用于首次初始化与手工验收。
-- 演示账号：demo / demo1234
-- 生产环境请删除本文件或改为自己的初始化流程。
-- 密码算法：PBKDF2-HMAC-SHA256，210000 次迭代，16 字节 salt，32 字节 hash。

SET NAMES utf8mb4;
SET time_zone = '+08:00';

INSERT INTO accounts (id, username, password_hash, status)
VALUES (
  1,
  'demo',
  'pbkdf2_sha256$210000$SAQCbTop6LAjdJvlDaiYeA==$dL8NiOIUuYG1nParvFYkbP4pe2C6btZGTrMI9XCB92U=',
  1
);

INSERT INTO players (
  id, account_id, name, sect, level, arena_points, guild_contrib,
  revision, schema_version, last_scene_id, status, last_saved_at
)
VALUES (
  1, 1, '沈知白', 'jian', 1, 1000, 0,
  1, 2, 'town', 1, CURRENT_TIMESTAMP(3)
);

SET @demo_payload = '{"sect":"jian","name":"沈知白","lv":1,"exp":0,"gold":600,"jade":40,"hp":0,"mp":0,"equip":{"wep":null,"hat":null,"clo":null,"belt":null,"shoe":null,"acc":null},"gear":[],"bag":{"potion":3,"mana":2,"stone":4,"wash":1,"book":1,"forge":3},"pets":[],"petOn":-1,"skLv":[1,1,1,1],"cult":0,"mount":0,"art":{"kunlun":0,"qiankun":0,"taixu":0},"main":{"idx":0,"prog":0,"ready":false},"sectQ":{"idx":0,"prog":0,"done":0},"ghost":{"win":0},"seal":{"day":"","list":[]},"dun":{"clears":{}},"arena":{"pts":1000,"wins":0,"lose":0},"guild":{"contrib":0,"shopDay":"","bought":{}},"echoWins":0,"side":{},"ach":{"unlocked":{}},"sign":{"last":"","streak":0,"total":0},"guide":{"seen":{},"fin":false,"skip":false},"wins":0,"lose":0,"daily":{"day":"","c":{},"claimed":[]},"scene":"town","pos":{"x":500,"y":1060},"mountOn":false,"audioOn":true,"ended":false,"epi":0,"pendingEnding":false,"party":[{"n":"谢临","sect":"jian"},{"n":"阿箬","sect":"yin"}],"counts":{"kill":0,"sect":0,"ghost":0,"seal":0,"dungeon":0,"arena":0,"catch":0,"upgrade":0,"talk":0,"buy":0,"wash":0}}';

INSERT INTO player_snapshots (
  player_id, revision, schema_version, reason, payload, payload_bytes
)
VALUES (
  1, 1, 2, 'manual', @demo_payload, OCTET_LENGTH(@demo_payload)
);
