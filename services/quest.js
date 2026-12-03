/* 山河九渡 · 任务 client */

import { S } from '../core/state.js';

export function mainState() {
  return S.main;
}

function ensureSide(id) {
  if (!S.side) S.side = {};
  const st = S.side[id];
  if (!st || typeof st !== 'object') S.side[id] = { st: 0, prog: 0 };
  else {
    if (typeof st.st !== 'number') st.st = 0;
    if (typeof st.prog !== 'number') st.prog = 0;
  }
  return S.side[id];
}

export function sideState(id) {
  return ensureSide(id);
}

export function acceptSide(id) {
  const st = ensureSide(id);
  st.st = 1;
  st.prog = 0;
  return st;
}

export function progressSide(id) {
  const st = ensureSide(id);
  st.prog++;
  return st;
}

export function completeSide(id) {
  const st = ensureSide(id);
  st.st = 2;
  return st;
}
