/* 山河九渡 · 战斗引擎
 * 指令阶段式：回合开始 → 双方选指令 → 按速度/优先级结算 → 状态结算 → 胜负判定
 * 六类指令：攻击 / 防御 / 技能 / 道具 / 捕捉 / 逃跑
 */
import { SCENE_MOOD, auSetMood, sfx } from '../core/audio.js';
import { save } from '../core/save.js';
import { curScene } from '../core/scene.js';
import { S } from '../core/state.js';
import { track } from '../core/track.js';
import { $, clamp, pick, rand } from '../core/util.js';
import { ITEMS } from '../data/items.js';
import { MOBS } from '../data/mobs.js';
import { SCENES } from '../data/scenes.js';
import { L } from '../data/lore/index.js';
import { canonicalSect, SECTS } from '../data/sects.js';
import { renderHUD } from '../ui/hud.js';
import { openSheet } from '../ui/sheet.js';
import { modal, toast } from '../ui/toast.js';
import { checkAch } from './achievements.js';
import { renderTutorial, tutAdvance } from './guide.js';
import { activePet, addExp, addItem, hasItem, stats, useItem } from './progression.js';
import { mainEvent, setGC, showEnding, updateQuest } from './quest.js';
import { W, drawMini } from './world.js';

/* ================= 常量 ================= */
const PHASE = { INIT: 'INIT', CMD: 'CMD', RESOLVE: 'RESOLVE', TICK: 'TICK', CHECK: 'CHECK', END: 'END' };
const DEFEND_REDUCE = 0.5;
/* 捕捉：等级门槛沿用神武4手游（携带等级-5），气血只做概率修正。 */
const CATCH_BASE = .45, CATCH_HP_BONUS = .35, CATCH_LV_STEP = .02, CATCH_LV_CAP = .15, CATCH_MIN = .10, CATCH_MAX = .92;

const CMD_LIST = [
  { key: 'attack', n: '攻击', i: '攻', d: '普通攻击' },
  { key: 'defend', n: '防御', i: '守', d: '受伤减半' },
  { key: 'skill', n: '技能', i: '法', d: '门派武学' },
  { key: 'item', n: '道具', i: '药', d: '服丹回复' },
  { key: 'capture', n: '捕捉', i: '契', d: '结契妖兽' },
  { key: 'flee', n: '逃跑', i: '逃', d: '按速度脱身' }
];
const CMD_TAG = { attack: '攻', defend: '守', skill: '技', item: '药', capture: '契', flee: '逃', stunned: '晕' };

const STATUS = {
  stun: { n: '眩晕', i: '晕', c: '#f6e2b0' },
  seal: { n: '封印', i: '封', c: '#c9a4f0' },
  poison: { n: '中毒', i: '毒', c: '#b6e86a' },
  burn: { n: '灼烧', i: '灼', c: '#ff9a7a' },
  bleed: { n: '裂伤', i: '裂', c: '#ff8f8f' },
  freeze: { n: '冰封', i: '冰', c: '#9ad4f0' },
  armor: { n: '破防', i: '破', c: '#f0c58a' },
  atk: { n: '攻击↑', i: '攻', c: '#ffd76a' },
  def: { n: '防御↑', i: '守', c: '#9ecfd8' },
  shield: { n: '护盾', i: '盾', c: '#a8e6d0' },
  regen: { n: '再生', i: '愈', c: '#8fe0bd' }
};
const STATUS_CHANCE = { stun: .45, seal: .45, freeze: .5, burn: .75, poison: .7, armor: .8, bleed: .75 };
const STATUS_TURN = { stun: 2, seal: 2, freeze: 2, burn: 3, poison: 3, armor: 2, bleed: 3 };

/* ================= 战斗状态 ================= */
let B = null;

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

/* ================= 单位 ================= */
function mkHero() {
  const st = stats();
  if (S.hp <= 0 || S.hp > st.hp) S.hp = st.hp;
  if (S.hp < st.hp * .3) { S.hp = st.hp; toast('调息完毕 · 气血已复原'); }
  if (S.mp < 0 || S.mp > st.mp) S.mp = st.mp;
  const sect = SECTS[canonicalSect(S.sect)] || SECTS.luoposhan;
  return {
    id: 'hero', side: 'p', kind: 'hero', name: S.name,
    hp: Math.round(S.hp), maxHp: Math.round(st.hp),
    mp: Math.round(S.mp), maxMp: Math.round(st.mp),
    atk: st.atk, def: st.def, spd: st.spd, crit: st.crit,
    rage: 40, buffs: {}, alive: true, defending: false, lastAct: '',
    skills: sect.skills
  };
}

function mkPetUnit() {
  const p = activePet();
  if (!p) return null;
  const m = MOBS[p.mob] || MOBS.wolf;
  const lv = Math.max(1, Number(p.lv) || 1);
  const q = Number(p.qual) || 1.2;
  const hp = Math.round((m.hp || 180) * .45 + lv * 14 * q);
  return {
    id: 'pet', side: 'p', kind: 'pet', name: '灵兽·' + (m.n || p.name || '青背狼'),
    hp, maxHp: hp, mp: 0, maxMp: 0,
    atk: Math.round((m.atk || 18) * .7 + lv * 2.2 * q),
    def: Math.round((m.def || 8) * .8 + lv * 1.2 * q),
    spd: Math.round((m.spd || 18) * .85 + lv * .5 * q),
    crit: .08, rage: 0, buffs: {}, alive: true, defending: false, lastAct: '',
    pet: p, mob: m, skills: (m.skills || []).slice()
  };
}

function mkEnemy(item, index) {
  let d, lv, key;
  if (typeof item === 'string') { key = item; d = MOBS[item]; lv = d.lv; }
  else if (item && item.key) { key = item.key; d = MOBS[item.key]; lv = item.lv || (d && d.lv) || 1; }
  else { d = item; key = item && item.key; lv = (item && item.lv) || (d && d.lv) || 1; }
  if (!d) { d = MOBS.wolf; key = 'wolf'; lv = lv || 1; }
  const k = 1 + Math.max(0, lv - d.lv) * .10;
  const hp = Math.round(d.hp * k);
  return {
    id: 'e' + index, side: 'e', kind: 'enemy', key: key || null, d: d, lv: lv, name: d.n,
    hp: hp, maxHp: hp,
    atk: Math.round((d.atk || 30) * k), def: Math.round((d.def || 15) * k),
    spd: d.spd || 18, crit: d.crit || .08, ai: d.ai || null,
    buffs: {}, alive: true, dead: false, defending: false, cmd: null, rage: 0
  };
}

function spawnWave() {
  if (!B) return;
  const waves = B.cfg.waves || [];
  const w = waves[B.wave] || [];
  B.units = B.units.filter(u => u.side !== 'e');
  B.enemies = w.map((it, i) => mkEnemy(it, i));
  B.enemies.forEach(e => B.units.push(e));
  B.target = B.enemies.findIndex(e => e.alive);
  if (B.target < 0) B.target = 0;
  B.order = computeOrder();
}

/* ================= 战斗入口 ================= */
function startBattle(cfg) {
  if (!cfg) return;
  if (B && !B.over) return;
  B = {
    cfg: cfg, wave: 0, round: 1, phase: PHASE.INIT,
    units: [], enemies: [], order: [], cmds: {}, hero: null, pet: null,
    target: 0, busy: false, auto: false, over: false, actId: null,
    log: [], mode: 'root', resolveIdx: 0
  };
  B.cfg.waves = B.cfg.waves && B.cfg.waves.length ? B.cfg.waves : [['wolf']];
  B.cfg.scene = B.cfg.scene || S.scene;
  W.paused = true;
  auSetMood('battle');
  B.hero = mkHero();
  B.units.push(B.hero);
  B.pet = mkPetUnit();
  if (B.pet) B.units.push(B.pet);
  spawnWave();
  renderBattleShell();
  $('#battle').classList.remove('hidden');
  S.tab = null;
  $('#sheet').classList.remove('open');
  updateBars();
  renderOrder();
  if (S.guide && !S.guide.seen.battle) tutAdvance('battle');
  beginRound();
}

/* ================= 战斗界面 ================= */
function renderBattleShell() {
  if (!B) return;
  const cfg = B.cfg;
  const sc = SCENES.find(x => x.id === cfg.scene) || curScene();
  const art = sc && sc.art ? sc.art : '';
  const html =
    '<div id="btBg" style="background-image:url(' + art + ')"></div>' +
    '<div class="btTint"></div>' +
    '<div class="btHead"><span class="nm">' + escapeHtml(cfg.title || '遭遇') + '</span>' +
      '<span class="st">' + escapeHtml(cfg.sub || '') + '</span>' +
      '<button class="auto' + (B.auto ? ' on' : '') + '" id="autoBtn">自动</button>' +
      '<button class="auto" id="quitBtn" style="margin-left:6px">退出</button></div>' +
    '<div class="btRound"><span class="rd" id="roundTag">第 ' + B.round + ' 回合</span>' +
      '<div class="orderStrip" id="orderStrip"></div></div>' +
    '<div class="enemies" id="enemies"></div>' +
    '<div class="btField" id="field"></div>' +
    '<div class="cmd">' +
      '<div class="btLog" id="btLog"></div>' +
      '<div class="cmdTop"><span class="rageTxt">怒气</span><div class="rage"><i id="rageFill"></i></div>' +
        '<span class="cmdHint" id="cmdHint">第 ' + B.round + ' 回合 · 请选择指令</span>' +
        '<span class="rageTxt" id="waveTxt">' + (B.cfg.waves.length > 1 ? '第 1/' + B.cfg.waves.length + ' 波' : '') + '</span></div>' +
      '<div class="cmdSub hidden" id="cmdSub"></div>' +
      '<div class="cmdGrid" id="cmdGrid"></div>' +
    '</div>';
  $('#battle').innerHTML = html;
  renderEnemies();
  renderField();
  renderOrder();
  renderCommandPanel();
  $('#autoBtn').onclick = () => {
    if (!B || B.over) return;
    B.auto = !B.auto;
    $('#autoBtn').classList.toggle('on', B.auto);
    if (B.auto) autoTick();
    else { B.busy = false; renderCommandPanel(); setHint('手动 · 请选择指令'); }
  };
  $('#quitBtn').onclick = () => {
    if (!B || B.over) return;
    modal('退出战斗', '中途退出，这一趟就算白走。', [
      { t: '继续打', gold: 1 },
      { t: '走', fn: () => { if (B) B.over = true; returnFromBattle(); } }
    ]);
  };
}

function renderEnemies() {
  if (!B) return;
  const box = $('#enemies');
  if (!box) return;
  box.innerHTML = B.enemies.map((e, i) =>
    '<div class="enemy' + ((e.dead || !e.alive) ? ' dead' : '') + (i === B.target ? ' tgt' : '') + '" data-e="' + i + '" data-uid="' + e.id + '">' +
      '<div class="spr" style="background-image:url(' + e.d.art + ');' + (e.d.tint ? 'filter:' + e.d.tint : '') + '"></div>' +
      '<div class="einfo"><div class="ename">' + escapeHtml(e.d.n) + '</div>' +
        '<div class="ebar"><i style="width:' + Math.max(0, e.hp / e.maxHp * 100) + '%"></i></div>' +
        '<div class="elv">Lv.' + e.lv + '</div>' +
        '<div class="buffs">' + buffIcons(e.buffs, e.defending) + '</div></div>' +
    '</div>'
  ).join('');
  box.querySelectorAll('[data-e]').forEach(el => {
    el.onclick = () => {
      if (!B) return;
      const i = +el.dataset.e;
      const e = B.enemies[i];
      if (!e || !e.alive || e.hp <= 0) return;
      B.target = i;
      box.querySelectorAll('.enemy').forEach((n, j) => n.classList.toggle('tgt', j === B.target));
      setHint('目标 · ' + e.name);
    };
  });
}

function renderField() {
  if (!B) return;
  const sid = canonicalSect(S.sect);
  const s = SECTS[sid] || SECTS.luoposhan;
  const h = B.hero;
  const p = B.pet;
  const allies = (S.party || []).map(x => {
    const asid = canonicalSect(x.sect);
    const art = SECTS[asid] ? SECTS[asid].art : SECTS.luoposhan.art;
    const name = L('characters.' + (x.id || '') + '.name', x.n || '');
    return '<div class="ally" style="background-image:url(' + art + ')"><span>' + escapeHtml(name) + '</span></div>';
  }).join('');
  const petHtml = p
    ? '<div class="petSide' + (p.alive ? '' : ' dead') + '" id="petSide" data-uid="pet">' +
        '<div class="spr" style="background-image:url(' + p.mob.art + ');' + (p.mob.tint ? 'filter:' + p.mob.tint : '') + '"></div>' +
        '<div class="pbar"><i id="petHp"></i></div>' +
        '<div class="pname">' + escapeHtml(p.name) + '</div>' +
        '<div class="pbuffs" id="petBuffs"></div>' +
      '</div>'
    : '';
  $('#field').innerHTML =
    (allies ? '<div class="allies" id="allies">' + allies + '</div>' : '') +
    '<div class="hero" id="hero" data-uid="hero"><div class="spr" style="background-image:url(' + s.art + ')"></div>' +
      '<div class="hinfo"><div class="hname">' + escapeHtml(h.name) + '</div>' +
        '<div class="hbars"><div class="bar hp"><i id="bpHp"></i></div><div class="bar mp"><i id="bpMp"></i></div></div>' +
        '<div class="hbufs" id="heroBuffs"></div></div></div>' +
    petHtml;
}

function buffIcons(b, defending) {
  const list = b || {};
  let html = Object.keys(list).map(k => {
    const st = STATUS[k];
    if (!st) return '';
    const t = list[k] && list[k].t;
    return '<span class="bf bf-' + k + '" style="color:' + st.c + '">' + st.i + (t > 1 ? '<em>' + t + '</em>' : '') + '</span>';
  }).join('');
  if (defending) html += '<span class="bf bf-guard" style="color:#9ecfd8">守</span>';
  return html;
}

function buffMult(o, k) {
  return o && o.buffs && o.buffs[k] ? 1 + o.buffs[k].v : 1;
}

function updateBars() {
  if (!B || !B.hero) return;
  const h = B.hero;
  h.hp = clamp(h.hp, 0, h.maxHp);
  h.mp = clamp(h.mp, 0, h.maxMp);
  const hp = $('#bpHp'), mp = $('#bpMp');
  if (hp) hp.style.width = clamp(h.hp / h.maxHp * 100, 0, 100) + '%';
  if (mp) mp.style.width = clamp(h.mp / h.maxMp * 100, 0, 100) + '%';
  const hb = $('#heroBuffs'); if (hb) hb.innerHTML = buffIcons(h.buffs, h.defending);
  const rg = $('#rageFill'); if (rg) rg.style.width = clamp(h.rage, 0, 100) + '%';
  const p = B.pet;
  if (p) {
    p.hp = clamp(p.hp, 0, p.maxHp);
    const ph = $('#petHp'); if (ph) ph.style.width = clamp(p.hp / p.maxHp * 100, 0, 100) + '%';
    const pb = $('#petBuffs'); if (pb) pb.innerHTML = buffIcons(p.buffs, p.defending);
    const pe = $('#petSide'); if (pe) pe.classList.toggle('dead', !p.alive);
  }
  const box = $('#enemies');
  if (box) {
    B.enemies.forEach((e, i) => {
      const el = box.children[i];
      if (!el) return;
      el.classList.toggle('dead', !e.alive || e.dead);
      const bar = el.querySelector('.ebar>i');
      if (bar) bar.style.width = Math.max(0, e.hp / e.maxHp * 100) + '%';
      const bf = el.querySelector('.buffs');
      if (bf) bf.innerHTML = buffIcons(e.buffs, e.defending);
    });
  }
  S.hp = h.hp;
  S.mp = h.mp;
  renderHUD();
}

function renderOrder() {
  if (!B) return;
  const box = $('#orderStrip');
  if (!box) return;
  const rt = $('#roundTag');
  if (rt) rt.textContent = '第 ' + B.round + ' 回合';
  if (!B.order || !B.order.length) B.order = computeOrder();
  box.innerHTML = B.order.map((u, i) => {
    const on = B.actId === u.id ? ' on' : '';
    const dead = (!u.alive || (u.side === 'e' && u.dead)) ? ' dead' : '';
    const desc = u.side === 'p' ? B.cmds[u.id] : null;
    const tag = desc && CMD_TAG[desc.type] ? '<em>' + CMD_TAG[desc.type] + '</em>' : '';
    return '<span class="ord ' + u.side + ' ' + u.kind + on + dead + '" title="' + escapeHtml(u.name) + '"><b>' + (i + 1) + '</b><span>' + escapeHtml(shortName(u.name)) + '</span>' + tag + '</span>';
  }).join('');
}

function shortName(n) {
  const s = String(n || '');
  return s.length > 4 ? s.slice(0, 4) : s;
}

function setHint(t) {
  const el = $('#cmdHint');
  if (el) el.textContent = t;
}

function battleLog(text, cls) {
  if (!B) return;
  B.log.push({ text: text, cls: cls || '' });
  if (B.log.length > 40) B.log.shift();
  const box = $('#btLog');
  if (!box) return;
  box.innerHTML = B.log.slice(-2).map(l => '<div class="' + l.cls + '">' + escapeHtml(l.text) + '</div>').join('');
}

function unitEl(id) {
  if (!id) return null;
  return document.querySelector('#battle [data-uid="' + id + '"]');
}

function floatText(txt, color, size, where) {
  const host = $('#battle');
  if (!host) return;
  let el = null;
  if (where === 'hero') el = unitEl('hero');
  else if (where === 'pet') el = unitEl('pet');
  else if (where === 'enemy') el = unitEl(currentEnemyId());
  else if (typeof where === 'number') el = B && B.enemies[where] ? unitEl(B.enemies[where].id) : null;
  else el = unitEl(where);
  let x = 50, y = 40;
  if (el) {
    const r = el.getBoundingClientRect(), h = host.getBoundingClientRect();
    if (h.width && h.height) {
      x = (r.left - h.left + r.width / 2) / h.width * 100;
      y = (r.top - h.top + r.height * .32) / h.height * 100;
    }
  }
  x = clamp(x, 8, 92); y = clamp(y, 8, 86);
  const d = document.createElement('div');
  d.className = 'float';
  d.textContent = txt;
  d.style.color = color;
  d.style.fontSize = size + 'px';
  d.style.left = x + '%';
  d.style.top = y + '%';
  host.appendChild(d);
  setTimeout(() => d.remove(), 1100);
}

function banner(txt, small) {
  const host = $('#battle');
  if (!host) return;
  const d = document.createElement('div');
  d.className = 'banner' + (small ? ' sm' : '');
  d.innerHTML = '<div class="bt">' + escapeHtml(txt) + '</div><div class="bl"></div>';
  d.style.top = small ? '28%' : '30%';
  host.appendChild(d);
  setTimeout(() => d.remove(), 1200);
}

function lunge(id) {
  const el = unitEl(id);
  if (!el) return;
  el.classList.add('atk');
  setTimeout(() => el.classList.remove('atk'), 460);
}

function guardAnim(id) {
  const el = unitEl(id);
  if (!el) return;
  el.classList.add('guard');
  setTimeout(() => el.classList.remove('guard'), 540);
}

/* ================= 顺序与单位查询 ================= */
function speedOf(u) {
  let s = u.spd || 0;
  if (u.buffs && u.buffs.freeze) s *= .8;
  return s;
}

function computeOrder() {
  if (!B) return [];
  const rank = { hero: 0, pet: 1, ally: 2, enemy: 3 };
  return B.units.filter(u => u.alive).slice().sort((a, b) => {
    const sa = speedOf(a), sb = speedOf(b);
    if (sb !== sa) return sb - sa;
    const ka = rank[a.kind] == null ? 9 : rank[a.kind];
    const kb = rank[b.kind] == null ? 9 : rank[b.kind];
    if (ka !== kb) return ka - kb;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

function getUnit(id) {
  if (!B || !id) return null;
  return B.units.find(u => u.id === id) || null;
}

function aliveOf(side) {
  return B ? B.units.filter(u => u.side === side && u.alive) : [];
}

function firstAlive(side) {
  return aliveOf(side)[0] || null;
}

function currentEnemy() {
  if (!B || !B.enemies || !B.enemies.length) return null;
  let e = B.enemies[B.target];
  if (e && e.alive && e.hp > 0) return e;
  const i = B.enemies.findIndex(x => x.alive && x.hp > 0);
  B.target = i >= 0 ? i : 0;
  return i >= 0 ? B.enemies[i] : null;
}

function currentEnemyId() {
  const e = currentEnemy();
  return e ? e.id : null;
}

function refreshTarget() {
  if (!B || !B.enemies) return;
  const e = B.enemies[B.target];
  if (e && e.alive && e.hp > 0) return;
  const i = B.enemies.findIndex(x => x.alive && x.hp > 0);
  B.target = i >= 0 ? i : 0;
  renderEnemies();
}

function resolveTarget(u, targetId) {
  if (!u) return null;
  const t = getUnit(targetId);
  if (t && t.alive && t.side !== u.side) return t;
  return firstAlive(u.side === 'p' ? 'e' : 'p');
}

function resolveAlly(u, targetId) {
  if (!u) return null;
  const t = getUnit(targetId);
  if (t && t.alive && t.side === u.side) return t;
  const list = aliveOf(u.side).filter(x => x !== u);
  return list.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] || (u.alive ? u : null);
}

/* ================= 指令阶段 ================= */
function beginRound() {
  if (!B || B.over) return;
  B.phase = PHASE.CMD;
  B.cmds = {};
  B.actId = null;
  B.busy = false;
  B.mode = 'root';
  B.resolveIdx = 0;
  const h = B.hero;
  if (h && h.alive) h.mp = Math.min(h.maxMp, h.mp + Math.round(h.maxMp * .05));
  B.order = computeOrder();
  if (B.pet && B.pet.alive) {
    B.cmds.pet = choosePetCommand();
    if (B.cmds.pet && B.cmds.pet.type === 'defend') B.pet.defending = true;
  }
  B.enemies.forEach(e => {
    if (!e.alive) return;
    e.cmd = chooseEnemyCommand(e);
    if (e.cmd && e.cmd.type === 'defend') e.defending = true;
  });
  renderOrder();
  updateBars();
  renderCommandPanel();
  if (!h || !h.alive) { loseBattle(); return; }
  const hint = h.buffs.seal ? '被封印 · 技能不可用，可攻击或防御' : '第 ' + B.round + ' 回合 · 请选择指令';
  setHint(hint);
  if (h.buffs.stun) {
    B.cmds.hero = { type: 'stunned' };
    B.busy = true;
    battleLog(h.name + ' 心神被定，无法行动', 'sys');
    renderOrder();
    renderCommandPanel();
    const bt = B;
    setTimeout(() => { if (B === bt && !B.over) startResolve(); }, 700);
    return;
  }
  if (B.auto) {
    B.busy = true;
    const bt = B;
    setTimeout(() => {
      if (B !== bt || B.over) return;
      if (!B.auto) { B.busy = false; renderCommandPanel(); return; }
      B.cmds.hero = chooseHeroAutoCommand();
      if (B.cmds.hero && B.cmds.hero.type === 'defend') B.hero.defending = true;
      renderOrder();
      renderCommandPanel();
      setTimeout(() => { if (B === bt && !B.over) startResolve(); }, 320);
    }, 480);
  }
}

function canAct() {
  return !!(B && B.phase === PHASE.CMD && !B.over && !B.busy && B.hero && B.hero.alive && !B.hero.buffs.stun);
}

function renderCommandPanel() {
  if (!B) return;
  const grid = $('#cmdGrid'), sub = $('#cmdSub');
  if (!grid || !sub) return;
  const live = canAct();
  sub.classList.add('hidden');
  sub.innerHTML = '';
  if (B.mode === 'skill' && live) {
    sub.innerHTML = '<div class="subHead"><span>武学 · 选择一式</span><button class="backBtn" data-back="1">返回</button></div>';
    sub.classList.remove('hidden');
    const h = B.hero;
    const sk = h.skills || [];
    grid.className = 'cmdGrid skillGrid';
    grid.innerHTML = sk.map((s, i) => {
      const cost = s.mp || 0;
      const off = h.mp < cost || h.buffs.seal;
      return '<button class="skillBtn' + (off ? ' off' : '') + '" data-skill="' + i + '"' + (off ? ' disabled' : '') + '>' +
        '<span class="si">' + escapeHtml(s.i) + '</span><span class="sn">' + escapeHtml(s.n) + '</span>' +
        '<span class="sc">' + (cost ? cost + ' 法' : '免法') + '</span></button>';
    }).join('');
    grid.querySelectorAll('[data-skill]').forEach(el => {
      el.onclick = () => {
        if (!canAct()) return;
        const i = +el.dataset.skill;
        B.mode = 'root';
        queueHero({ type: 'skill', skillIndex: i, targetId: currentEnemyId() });
      };
    });
    const back = sub.querySelector('[data-back]');
    if (back) back.onclick = () => { B.mode = 'root'; renderCommandPanel(); };
    return;
  }
  if (B.mode === 'item' && live) {
    sub.innerHTML = '<div class="subHead"><span>道具 · 对自身使用</span><button class="backBtn" data-back="1">返回</button></div>';
    sub.classList.remove('hidden');
    const keys = Object.keys(ITEMS).filter(k => ITEMS[k].use && hasItem(k));
    grid.className = 'cmdGrid itemGrid';
    grid.innerHTML = keys.length ? keys.map(k => {
      const it = ITEMS[k], n = (S.bag && S.bag[k]) || 0;
      return '<button class="itemBtn" data-item="' + k + '"><span class="ii">' + escapeHtml(it.i) + '</span>' +
        '<span class="in">' + escapeHtml(it.n) + '</span><span class="ic">×' + n + '</span></button>';
    }).join('') : '<div class="cmdEmpty">囊中无药</div>';
    grid.querySelectorAll('[data-item]').forEach(el => {
      el.onclick = () => {
        if (!canAct()) return;
        B.mode = 'root';
        queueHero({ type: 'item', itemKey: el.dataset.item, targetId: 'hero' });
      };
    });
    const back = sub.querySelector('[data-back]');
    if (back) back.onclick = () => { B.mode = 'root'; renderCommandPanel(); };
    return;
  }
  grid.className = 'cmdGrid';
  const h = B.hero;
  const sealed = h && h.buffs.seal;
  grid.innerHTML = CMD_LIST.map(c => {
    let off = !live;
    let note = c.d;
    if (c.key === 'skill' && sealed) { off = true; note = '被封印'; }
    if (c.key === 'capture') {
      const e = currentEnemy();
      if (e) {
        const chk = catchCheck(e);
        note = captureNote(e);
        if (live && !chk.ok) off = true;
      } else note = '无目标';
    }
    if (c.key === 'item') {
      const n = Object.keys(ITEMS).filter(k => ITEMS[k].use && hasItem(k)).length;
      note = n ? '可用 ' + n + ' 种' : '囊中无药';
    }
    if (c.key === 'flee') note = '按速度脱身';
    return '<button class="cmdBtn' + (off ? ' off' : '') + '" data-cmd="' + c.key + '"' + (off ? ' disabled' : '') + '>' +
      '<span class="ci">' + c.i + '</span><span class="cn">' + c.n + '</span><span class="cd">' + escapeHtml(note) + '</span></button>';
  }).join('');
  grid.querySelectorAll('[data-cmd]').forEach(el => {
    el.onclick = () => { if (canAct()) onCmd(el.dataset.cmd); };
  });
}

function onCmd(key) {
  if (!canAct()) return;
  const h = B.hero;
  if (key === 'skill') {
    if (h.buffs.seal) { toast('被封印，术法不成'); return; }
    B.mode = 'skill';
    renderCommandPanel();
    return;
  }
  if (key === 'item') {
    B.mode = 'item';
    renderCommandPanel();
    return;
  }
  if (key === 'attack') queueHero({ type: 'attack', targetId: currentEnemyId() });
  else if (key === 'defend') queueHero({ type: 'defend' });
  else if (key === 'capture') {
    const e = currentEnemy();
    if (!e) { toast('没有可捕捉的目标'); return; }
    const chk = catchCheck(e);
    if (!chk.ok) { toast(chk.why); return; }
    queueHero({ type: 'capture', targetId: e.id });
  } else if (key === 'flee') queueHero({ type: 'flee' });
}

function queueHero(desc) {
  if (!B || !B.hero) return;
  B.cmds.hero = desc;
  B.hero.lastAct = desc.type;
  if (desc.type === 'defend') B.hero.defending = true;
  if (B.pet && B.pet.alive && !B.cmds.pet) B.cmds.pet = choosePetCommand();
  B.busy = true;
  B.mode = 'root';
  renderOrder();
  renderCommandPanel();
  renderEnemies();
  updateBars();
  setHint('已布阵 · ' + labelFor(desc));
  const bt = B;
  setTimeout(() => { if (B === bt && !B.over) startResolve(); }, 420);
}

function labelFor(desc) {
  if (!desc) return '';
  if (desc.type === 'attack') { const t = getUnit(desc.targetId); return '攻击 · ' + (t ? t.name : '敌'); }
  if (desc.type === 'defend') return '守势';
  if (desc.type === 'skill') {
    const s = desc.skill || (B.hero.skills && B.hero.skills[desc.skillIndex]);
    return s ? '技能 · ' + s.n : '技能';
  }
  if (desc.type === 'item') return '道具 · ' + ((ITEMS[desc.itemKey] && ITEMS[desc.itemKey].n) || '');
  if (desc.type === 'capture') { const t = getUnit(desc.targetId); return '结契 · ' + (t ? t.name : ''); }
  if (desc.type === 'flee') return '脱身';
  return '';
}

function catchNeedLv(e) {
  const base = e && e.d && e.d.lv ? e.d.lv : (e && e.lv) || 1;
  return Math.max(1, base - 5);
}
function catchCost() {
  const maxMp = (B && B.hero && B.hero.maxMp) || stats().mp;
  return Math.max(10, Math.round(maxMp * .12));
}
function catchChance(e) {
  const hpRatio = clamp(e.hp / e.maxHp, 0, 1);
  const lvAdj = clamp((S.lv - e.lv) * CATCH_LV_STEP, -CATCH_LV_CAP, CATCH_LV_CAP);
  return clamp(CATCH_BASE + lvAdj + (1 - hpRatio) * CATCH_HP_BONUS, CATCH_MIN, CATCH_MAX);
}
function catchCheck(e) {
  if (!B || !B.cfg || !B.cfg.allowCatch) return { ok: false, why: '此战不能结契' };
  if (!e || !e.alive || e.hp <= 0) return { ok: false, why: '目标已倒下' };
  if (!e.d || e.d.boss) return { ok: false, why: '首领不可结契' };
  if (!e.d.pet) return { ok: false, why: '此妖桀骜，无法结契' };
  const need = catchNeedLv(e);
  if (S.lv < need) return { ok: false, why: '境界不足，需 Lv.' + need };
  if (S.pets.length >= 8) return { ok: false, why: '灵兽栏已满' };
  const cost = catchCost();
  if (B.hero && B.hero.mp < cost) return { ok: false, why: '法力不足，需 ' + cost };
  return { ok: true, chance: catchChance(e), cost: cost, need: need };
}
function captureHint(e) {
  const chk = catchCheck(e);
  return chk.ok ? '' : chk.why;
}
function captureNote(e) {
  const chk = catchCheck(e);
  if (!chk.ok) return chk.why;
  return '成功率 ' + Math.round(chk.chance * 100) + '% · 法力 ' + chk.cost;
}

/* ================= 结算阶段 ================= */
function startResolve() {
  if (!B || B.over) return;
  B.phase = PHASE.RESOLVE;
  B.busy = true;
  B.mode = 'root';
  B.actId = null;
  B.resolveIdx = 0;
  B.order = computeOrder();
  renderOrder();
  renderCommandPanel();
  setHint('第 ' + B.round + ' 回合 · 结算中');
  battleLog('—— 第 ' + B.round + ' 回合 · 结算 ——', 'sys');
  const bt = B;
  setTimeout(() => { if (B === bt && !B.over) resolveNext(); }, 420);
}

function resolveNext() {
  if (!B || B.over) return;
  if (checkEnd()) return;
  if (B.resolveIdx >= B.order.length) {
    const bt = B;
    allyFollowUp(() => { if (B === bt && !B.over) endRound(); });
    return;
  }
  const u = B.order[B.resolveIdx++];
  if (!u || !u.alive) { resolveNext(); return; }
  B.actId = u.id;
  renderOrder();
  updateBars();
  const bt = B;
  const next = () => { if (B === bt && !B.over) resolveNext(); };
  if (u.buffs.stun) {
    battleLog(u.name + ' 眩晕，跳过行动', 'sys');
    floatText('眩晕', STATUS.stun.c, 15, u.id);
    sfx('hurt');
    setTimeout(next, 620);
    return;
  }
  u.defending = false;
  updateBars();
  const desc = u.side === 'p' ? B.cmds[u.id] : u.cmd;
  setHint(u.name + ' 出手');
  setTimeout(() => {
    if (B !== bt || B.over) return;
    if (!desc) { execAttack(u, currentEnemyId(), next); return; }
    execCommand(u, desc, next);
  }, 180);
}

function execCommand(u, desc, next) {
  if (!B || B.over) return;
  if (desc.type === 'defend') return execDefend(u, next);
  if (desc.type === 'attack') return execAttack(u, desc.targetId, next);
  if (desc.type === 'skill') return execSkill(u, desc.skillIndex, desc.skill, desc.targetId, next);
  if (desc.type === 'item') return execItem(u, desc.itemKey, next);
  if (desc.type === 'capture') return execCapture(u, desc.targetId, next);
  if (desc.type === 'flee') return execFlee(u, next);
  if (desc.type === 'stunned') { next(); return; }
  next();
}

function execDefend(u, next) {
  u.defending = true;
  if (u.side === 'p') u.rage = Math.min(100, (u.rage || 0) + 15);
  guardAnim(u.id);
  floatText('守', '#9ecfd8', 16, u.id);
  battleLog(u.name + ' 进入守势 · 本回合受伤减半', u.side === 'p' ? 'me' : 'sys');
  updateBars();
  setTimeout(next, 520);
}

function execAttack(u, targetId, next) {
  const t = resolveTarget(u, targetId);
  if (!t) { next(); return; }
  lunge(u.id);
  const bt = B;
  setTimeout(() => {
    if (B !== bt || B.over) return;
    const r = dealDamage(u, t, 1, { atkBuff: u.buffs.atk ? u.buffs.atk.v : 0, crit: 0 });
    showHit(t.id, r);
    if (u.side === 'p') u.rage = Math.min(100, (u.rage || 0) + 12);
    battleLog(u.name + ' 攻击 ' + t.name + ' · ' + r.dmg + (r.crit ? ' 暴击' : '') + (r.guarded ? ' · 守势减半' : ''), u.side === 'p' ? 'me' : 'sys');
    if (t.hp <= 0) onUnitDown(t);
    updateBars();
    refreshTarget();
    if (checkEnd()) return;
    setTimeout(next, 420);
  }, 260);
}

function execSkill(u, skillIndex, skillRef, targetId, next) {
  const sk = skillRef || (u.skills && u.skills[skillIndex]);
  if (!sk) { execAttack(u, targetId, next); return; }
  const isHero = u.side === 'p' && u.kind === 'hero';
  if (u.buffs.seal) {
    battleLog(u.name + ' 被封印，术法不成', 'sys');
    floatText('封', STATUS.seal.c, 15, u.id);
    sfx('hurt');
    updateBars();
    setTimeout(next, 600);
    return;
  }
  const cost = isHero ? (sk.mp || 0) : 0;
  if (isHero && u.mp < cost) {
    battleLog(u.name + ' 法力不足，只能普攻', 'sys');
    execAttack(u, targetId, next);
    return;
  }
  if (isHero) u.mp = Math.max(0, u.mp - cost);
  const lv = isHero ? ((S.skLv && S.skLv[skillIndex]) || 1) : 1;
  const pw = (sk.pw || 1) * (1 + (lv - 1) * .06);
  banner(sk.n || '武学', true);
  sfx(sk.t === 'heal' ? 'heal' : 'skill');
  lunge(u.id);
  const bt = B;
  setTimeout(() => {
    if (B !== bt || B.over) return;
    if (sk.t === 'heal') {
      const t = resolveAlly(u, targetId);
      if (t) {
        const heal = Math.round(u.atk * pw * .8 + t.maxHp * .05);
        t.hp = Math.min(t.maxHp, t.hp + heal);
        t.buffs.regen = { t: 3, v: .06 };
        floatText('+' + heal, '#8fe0bd', 18, t.id);
        battleLog(u.name + ' 施展【' + sk.n + '】· ' + t.name + ' 恢复 ' + heal, u.side === 'p' ? 'me' : 'sys');
      }
    } else if (sk.t === 'buff') {
      const key = sk.buff === 'atk' ? 'atk' : 'def';
      u.buffs[key] = { t: 3, v: key === 'atk' ? .35 : .4 };
      floatText(key === 'atk' ? '攻击提升' : '护体真气', key === 'atk' ? '#ffd76a' : '#9ecfd8', 15, u.id);
      battleLog(u.name + ' 施展【' + sk.n + '】· ' + (key === 'atk' ? '攻势渐起' : '守势更稳'), u.side === 'p' ? 'me' : 'sys');
    } else {
      const t = resolveTarget(u, targetId);
      if (t) {
        const r = dealDamage(u, t, pw, { atkBuff: u.buffs.atk ? u.buffs.atk.v : 0, crit: .05 });
        showHit(t.id, r);
        if (u.side === 'p') u.rage = Math.min(100, (u.rage || 0) + 10);
        battleLog(u.name + ' 施展【' + sk.n + '】· ' + t.name + ' 受 ' + r.dmg + (r.crit ? ' 暴击' : '') + (r.guarded ? ' · 守势减半' : ''), u.side === 'p' ? 'me' : 'sys');
        if (sk.eff) {
          const eff = tryStatus(t, sk.eff);
          if (eff) {
            floatText(STATUS[eff].n, STATUS[eff].c, 14, t.id);
            battleLog(t.name + ' 陷入【' + STATUS[eff].n + '】', 'sys');
          }
        }
        if (t.hp <= 0) onUnitDown(t);
      }
    }
    updateBars();
    refreshTarget();
    if (checkEnd()) return;
    setTimeout(next, 480);
  }, 260);
}

function execItem(u, key, next) {
  const it = ITEMS[key];
  if (!it) { next(); return; }
  if (!hasItem(key)) {
    battleLog('囊中已无' + it.n, 'sys');
    updateBars();
    setTimeout(next, 420);
    return;
  }
  const t = u;
  if (it.use === 'hp') {
    const before = t.hp;
    t.hp = Math.min(t.maxHp, t.hp + Math.round(t.maxHp * .35));
    useItem(key);
    floatText('+' + (t.hp - before), '#8fe0bd', 18, t.id);
    battleLog(u.name + ' 服下' + it.n + ' · 气血 +' + (t.hp - before), 'me');
  } else if (it.use === 'mp') {
    const before = t.mp;
    t.mp = Math.min(t.maxMp, t.mp + Math.round(t.maxMp * .22));
    useItem(key);
    floatText('+' + (t.mp - before), '#8fc0f0', 18, t.id);
    battleLog(u.name + ' 服下' + it.n + ' · 法力 +' + (t.mp - before), 'me');
  } else {
    battleLog('此物战斗中无用', 'sys');
  }
  updateBars();
  save();
  setTimeout(next, 520);
}

/* 捕捉：等级门槛 + 气血概率修正 + 每次消耗法力，失败也扣 */
function execCapture(u, targetId, next) {
  const e = getUnit(targetId) || currentEnemy();
  const chk = catchCheck(e);
  if (!chk.ok) { battleLog(chk.why, 'sys'); toast(chk.why); setTimeout(next, 500); return; }
  B.busy = true;
  u.mp = Math.max(0, u.mp - chk.cost);
  updateBars();
  save();
  battleLog(u.name + ' 结契 · 法力 -' + chk.cost, 'me');
  if (Math.random() < chk.chance) {
    const p = { mob: e.key || 'wolf', name: e.d.n, lv: Math.max(1, e.lv - 1), qual: +(rand(.95, 1.9)).toFixed(2), skills: [], exp: 0 };
    S.pets.push(p);
    if (S.petOn < 0) S.petOn = S.pets.length - 1;
    S.counts.catch = (S.counts.catch || 0) + 1;
    mainEvent('catch', p.mob);
    checkAch();
    B.over = true;
    B.phase = PHASE.END;
    e.alive = false;
    e.dead = true;
    save();
    renderHUD();
    updateBars();
    const box = document.createElement('div');
    box.className = 'result';
    box.innerHTML = '<div class="box"><div style="font-size:9px;letter-spacing:5px;color:#8fe0bd">CAPTURED</div>' +
      '<h3 style="font-size:23px">结契成功</h3><div class="line"></div>' +
      '<div style="font-size:13px;color:#f0e4cc">' + escapeHtml((MOBS[p.mob] ? MOBS[p.mob].n : p.name)) + '　资质 ' + p.qual.toFixed(2) + '</div>' +
      '<div class="mini" style="margin-top:8px">成功率 ' + Math.round(chk.chance * 100) + '% · 消耗法力 ' + chk.cost + '</div>' +
      '<div class="mini" style="margin-top:4px">已收入灵兽栏，可出战助你</div><div class="line"></div>' +
      '<button class="btn jade wide" id="capBtn">查看灵兽</button></div>';
    $('#battle').appendChild(box);
    box.querySelector('#capBtn').onclick = () => { box.remove(); returnFromBattle(); openSheet('pet'); };
  } else {
    toast('捕捉失败 · 妖兽挣脱（法力 -' + chk.cost + '）');
    battleLog(e.name + ' 挣脱了契约 · 法力 -' + chk.cost, 'sys');
    floatText('挣脱', '#f09a94', 15, e.id);
    B.busy = false;
    updateBars();
    save();
    setTimeout(next, 520);
  }
}

function execFlee(u, next) {
  const foes = B.enemies.filter(e => e.alive);
  if (!foes.length) { next(); return; }
  const avg = foes.reduce((s, e) => s + speedOf(e), 0) / foes.length;
  const chance = clamp(.45 + (u.spd - avg) * .02, .12, .9);
  if (Math.random() < chance) {
    B.over = true;
    B.phase = PHASE.END;
    S.hp = Math.max(1, u.hp);
    S.mp = u.mp;
    track('battle', { result: 'flee', title: B.cfg.title || '', scene: B.cfg.scene || S.scene, lv: S.lv });
    save();
    renderHUD();
    battleLog(u.name + ' 寻到空隙，脱身而去', 'me');
    sfx('win');
    const box = document.createElement('div');
    box.className = 'result';
    box.innerHTML = '<div class="box"><div style="font-size:9px;letter-spacing:5px;color:#c9a15c">ESCAPED</div>' +
      '<h3 style="font-size:23px">已脱身</h3><div class="line"></div>' +
      '<div class="mini">风从背后过去。这一趟没有赢，也没有输。</div><div class="line"></div>' +
      '<button class="btn wide" id="fleeBtn">回去</button></div>';
    $('#battle').appendChild(box);
    box.querySelector('#fleeBtn').onclick = () => { box.remove(); returnFromBattle(); };
  } else {
    battleLog('被拦住了，没能走脱', 'sys');
    floatText('未脱身', '#f09a94', 15, u.id);
    sfx('hurt');
    updateBars();
    setTimeout(next, 560);
  }
}

/* ================= 伤害、状态与倒下 ================= */
function dealDamage(src, dst, pw, opts) {
  opts = opts || {};
  let base = (src.atk || 0) * pw - (dst.def || 0) * .55;
  base *= rand(.92, 1.08);
  if (opts.atkBuff) base *= 1 + opts.atkBuff;
  if (dst.buffs && dst.buffs.freeze) base *= 1.15;
  if (dst.buffs && dst.buffs.armor) base *= 1.3;
  const db = dst.buffs && (dst.buffs.def || dst.buffs.defBuff);
  if (db) base /= 1 + db.v;
  base = Math.max(1, base);
  const crit = Math.random() < (src.crit || .08) + (opts.crit || 0);
  if (crit) base *= 1.85;
  base = Math.round(base);
  let guarded = false;
  if (dst.defending) {
    base = Math.max(1, Math.ceil(base * DEFEND_REDUCE));
    guarded = true;
  }
  if (dst.buffs && dst.buffs.shield) {
    const s = dst.buffs.shield;
    const sv = s.v || 0;
    if (sv >= base) { s.v = sv - base; base = 0; }
    else { base -= sv; delete dst.buffs.shield; }
  }
  dst.hp = Math.max(0, (dst.hp || 0) - base);
  if (dst.side === 'p' && dst.rage != null) {
    dst.rage = Math.min(100, dst.rage + Math.min(25, Math.max(4, Math.round(base * .4))));
  }
  return { dmg: base, crit: crit, guarded: guarded };
}

function tryStatus(tgt, eff) {
  if (!tgt || !eff || !STATUS[eff]) return null;
  const chance = STATUS_CHANCE[eff] == null ? .5 : STATUS_CHANCE[eff];
  if (Math.random() > chance) return null;
  const turns = STATUS_TURN[eff] || 2;
  const cur = tgt.buffs[eff];
  tgt.buffs[eff] = {
    t: Math.max(cur ? cur.t : 0, turns),
    v: eff === 'armor' ? .3 : eff === 'freeze' ? .2 : .05
  };
  return eff;
}

function showHit(unitId, r) {
  const el = unitEl(unitId);
  if (el) {
    el.classList.add('hit');
    setTimeout(() => el.classList.remove('hit'), 340);
  }
  if (r.dmg > 0) {
    floatText((r.crit ? '暴击 ' : '') + r.dmg + (r.guarded ? ' 守' : ''), r.crit ? '#ffd76a' : (r.guarded ? '#9ecfd8' : '#ffe9d0'), r.crit ? 26 : 19, unitId);
    sfx(r.crit ? 'crit' : 'hit');
    if (r.crit) {
      const d = document.createElement('div');
      d.className = 'banner sm';
      d.style.top = '24%';
      d.innerHTML = '<div class="bt" style="font-size:20px;letter-spacing:6px;color:#ffd76a">暴　击</div>';
      const host = $('#battle');
      if (host) { host.appendChild(d); setTimeout(() => d.remove(), 700); }
    }
  } else {
    floatText('护盾', '#a8e6d0', 15, unitId);
  }
}

function onUnitDown(u) {
  if (!u || !u.alive) return;
  u.alive = false;
  if (u.side === 'e') u.dead = true;
  battleLog(u.name + ' 倒下了', 'sys');
  const el = unitEl(u.id);
  if (el) el.classList.add('dead');
  if (u.kind === 'pet') {
    const pe = $('#petSide');
    if (pe) pe.classList.add('dead');
  }
}

/* ================= 回合末与胜负 ================= */
function endRound() {
  if (!B || B.over) return;
  B.phase = PHASE.TICK;
  B.actId = null;
  B.busy = true;
  renderOrder();
  renderCommandPanel();
  setHint('回合末 · 状态结算');
  battleLog('—— 状态结算 ——', 'sys');
  const list = B.units.filter(u => u.alive);
  tickStep(list, 0);
}

function tickStep(list, i) {
  if (!B || B.over) return;
  const bt = B;
  if (i >= list.length) {
    B.phase = PHASE.CHECK;
    if (checkEnd()) return;
    B.round++;
    save();
    setHint('第 ' + B.round + ' 回合');
    setTimeout(() => { if (B === bt && !B.over) beginRound(); }, 480);
    return;
  }
  const u = list[i];
  if (!u || !u.alive) { tickStep(list, i + 1); return; }
  const notes = [];
  ['poison', 'burn', 'bleed'].forEach(k => {
    const b = u.buffs[k];
    if (!b) return;
    const rate = k === 'poison' ? .045 : k === 'burn' ? .055 : .05;
    const dmg = Math.max(6, Math.round(u.maxHp * rate));
    u.hp = Math.max(0, u.hp - dmg);
    floatText(STATUS[k].n + ' ' + dmg, STATUS[k].c, 15, u.id);
    notes.push(STATUS[k].n + ' ' + dmg);
    if (u.hp <= 0) onUnitDown(u);
  });
  const rg = u.buffs.regen;
  if (rg && u.hp > 0) {
    const heal = Math.max(4, Math.round(u.maxHp * (rg.v || .06)));
    u.hp = Math.min(u.maxHp, u.hp + heal);
    floatText('+' + heal, '#8fe0bd', 15, u.id);
    notes.push('再生 +' + heal);
  }
  Object.keys(u.buffs).forEach(k => {
    const b = u.buffs[k];
    if (!b) return;
    b.t--;
    if (b.t <= 0) {
      delete u.buffs[k];
      if (STATUS[k]) notes.push(STATUS[k].n + '消退');
    }
  });
  if (notes.length) battleLog(u.name + ' · ' + notes.join(' / '), 'sys');
  updateBars();
  if (checkEnd()) return;
  setTimeout(() => { if (B === bt) tickStep(list, i + 1); }, notes.length ? 380 : 90);
}

function checkEnd() {
  if (!B || B.over) return true;
  if (!B.enemies.some(e => e.alive && e.hp > 0)) {
    if (B.wave < B.cfg.waves.length - 1) { nextWave(); return true; }
    winBattle();
    return true;
  }
  if (!B.hero || !B.hero.alive || B.hero.hp <= 0) {
    loseBattle();
    return true;
  }
  return false;
}

function nextWave() {
  if (!B) return;
  B.busy = true;
  B.wave++;
  B.units = B.units.filter(u => u.side !== 'e');
  spawnWave();
  B.cmds = {};
  B.actId = null;
  B.round++;
  renderEnemies();
  updateBars();
  renderOrder();
  renderCommandPanel();
  banner('第 ' + (B.wave + 1) + ' 波');
  battleLog('新的敌人出现了', 'sys');
  const wt = $('#waveTxt');
  if (wt && B.cfg.waves.length > 1) wt.textContent = '第 ' + (B.wave + 1) + '/' + B.cfg.waves.length + ' 波';
  const bt = B;
  setTimeout(() => {
    if (B === bt && !B.over) { B.busy = false; beginRound(); }
  }, 900);
}

/* ================= 援手追击 ================= */
function allyFollowUp(cb) {
  const list = S.party || [];
  if (!list.length) { cb(); return; }
  let i = 0;
  const bt = B;
  const step = () => {
    if (B !== bt || B.over) return;
    const alive = B.enemies.filter(e => e.alive);
    if (!alive.length || i >= list.length) { cb(); return; }
    const p = list[i];
    const t = alive[Math.floor(Math.random() * alive.length)];
    const el = $('#allies') && $('#allies').children[i];
    if (el) {
      el.classList.add('atk');
      setTimeout(() => el.classList.remove('atk'), 320);
    }
    const dmg = Math.max(3, Math.round(B.hero.atk * (.16 + Math.random() * .08) + S.lv * 1.1));
    t.hp = Math.max(0, t.hp - dmg);
    floatText(String(dmg), '#dfe6d6', 13, t.id);
    const nm = p.id ? (L('characters.' + p.id + '.name', p.n || '') || p.n || '援手') : (p.n || '援手');
    battleLog(nm + ' 助战 · ' + dmg, 'sys');
    if (t.hp <= 0) onUnitDown(t);
    updateBars();
    i++;
    if (checkEnd()) return;
    setTimeout(step, 260);
  };
  step();
}

/* ================= 自动与兼容入口 ================= */
function chooseHeroAutoCommand() {
  const h = B && B.hero;
  if (!h) return { type: 'attack', targetId: currentEnemyId() };
  if (h.buffs.seal) return { type: 'attack', targetId: currentEnemyId() };
  const sk = h.skills || [];
  if (h.hp / h.maxHp < .45) {
    const hi = sk.findIndex(s => s.t === 'heal' && h.mp >= (s.mp || 0));
    if (hi >= 0) return { type: 'skill', skillIndex: hi, targetId: 'hero' };
  }
  if (h.hp / h.maxHp < .7) {
    const bi = sk.findIndex(s => s.t === 'buff' && h.mp >= (s.mp || 0) && !h.buffs[s.buff === 'atk' ? 'atk' : 'def']);
    if (bi >= 0 && Math.random() < .5) return { type: 'skill', skillIndex: bi, targetId: 'hero' };
  }
  let best = -1, bestPw = 0;
  sk.forEach((s, i) => {
    if (s.t !== 'atk') return;
    if (h.mp < (s.mp || 0)) return;
    const pw = s.pw || 1;
    if (pw > bestPw) { bestPw = pw; best = i; }
  });
  if (best >= 0) return { type: 'skill', skillIndex: best, targetId: currentEnemyId() };
  return { type: 'attack', targetId: currentEnemyId() };
}

function choosePetCommand() {
  const p = B && B.pet;
  if (!p || !p.alive) return null;
  const sk = (p.skills || []).filter(s => s.t !== 'heal');
  const atkSkills = sk.filter(s => s.t === 'atk');
  if (p.hp / p.maxHp < .3) {
    const buff = sk.find(s => s.t === 'buff');
    if (buff) return { type: 'skill', skill: buff, targetId: 'pet' };
  }
  if (atkSkills.length && Math.random() < .65) {
    const s = atkSkills[Math.floor(Math.random() * atkSkills.length)];
    return { type: 'skill', skill: s, targetId: currentEnemyId() };
  }
  return { type: 'attack', targetId: currentEnemyId() };
}

function chooseEnemyCommand(e) {
  if (!e || !e.alive) return null;
  const hpR = e.hp / e.maxHp;
  if (hpR < .28 && e.ai !== 'aggr' && Math.random() < .45) return { type: 'defend' };
  if (e.ai === 'turtle' && hpR < .5 && Math.random() < .3) return { type: 'defend' };
  const all = (e.d.skills || [{ n: '攻击', pw: 1.2, t: 'atk' }]);
  const atks = all.filter(s => s.t !== 'heal' && s.t !== 'buff');
  const pool = atks.length ? atks : [{ n: '攻击', pw: 1.2, t: 'atk' }];
  const heavy = pool.slice().sort((a, b) => (b.pw || 0) - (a.pw || 0))[0];
  const quick = pool.slice().sort((a, b) => (a.pw || 0) - (b.pw || 0))[0];
  const buff = all.find(s => s.t === 'buff');
  const heal = all.find(s => s.t === 'heal');
  const hero = B.hero;
  const heroR = hero && hero.maxHp ? hero.hp / hero.maxHp : 0;
  let sk = null;
  if (!e.buffs.seal) {
    if (e.ai === 'aggr') sk = Math.random() < .75 ? heavy : quick;
    else if (e.ai === 'turtle') {
      if (!e.buffs.def && hpR > .55) sk = buff || quick;
      else if (hpR < .4 && heal) sk = heal;
      else sk = Math.random() < .55 ? heavy : quick;
    } else if (e.ai === 'hex') {
      if (heroR < .55 && hero && !hero.buffs.poison) sk = all.find(s => s.eff === 'poison') || heavy;
      else if (hpR < .5 && heal && Math.random() < .55) sk = heal;
      else sk = Math.random() < .6 ? quick : heavy;
    } else if (e.ai === 'burst') {
      if (hpR < .35) sk = heavy;
      else if (!e.buffs.def && Math.random() < .5) sk = buff || quick;
      else sk = quick;
    } else if (e.ai === 'counter') {
      if (hero && hero.lastAct === 'skill' && hpR > .45) sk = buff || heavy;
      else sk = Math.random() < .6 ? heavy : quick;
    } else if (e.ai === 'control') {
      if (hero && !hero.buffs.stun && !hero.buffs.seal) sk = all.find(s => s.eff === 'stun') || all.find(s => s.eff === 'seal') || quick;
      else sk = heavy;
    } else {
      sk = pick(all);
    }
  }
  if (!sk) sk = pool[0];
  if (sk.t === 'heal') {
    const hurt = aliveOf('e').filter(x => x.hp / x.maxHp < .7).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (!hurt) return { type: 'attack', targetId: enemyTargetId(e) };
    return { type: 'skill', skill: sk, targetId: hurt.id };
  }
  if (sk.t === 'buff') return { type: 'skill', skill: sk, targetId: e.id };
  return { type: 'skill', skill: sk, targetId: enemyTargetId(e) };
}

function enemyTargetId(e) {
  const foes = B.units.filter(u => u.side === 'p' && u.alive);
  if (!foes.length) return null;
  if (e && e.ai === 'aggr') {
    return foes.slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0].id;
  }
  if (e && e.ai === 'control' && B.hero && B.hero.alive) return 'hero';
  if (B.hero && B.hero.alive && Math.random() < .72) return 'hero';
  return foes[Math.floor(Math.random() * foes.length)].id;
}

function autoTick() {
  if (!B || !B.auto || B.over) return;
  if (B.phase !== PHASE.CMD || B.busy) return;
  B.busy = true;
  B.cmds.hero = chooseHeroAutoCommand();
  if (B.cmds.hero && B.cmds.hero.type === 'defend') B.hero.defending = true;
  if (B.pet && B.pet.alive && !B.cmds.pet) B.cmds.pet = choosePetCommand();
  renderOrder();
  renderCommandPanel();
  const bt = B;
  setTimeout(() => { if (B === bt && !B.over) startResolve(); }, 320);
}

/* ================= 奖励与收尾 ================= */
function gainRewards(rw) {
  if (!rw) return [];
  const out = [];
  if (rw.exp) { addExp(rw.exp); out.push('修为 +' + rw.exp); }
  if (rw.gold) { S.gold += rw.gold; out.push('银两 +' + rw.gold); }
  if (rw.jade) { S.jade += rw.jade; out.push('仙玉 +' + rw.jade); }
  if (rw.items) for (const k in rw.items) { addItem(k, rw.items[k]); out.push(ITEMS[k].n + ' ×' + rw.items[k]); }
  return out;
}

function winBattle() {
  if (!B || B.over) return;
  B.over = true;
  B.phase = PHASE.END;
  sfx('win');
  const cfg = B.cfg;
  const stw = stats();
  const h = B.hero;
  S.hp = Math.min(stw.hp, Math.max(1, h.hp) + Math.round(stw.hp * .22));
  S.mp = Math.min(stw.mp, h.mp + Math.round(stw.mp * .2));
  const lines = gainRewards(cfg.rw || {});
  if (cfg.onWin) try { cfg.onWin(); } catch (e) { console.error(e); }
  S.wins = (S.wins || 0) + 1;
  track('battle', { result: 'win', title: cfg.title || '', scene: cfg.scene || S.scene, lv: S.lv });
  checkAch();
  save();
  renderHUD();
  battleLog('战斗胜利', 'me');
  const next = cfg.next || null;
  const box = document.createElement('div');
  box.className = 'result';
  box.innerHTML = '<div class="box"><div style="font-size:9px;letter-spacing:5px;color:#c9a15c">VICTORY</div>' +
    '<h3>战斗胜利</h3><div class="line"></div>' +
    (lines.length ? '<div class="rw">' + lines.map(l => '<span>' + escapeHtml(l) + '</span>').join('') + '</div>' : '<div class="mini">无掉落</div>') +
    '<div class="line"></div>' +
    '<button class="btn gold wide" id="resBtn">' + (next ? '接着来' : '回去') + '</button></div>';
  $('#battle').appendChild(box);
  box.querySelector('#resBtn').onclick = () => {
    box.remove();
    if (next) { $('#battle').classList.add('hidden'); next(); }
    else returnFromBattle();
  };
}

function loseBattle() {
  if (!B || B.over) return;
  B.over = true;
  B.phase = PHASE.END;
  sfx('lose');
  S.lose = (S.lose || 0) + 1;
  track('battle', { result: 'lose', title: B.cfg.title || '', scene: B.cfg.scene || S.scene, lv: S.lv });
  if (B.cfg.onLose) try { B.cfg.onLose(); } catch (e) { console.error(e); }
  S.hp = Math.max(1, Math.round(stats().hp * .3));
  save();
  renderHUD();
  battleLog('力有不逮', 'sys');
  const box = document.createElement('div');
  box.className = 'result';
  box.innerHTML = '<div class="box"><div style="font-size:9px;letter-spacing:5px;color:#c9584c">DEFEAT</div>' +
    '<h3 style="color:#f0cfc0">力有不逮</h3><div class="line"></div>' +
    '<div class="mini">你被击退。醒来时，天已经黑了一半。\n回镇上歇一歇，或者再走一趟。</div><div class="line"></div>' +
    '<button class="btn wide" id="loseBtn">回去</button></div>';
  $('#battle').appendChild(box);
  box.querySelector('#loseBtn').onclick = () => { box.remove(); returnFromBattle(); };
}

function returnFromBattle() {
  $('#battle').classList.add('hidden');
  B = null;
  setGC(null);
  W.paused = false;
  auSetMood(S.ended && S.epi !== 1 ? 'ending' : (SCENE_MOOD[S.scene] || 'town'));
  save();
  renderHUD();
  if (S.pendingEnding) { S.pendingEnding = false; save(); setTimeout(showEnding, 450); }
  if (W.sc) { updateQuest(); drawMini(); }
  renderTutorial();
}

/* ================= 兼容入口 ================= */
function playerAct(ski) {
  if (!canAct()) return;
  if (ski < 0) queueHero({ type: 'attack', targetId: currentEnemyId() });
  else queueHero({ type: 'skill', skillIndex: ski, targetId: currentEnemyId() });
}

function tryCatch() {
  if (!canAct()) return;
  const e = currentEnemy();
  if (!e) { toast('没有可捕捉的目标'); return; }
  const hint = captureHint(e);
  if (hint) { toast(hint); return; }
  queueHero({ type: 'capture', targetId: e.id });
}

function checkWin() { return checkEnd(); }

function enemyTurn() { if (B && B.phase === PHASE.CMD) autoTick(); }

function petAct(cb) { if (cb) cb(); }

function allyAct(cb) { allyFollowUp(cb); }

function refreshSkillState() { renderCommandPanel(); }

export {
  B, PHASE, allyAct, allyFollowUp, autoTick, banner, beginRound, buffIcons, buffMult,
  canAct, captureHint, checkEnd, checkWin, chooseEnemyCommand, chooseHeroAutoCommand,
  choosePetCommand, computeOrder, currentEnemy, currentEnemyId, dealDamage, endRound,
  enemyTurn, execCapture, execCommand, execSkill, floatText, gainRewards, getUnit,
  loseBattle, mkEnemy, nextWave, petAct, playerAct, queueHero, refreshSkillState,
  renderBattleShell, renderCommandPanel, renderEnemies, renderField, renderOrder,
  resolveNext, returnFromBattle, showHit, spawnWave, startBattle, startResolve,
  tickStep, tryCatch, tryStatus, updateBars, winBattle
};
