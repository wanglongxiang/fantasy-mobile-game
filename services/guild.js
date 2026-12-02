/* 山河九渡 · 帮派 client */

import { S } from '../core/state.js';

export function canClaimWork(limit) {
  return (S.counts.guild || 0) < (limit || 3);
}

export function recordWork() {
  S.counts.guild = (S.counts.guild || 0) + 1;
}

export function contribute(n) {
  S.guild.contrib += n;
  return S.guild.contrib;
}

export function boughtCount(id) {
  return S.guild.bought[id] || 0;
}

export function canBuy(item) {
  return boughtCount(item.id) < item.lim && S.guild.contrib >= item.cost;
}

export function buy(item) {
  if (!canBuy(item)) return false;
  S.guild.contrib -= item.cost;
  S.guild.bought[item.id] = boughtCount(item.id) + 1;
  return true;
}
