/* 山河九渡 · 存档读写与旧存档兼容 */
import { characters, meta } from '../data/lore/index.js';
import { MAIN, CHAPTER_STARTS } from '../data/main.js';
import { SIDE_QUESTS } from '../data/quests.js';
import { canonicalSect, SECTS } from '../data/sects.js';
import { S } from './state.js';

const KEY = 'jz_world_v2';
const SAVE_VERSION = 3;

function defaultParty() {
  return [
    { id: 'ningyao', sect: 'fengxuemiao' },
    { id: 'liuxianyang', sect: 'luoposhan' }
  ];
}

function newGame() {
  const g = {
    version: SAVE_VERSION, lorePack: 'jianlai',
    sect: 'luoposhan', name: (meta.playerNames && meta.playerNames[0]) || '陈平安', lv: 1, exp: 0, gold: 600, jade: 40,
    hp: 0, mp: 0,
    equip: { wep: null, hat: null, clo: null, belt: null, shoe: null, acc: null },
    gear: [], bag: { potion: 3, mana: 2, stone: 4, wash: 1, book: 1, forge: 3 },
    pets: [], petOn: -1,
    skLv: [1, 1, 1, 1],
    cult: 0, mount: 0, art: { kunlun: 0, qiankun: 0, taixu: 0 },
    main: { idx: 0, prog: 0, ready: false },
    sectQ: { idx: 0, prog: 0, done: 0 },
    ghost: { win: 0 },
    seal: { day: '', list: [] },
    dun: { clears: {} },
    arena: { pts: 1000, wins: 0, lose: 0 },
    guild: { contrib: 0, shopDay: '', bought: {} },
    echoWins: 0,
    side: {},
    ach: { unlocked: {} },
    sign: { last: '', streak: 0, total: 0 },
    guide: { seen: {}, fin: false, skip: false },
    wins: 0, lose: 0,
    daily: { day: '', c: {}, claimed: [] },
    scene: 'town', pos: { x: 500, y: 1060 }, mountOn: false,
    audioOn: true, ended: false, epi: 0, pendingEnding: false,
    party: defaultParty(),
    breakthrough: 0,
    counts: { kill: 0, sect: 0, ghost: 0, seal: 0, dungeon: 0, arena: 0, catch: 0, upgrade: 0, talk: 0, buy: 0, wash: 0 }
  };
  rollSeal(g);
  resetDaily(g, true);
  return g;
}
function today() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() }
function resetDaily(g, force) {
  if (force || g.daily.day !== today()) {
    g.daily = { day: today(), c: {}, claimed: [] };
    g.seal.day = today(); rollSeal(g);
    if (!g.counts) g.counts = {};
    ['sect', 'ghost', 'seal', 'dungeon', 'arena', 'catch', 'upgrade', 'talk', 'buy', 'wash', 'guild', 'sign'].forEach(k => g.counts[k] = 0);
    if (!g.guild) g.guild = { contrib: 0, shopDay: '', bought: {} };
    if (g.guild.shopDay !== today()) { g.guild.shopDay = today(); g.guild.bought = {} }
    if (g.sectQ) { g.sectQ.idx = 0; g.sectQ.prog = 0 }
  }
}
function rollSeal(g) {
  const bosses = ['ghostking', 'fire', 'fox', 'stone'].sort(() => Math.random() - .5).slice(0, 3);
  g.seal.list = bosses.map((b, i) => ({ mob: b, done: false, lv: Math.max(6, Math.min(30, g.lv + 3 + i * 4)) }));
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) { } }

function backupSave(g) {
  try {
    const stamp = Date.now();
    localStorage.setItem(KEY + '_backup_' + stamp, JSON.stringify(g));
  } catch (e) { }
}

function legacyMainIndex(idx) {
  const i = Number(idx);
  if (!isFinite(i) || i < 0) return 0;
  if (i >= 11) return MAIN.length;
  if (i <= 3) return 0;
  if (i <= 7) return CHAPTER_STARTS.main_02 || 0;
  return CHAPTER_STARTS.main_03 || 0;
}

function migrateSave(g) {
  if (!g || !g.sect) return g;
  const from = Number(g.version) || 2;
  if (from >= SAVE_VERSION) return g;

  backupSave(g);
  const oldSect = g.sect;
  const oldLv = g.lv;
  const oldMain = g.main && g.main.idx;

  g.sect = canonicalSect(g.sect);
  g.lv = Math.max(1, Math.min(30, Number(g.lv) || 1));
  g.exp = 0;
  g.skLv = Array.isArray(g.skLv) ? g.skLv.slice(0, 4) : [1, 1, 1, 1];
  while (g.skLv.length < 4) g.skLv.push(1);

  if (!g.main) g.main = { idx: 0, prog: 0, ready: false };
  g.main.idx = Math.max(0, Math.min(MAIN.length, legacyMainIndex(g.main.idx)));
  const step = MAIN[g.main.idx];
  g.main.prog = step ? Math.max(0, Math.min(Number(g.main.prog) || 0, step.need)) : 0;
  g.main.ready = false;

  g.party = (Array.isArray(g.party) ? g.party : []).map((p, i) => {
    if (p && p.id && characters[p.id]) return { id: p.id, sect: canonicalSect(p.sect) };
    const nameMap = { '谢临': 'ningyao', '阿箬': 'liuxianyang' };
    const id = (p && nameMap[p.n]) || (i === 0 ? 'ningyao' : 'liuxianyang');
    return { id: id, sect: id === 'liuxianyang' ? 'luoposhan' : 'fengxuemiao' };
  });
  if (!g.party.length) g.party = defaultParty();

  if (g.scene === 'city') g.scene = 'town';
  if (g.scene === 'sea') g.scene = 'ferry';

  g.hp = 0;
  g.mp = 0;
  g.version = SAVE_VERSION;
  g.lorePack = 'jianlai';
  g.breakthrough = Math.floor(g.lv / 10);
  g.migration = { from: from, oldSect: oldSect, oldLv: oldLv, oldMain: oldMain, at: Date.now() };
  return g;
}

/* 旧存档补齐字段，缺什么补什么，避免读旧数据时报错 */
function normalizeSave(g) {
  if (!g || !g.sect) return g;
  migrateSave(g);
  g.sect = canonicalSect(g.sect);
  if (g.scene === 'city') g.scene = 'town';
  if (g.scene === 'sea') g.scene = 'ferry';
  if (!g.equip) g.equip = { wep: null, hat: null, clo: null, belt: null, shoe: null, acc: null };
  if (!g.bag) g.bag = {};
  if (!g.gear) g.gear = [];
  if (!g.pets) g.pets = [];
  if (typeof g.petOn !== 'number') g.petOn = -1;
  if (!Array.isArray(g.skLv)) g.skLv = [1, 1, 1, 1];
  while (g.skLv.length < 4) g.skLv.push(1);
  g.skLv = g.skLv.slice(0, 4).map(v => Math.max(1, Number(v) || 1));
  if (typeof g.cult !== 'number') g.cult = 0;
  if (typeof g.mount !== 'number') g.mount = 0;
  g.art = g.art || {};
  ['kunlun', 'qiankun', 'taixu'].forEach(k => { if (typeof g.art[k] !== 'number') g.art[k] = 0 });
  if (!g.main) g.main = { idx: 0, prog: 0, ready: false };
  g.main.idx = Math.max(0, Math.min(MAIN.length, Number(g.main.idx) || 0));
  if (g.main.ready == null) g.main.ready = false;
  if (!g.sectQ) g.sectQ = { idx: 0, prog: 0, done: 0 };
  if (!g.ghost) g.ghost = { win: 0 };
  if (!g.seal) g.seal = { day: '', list: [] };
  if (!g.dun) g.dun = { clears: {} };
  if (!g.arena) g.arena = { pts: 1000, wins: 0, lose: 0 };
  if (!g.guild) g.guild = { contrib: 0, shopDay: '', bought: {} };
  if (typeof g.guild.contrib !== 'number') g.guild.contrib = 0;
  if (!g.guild.bought) g.guild.bought = {};
  if (typeof g.guild.shopDay !== 'string') g.guild.shopDay = '';
  if (typeof g.echoWins !== 'number') g.echoWins = 0;
  if (!g.side) g.side = {};
  SIDE_QUESTS.forEach(q => {
    const st = g.side[q.id];
    if (!st || typeof st !== 'object') g.side[q.id] = { st: 0, prog: 0 };
    else {
      if (typeof st.st !== 'number') st.st = 0;
      if (typeof st.prog !== 'number') st.prog = 0;
    }
  });
  if (!g.ach || typeof g.ach !== 'object') g.ach = { unlocked: {} };
  if (!g.ach.unlocked) g.ach.unlocked = {};
  if (!g.sign || typeof g.sign !== 'object') g.sign = { last: '', streak: 0, total: 0 };
  if (typeof g.sign.last !== 'string') g.sign.last = '';
  if (typeof g.sign.streak !== 'number') g.sign.streak = 0;
  if (typeof g.sign.total !== 'number') g.sign.total = 0;
  if (!g.guide || typeof g.guide !== 'object') {
    g.guide = { seen: { move: true, battle: true, level: true, skill: true }, fin: true, skip: true };
  } else {
    if (!g.guide.seen) g.guide.seen = {};
    ['move', 'battle', 'level', 'skill'].forEach(k => { if (typeof g.guide.seen[k] !== 'boolean') g.guide.seen[k] = false });
    if (typeof g.guide.fin !== 'boolean') g.guide.fin = false;
    if (typeof g.guide.skip !== 'boolean') g.guide.skip = false;
  }
  if (typeof g.wins !== 'number') g.wins = 0;
  if (typeof g.lose !== 'number') g.lose = 0;
  if (!g.daily) g.daily = { day: '', c: {}, claimed: [] };
  if (!g.daily.c) g.daily.c = {};
  if (!Array.isArray(g.daily.claimed)) g.daily.claimed = [];
  if (!Array.isArray(g.seal.list)) g.seal.list = [];
  if (!g.party || !g.party.length) g.party = defaultParty();
  g.party = g.party.map((p, i) => {
    if (p && p.id && characters[p.id]) return { id: p.id, sect: canonicalSect(p.sect) };
    return { id: i === 0 ? 'ningyao' : 'liuxianyang', sect: i === 0 ? 'fengxuemiao' : 'luoposhan' };
  });
  if (!g.pos) g.pos = { x: 500, y: 1060 };
  if (!g.counts) g.counts = {};
  if (typeof g.audioOn !== 'boolean') g.audioOn = true;
  if (typeof g.ended !== 'boolean') g.ended = !!(g.main && g.main.idx >= MAIN.length);
  if (g.main && g.main.idx >= MAIN.length) g.ended = true;
  if (typeof g.epi !== 'number') g.epi = 0;
  if (typeof g.pendingEnding !== 'boolean') g.pendingEnding = false;
  if (typeof g.breakthrough !== 'number') g.breakthrough = Math.floor(g.lv / 10);
  if (typeof g.version !== 'number') g.version = SAVE_VERSION;
  if (!g.lorePack) g.lorePack = 'jianlai';
  return g;
}
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const g = JSON.parse(raw);
    if (!g || !g.sect) return null;
    normalizeSave(g);
    resetDaily(g);
    try { localStorage.setItem(KEY, JSON.stringify(g)); } catch (e) { }
    return g;
  } catch (e) { return null }
}

export { KEY, SAVE_VERSION, defaultParty, legacyMainIndex, load, newGame, normalizeSave, resetDaily, rollSeal, save, today };
