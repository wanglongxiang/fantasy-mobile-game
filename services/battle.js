/* 山河九渡 · 战斗结算 client */

import { S } from '../core/state.js';

export function recordKill() {
  S.counts.kill = (S.counts.kill || 0) + 1;
}

export function canEnterDungeon(limit) {
  return (S.counts.dungeon || 0) < (limit || 3);
}

export function recordDungeonClear(id) {
  S.counts.dungeon = (S.counts.dungeon || 0) + 1;
  S.dun.clears[id] = 1;
}
