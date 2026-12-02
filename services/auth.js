/* 山河九渡 · 账号 client */

import { save } from '../core/save.js';
import { S } from '../core/state.js';
import { track } from '../core/track.js';
import { pick } from '../core/util.js';
import { stats } from '../systems/progression.js';

const NAMES = ['沈知白', '陈岁', '许照', '林晚', '周砚', '赵迟'];

export function currentSession() {
  if (!S) return null;
  return { name: S.name, sect: S.sect, lv: S.lv };
}

// 本地建档；后续接后端时改为登录后拉取角色。
export function createCharacter(sect, name) {
  S.sect = sect;
  S.name = name || pick(NAMES);
  const st = stats();
  S.hp = st.hp;
  S.mp = st.mp;
  save();
  track('create', { sect: S.sect, name: S.name, lv: 1 });
  return currentSession();
}
