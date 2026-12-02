/* 山河九渡 · 玩家存档 client */

import { KEY, load, newGame, normalizeSave, save } from '../core/save.js';
import { S, setS } from '../core/state.js';

export function hasLocalSave() {
  try {
    return !!localStorage.getItem(KEY);
  } catch (e) {
    return false;
  }
}

// 后端接入前：本地读档，旧存档经 normalizeSave 补齐字段。
export function loadPlayer() {
  setS(normalizeSave(load() || newGame()));
  return S;
}

export function snapshot() {
  return S;
}

export function persist() {
  save();
}
