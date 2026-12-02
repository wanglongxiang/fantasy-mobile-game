/* 山河九渡 · 背包与物品 client */

import { S } from '../core/state.js';

export function addItem(key, n) {
  S.bag[key] = (S.bag[key] || 0) + n;
}

export function hasItem(key, n) {
  return (S.bag[key] || 0) >= (n || 1);
}

export function useItem(key, n) {
  const need = n || 1;
  if (!hasItem(key, need)) return false;
  S.bag[key] -= need;
  if (!S.bag[key]) delete S.bag[key];
  return true;
}
