/* 山河九渡 · 属性、经验与养成升级 */
import { sfx } from '../core/audio.js';
import { save } from '../core/save.js';
import { S } from '../core/state.js';
import { track } from '../core/track.js';
import { fmt, pick, rand } from '../core/util.js';
import { MAIN } from '../data/main.js';
import { MOBS } from '../data/mobs.js';
import { canonicalSect, SECTS } from '../data/sects.js';
import { realmLabel as loreRealmLabel } from '../data/lore/index.js';
import { addItem, hasItem, useItem } from '../services/inventory.js';
import { renderHUD } from '../ui/hud.js';
import { renderSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { checkAch } from './achievements.js';
import { tutAdvance } from './guide.js';

const MAX_LV = 30;
const EXP_BASE = 50;

/* ================= 属性 ================= */
function stats() {
  const b = (SECTS[canonicalSect(S.sect)] || SECTS.luoposhan).base;
  const breakthrough = 1 + 0.1 * Math.floor(Math.min(S.lv, MAX_LV) / 10);
  const o = {
    hp: (b.hp + S.lv * 36) * breakthrough,
    mp: (b.mp + S.lv * 10) * breakthrough,
    atk: (b.atk + S.lv * 5.1) * breakthrough,
    def: (b.def + S.lv * 2.6) * breakthrough,
    spd: (b.spd + S.lv * .6) * breakthrough,
    crit: (b.crit + S.lv * .0015) * breakthrough
  };
  for (const k in S.equip) {
    const it = S.equip[k];
    if (!it) continue;
    const lv = 1 + (it.up || 0) * .08;
    o.atk += it.b.atk * lv; o.def += it.b.def * lv; o.hp += it.b.hp * lv;
    o.crit += it.b.crit; o.spd += it.b.spd;
  }
  o.atk += S.cult * 2.2; o.def += S.cult * 1.5; o.hp += S.cult * 10;
  o.hp += S.mount * 22; o.spd += S.mount * .5;
  o.atk += S.art.kunlun * 3; o.def += S.art.qiankun * 3; o.hp += S.art.taixu * 26;
  const p = activePet();
  if (p) { o.atk += p.lv * 2.2 * p.qual; o.hp += p.lv * 8 * p.qual; o.crit += .02 }
  o.hp = Math.round(o.hp); o.mp = Math.round(o.mp); o.atk = Math.round(o.atk); o.def = Math.round(o.def); o.spd = Math.round(o.spd);
  return o;
}
function activePet() { return S.petOn >= 0 ? S.pets[S.petOn] : null }
function expNeed(lv) { return lv >= MAX_LV ? 0 : EXP_BASE * lv * lv }
function cumExp(lv) {
  const n = Math.max(1, Math.min(MAX_LV, lv));
  let sum = 0;
  for (let i = 1; i < n; i++) sum += EXP_BASE * i * i;
  return sum;
}
function totalExp(lv, exp) { return cumExp(lv) + Math.max(0, exp || 0) }
function expGap(target, lv, exp) {
  return Math.max(0, cumExp(Math.min(target, MAX_LV)) - totalExp(lv, exp));
}
function realmLabel(lv) { return loreRealmLabel(lv) }
function chapterCoeff() {
  const m = MAIN[S.main.idx];
  return m ? m.ch : 1;
}
function battleExp(lv) {
  return Math.max(1, Math.round(lv * 10 * (1 + chapterCoeff())));
}
function addExp(n) {
  if (!n || n < 0) return 0;
  if (S.lv >= MAX_LV) { S.lv = MAX_LV; S.exp = 0; save(); return 0 }
  S.exp += n;
  let up = 0;
  while (S.lv < MAX_LV && S.exp >= expNeed(S.lv)) {
    S.exp -= expNeed(S.lv);
    S.lv++;
    up++;
  }
  if (S.lv >= MAX_LV) { S.lv = MAX_LV; S.exp = 0 }
  if (up) {
    const st = stats(); S.hp = st.hp; S.mp = st.mp;
    S.breakthrough = Math.floor(S.lv / 10);
    sfx('level');
    toast('境界提升 · ' + realmLabel(S.lv) + ' · Lv.' + S.lv, 1);
    if (Math.floor(S.lv / 10) > Math.floor((S.lv - up) / 10)) toast('突破 · 全属性加一成', 1);
    if (!S.guide.seen.level) tutAdvance('level');
    checkAch(true);
  }
  save();
  return up;
}

function cultRow(n, d, lv, key, cost, cur) {
  return '<div class="row"><div class="ico">' + lv + '</div><div class="main"><div class="nm">' + n + ' <span class="tag">' + (cur === 'jade' ? '仙玉' : '银两') + ' ' + fmt(cost) + '</span></div><div class="ds">' + d + '</div></div>' +
    '<div class="rt"><button class="btn sm ' + (cur === 'jade' ? 'jade' : 'gold') + '" data-up="' + key + '">提升</button></div></div>';
}
function upgradeCult(key) {
  let cost = 0, cur = 'gold';
  if (key === 'cult') { cost = Math.round(300 * Math.pow(S.cult + 1, 1.45)) }
  if (key === 'mount') { cost = 600 * (S.mount + 1) }
  if (key === 'kunlun') { cost = 30 * (S.art.kunlun + 1); cur = 'jade' }
  if (key === 'qiankun') { cost = 30 * (S.art.qiankun + 1); cur = 'jade' }
  if (key === 'taixu') { cost = 30 * (S.art.taixu + 1); cur = 'jade' }
  if (cur === 'jade') { if (S.jade < cost) return toast('仙玉不足'); S.jade -= cost; S.art[key]++ }
  else { if (S.gold < cost) return toast('银两不足'); S.gold -= cost; if (key === 'cult') S.cult++; else S.mount++ }
  track('spend', { kind: key, currency: cur, amount: cost, lv: S.lv });
  addExp(30); checkAch(true); save(); renderSheet(); renderHUD(); toast('长了一点');
}
function upgradeCost(it){ return 180 + ((it&&it.up)||0) * 140 }
function upgradeNeed(it){ return { stone: 1, gold: upgradeCost(it) } }
function upgradeRate(it) {
  const up = (it && it.up) || 0;
  const base = up >= 10 ? .72 : up >= 6 ? .82 : .9;
  return Math.min(.98, base + ((it && it.fail) || 0) * .1);
}
function upgradeCheck(it) {
  if (!it) {
    const need = { stone: 1, gold: 180 };
    return { ok: false, reason: 'empty', need, lack: { stone: need.stone, gold: need.gold } };
  }
  const need = upgradeNeed(it);
  if ((it.up || 0) >= 12) return { ok: false, reason: 'max', need, lack: { stone: 0, gold: 0 } };
  const bag = S.bag || {};
  const lack = {
    stone: Math.max(0, need.stone - (bag.stone || 0)),
    gold: Math.max(0, need.gold - Math.max(0, S.gold || 0))
  };
  return { ok: !lack.stone && !lack.gold, reason: lack.stone ? 'stone' : lack.gold ? 'gold' : 'ok', need, lack };
}
function itemStats(it, up) {
  const k = 1 + (up || 0) * .08, b = (it && it.b) || { atk: 0, def: 0, hp: 0, crit: 0, spd: 0 };
  return {
    atk: Math.round((b.atk || 0) * k), def: Math.round((b.def || 0) * k), hp: Math.round((b.hp || 0) * k),
    crit: +(((b.crit || 0)) * 100).toFixed(1), spd: Math.round(b.spd || 0)
  };
}
function upgradeEquip(slot) {
  const it = S.equip[slot];
  if (!it) return { ok: false, reason: 'empty' };
  const chk = upgradeCheck(it);
  if (!chk.ok) {
    if (chk.reason === 'max') toast('已至 +12 上限');
    else if (chk.reason === 'stone') toast('淬石不足，还差 ' + chk.lack.stone + ' 块');
    else toast('银两不足，还差 ' + chk.lack.gold);
    return { ok: false, reason: chk.reason, need: chk.need, lack: chk.lack };
  }
  const prev = it.up || 0;
  const before = itemStats(it, prev);
  const rate = upgradeRate(it);
  useItem('stone', chk.need.stone); S.gold -= chk.need.gold;
  const ok = Math.random() < rate;
  if (ok) { it.up = prev + 1; delete it.fail; toast('强化成功 · ' + it.name + ' +' + it.up) }
  else { it.fail = (it.fail || 0) + 1; toast('强化失败 · 下次成功率 ' + Math.round(upgradeRate(it) * 100) + '%') }
  S.counts.upgrade = (S.counts.upgrade || 0) + 1;
  const after = itemStats(it, it.up || 0);
  track('spend', { kind: 'equip_up', currency: 'gold', amount: chk.need.gold, slot, lv: S.lv });
  checkAch(true); save(); renderSheet(); renderHUD();
  return {
    ok: true, success: ok, prev, up: it.up || 0, need: chk.need, rate,
    before, after, delta: { atk: after.atk - before.atk, def: after.def - before.def, hp: after.hp - before.hp }
  };
}

/* ---------------- 背包 ---------------- */

function hatchEgg() {
  const keys = Object.keys(MOBS).filter(k => MOBS[k].pet);
  const k = pick(keys); const m = MOBS[k];
  S.pets.push({ mob: k, name: m.n, lv: Math.max(1, S.lv - 2), qual: +(rand(.95, 1.9)).toFixed(2), skills: [], exp: 0 });
  save(); toast('灵兽蛋孵化：' + m.n); checkAch(); renderSheet(); renderHUD();
}

/* ---------------- 灵兽 ---------------- */

export {
  MAX_LV, activePet, addExp, addItem, battleExp, cultRow, cumExp, expGap, expNeed, hasItem, hatchEgg,
  itemStats, realmLabel, stats, totalExp, upgradeCheck, upgradeCost, upgradeCult, upgradeEquip,
  upgradeNeed, upgradeRate, useItem
};
