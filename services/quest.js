/* 山河九渡 · 任务 client */

import { S } from '../core/state.js';

export function mainState() {
  return S.main;
}

export function sideState(id) {
  return (S.side && S.side[id]) || { st: 0, prog: 0 };
}

export function acceptSide(id) {
  const st = S.side && S.side[id];
  if (!st) return null;
  st.st = 1;
  st.prog = 0;
  return st;
}

export function progressSide(id) {
  const st = S.side && S.side[id];
  if (!st) return null;
  st.prog++;
  return st;
}

export function completeSide(id) {
  const st = S.side && S.side[id];
  if (!st) return null;
  st.st = 2;
  return st;
}
