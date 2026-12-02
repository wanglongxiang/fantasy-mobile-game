/* 山河九渡 · 全局游戏状态 */

// 存档对象由 core/save.js 读取，boot 时通过 setS 注入。
// 使用 live binding，其他模块直接读 S 即可拿到最新存档。
export let S = null;

export function setS(next) {
  S = next;
}
