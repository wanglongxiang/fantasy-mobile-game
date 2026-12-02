/* 山河九渡 · 签到 client */

import { save, today } from '../core/save.js';
import { S } from '../core/state.js';
import { SIGN_REWARDS } from '../data/items.js';
import { addItem } from './inventory.js';

function yesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

export function signIndex() {
  const signed = S.sign.last === today();
  return signed ? ((S.sign.streak - 1) % 7 + 7) % 7 : (S.sign.streak % 7);
}

// 返回 null 表示今日已签；否则发放奖励并返回连续天数。
export function claimSign() {
  if (S.sign.last === today()) return null;
  S.sign.streak = S.sign.last === yesterday() ? S.sign.streak + 1 : 1;
  S.sign.last = today();
  S.sign.total = (S.sign.total || 0) + 1;
  S.counts.sign = 1;
  const reward = SIGN_REWARDS[(S.sign.streak - 1) % 7];
  if (reward.gold) S.gold += reward.gold;
  if (reward.jade) S.jade += reward.jade;
  if (reward.items) Object.keys(reward.items).forEach(k => addItem(k, reward.items[k]));
  save();
  return S.sign.streak;
}
