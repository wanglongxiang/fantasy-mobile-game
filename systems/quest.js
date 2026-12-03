/* 山河九渡 · 主线、任务追踪与夜巡 */
import { save } from '../core/save.js';
import { sceneById } from '../core/scene.js';
import { S } from '../core/state.js';
import { track } from '../core/track.js';
import { $, pick, ri } from '../core/util.js';
import { L } from '../data/lore/index.js';
import { CHAPTER_COUNT, chapterOf, MAIN } from '../data/main.js';
import { MOBS } from '../data/mobs.js';
import { SIDE_QUESTS } from '../data/quests.js';
import { recordKill } from '../services/battle.js';
import { renderHUD } from '../ui/hud.js';
import { openSheet } from '../ui/sheet.js';
import { modal, toast } from '../ui/toast.js';
import { checkAch } from './achievements.js';
import { B, returnFromBattle, startBattle } from './battle.js';
import { sideEvent, sideState } from './npc.js';
import { addExp, addItem, battleExp, expGap } from './progression.js';
import { W, moveToPoint, travelTo } from './world.js';

/* ================= 主线 / 任务追踪 ================= */
function currentQuest() {
  const m = MAIN[S.main.idx];
  if (!m) {
    if (S.epi === 1) return { tag: L('meta.epilogue.title', '后记'), name: L('meta.epilogue.title', '后记'), desc: L('meta.epilogue.body', ''), pct: 0, m: null, sc: 'town', who: 'master', epi: 1 };
    if (S.epi === 2) return { tag: '后记', name: '山高水长', desc: '主线已了。挑战里还有旧人，随时可再会。', pct: 100, m: null, ended: true };
    return { tag: '终章', name: '山高水长', desc: '剩下的路，自己走。', pct: 100, m: null, ended: true };
  }
  const chapter = chapterOf(S.main.idx);
  const tag = '第' + m.ch + '章' + (chapter ? ' · ' + chapter.n : '');
  if (S.main.ready && m.turn) {
    const sc = sceneById(m.turnSc || m.sc);
    const npc = (sc.npcs || []).find(n => n.id === m.turn);
    return { tag: tag + ' · 差事已了', name: m.n, desc: '回去找' + (npc ? npc.n : '人') + '。', pct: 100, m, sc: sc.id, who: m.turn, ready: true };
  }
  const done = Math.min(m.need, S.main.prog || 0);
  return { tag: tag, name: m.n, desc: m.d, pct: done / m.need * 100, m, sc: m.sc, who: m.guide || m.who };
}
function questTarget() {
  const q = currentQuest(); if (!q.m) return null;
  const sc = sceneById(q.sc);
  if (q.who) { const n = (sc.npcs || []).find(x => x.id === q.who); if (n) return n }
  if (q.m.k === 'kill' && W.sc && W.sc.id === sc.id) {
    let best = null, bd = 1e9;
    W.mobs.forEach(m => { if (m.dead) return; const d = Math.hypot(m.x - W.px, m.y - W.py); if (d < bd) { bd = d; best = m } });
    if (best) return best;
  }
  return { x: sc.spawn.x, y: sc.spawn.y };
}
function updateQuest() {
  const q = currentQuest();
  $('#qTag').textContent = q.tag;
  $('#qLoc').textContent = sceneById(q.sc || S.scene).n;
  $('#qName').textContent = q.name;
  $('#qDesc').textContent = q.desc;
  $('#qBar').style.width = Math.min(100, q.pct) + '%';
  const go = $('#qGo');
  if (go) go.textContent = q.epi === 1 ? '前 往' : (q.ended ? '回 顾' : '前 往');
  Object.keys(W.npcEls).forEach(id => {
    const el = W.npcEls[id];
    const sideReady = SIDE_QUESTS.some(qq => {
      const st = sideState(qq.id);
      return qq.scene === S.scene && qq.npc === id && (st.st === 0 || (st.st === 1 && st.prog >= qq.need));
    });
    el.classList.toggle('q', (S.scene === q.sc && q.who === id) || sideReady);
  });
  const mt = questTarget();
  (W.mobs || []).forEach(m => { if (m.el) m.el.classList.toggle('q', !!mt && m === mt && !m.dead) });
}
function goQuest() {
  const q = currentQuest();
  if (!q.m) {
    if (q.epi === 1) {
      const sc = sceneById('town');
      const npc = (sc.npcs || []).find(n => n.id === 'master');
      if (S.scene !== 'town') { travelTo('town', npc.x + 42, npc.y + 42); toast('往 骊珠洞天 去') }
      else moveToPoint(npc.x + 22, npc.y + 22);
      return;
    }
    if (S.ended) { showEnding(); return }
    openSheet('daily'); return;
  }
  if (S.scene !== q.sc) {
    const sc = sceneById(q.sc);
    const t = (sc.npcs || []).find(n => n.id === q.who) || sc.spawn;
    travelTo(sc.id, t.x + 42, t.y + 42);
    toast('往 ' + sc.n + ' 去');
    return;
  }
  if (q.m.k === 'boss') { startFinalBattle(); return }
  const t = questTarget();
  if (t) moveToPoint(t.x + 22, t.y + 22);
}
function startFinalBattle() {
  if (B) return;
  const m = MAIN[S.main.idx];
  if (!m || m.k !== 'boss' || !m.boss) return;
  const boss = MOBS[m.boss];
  const lv = m.bossLv || Math.max(1, S.lv + 2);
  startBattle({
    title: m.n, sub: boss ? boss.n : '', scene: m.sc,
    waves: [[{ key: m.boss, lv: lv }]],
    rw: { exp: battleExp(lv) * 6, gold: 600 + m.ch * 260, jade: m.ch >= 3 ? 30 : 10 },
    onWin: () => { mainEvent('boss', 'boss') }
  });
}
function mainEvent(type, val) {
  const m = MAIN[S.main.idx]; if (!m) return;
  if (type === 'talk' && S.main.ready && m.turn === val) { completeChapter(); return }
  if (m.k !== type) return;
  if (m.who && val !== m.who) return;
  if (type === 'kill' && m.sc && m.sc !== S.scene) return;
  S.main.prog = (S.main.prog || 0) + 1;
  if (S.main.prog >= m.need) {
    if (m.turn) {
      S.main.ready = true; save(); updateQuest();
      const sc = sceneById(m.turnSc || m.sc);
      const npc = (sc.npcs || []).find(n => n.id === m.turn);
      toast('差事了了。回去找' + (npc ? npc.n : '人'));
    } else completeChapter();
  } else { updateQuest(); save(); toast('记下了 · ' + S.main.prog + '/' + m.need); }
}
function completeChapter() {
  const m = MAIN[S.main.idx]; if (!m) return;
  const chapter = chapterOf(S.main.idx);
  const finished = chapter ? chapter.id : m.chapterId;
  S.main.idx++; S.main.prog = 0; S.main.ready = false;
  const nx = MAIN[S.main.idx];
  const chapterDone = !nx || nx.chapterId !== m.chapterId;
  const ended = S.main.idx >= MAIN.length;
  if (ended) { S.ended = true; S.epi = 0 }

  addExp(Math.round(30 + m.ch * 20));
  S.gold += 120 + m.ch * 60;
  if (chapterDone && chapter) {
    const target = chapter.levelBand && chapter.levelBand[1] ? chapter.levelBand[1] : S.lv;
    const gap = expGap(target, S.lv, S.exp);
    if (gap > 0) addExp(gap);
    S.gold += 260 + m.ch * 180;
    if (m.ch >= 3) S.jade += 20;
    toast('第 ' + m.ch + ' 章 · ' + chapter.n + ' · 完');
  }
  track('chapter', { ch: m.ch, ended: ended, mainIdx: S.main.idx, chapter: finished });
  checkAch();
  save(); renderHUD(); updateQuest();

  setTimeout(() => {
    if (ended) {
      if (B) { S.pendingEnding = true; save() }
      else showEnding();
      return;
    }
    if (chapterDone && chapter) {
      const nextChapter = chapterOf(S.main.idx);
      modal('第' + m.ch + '章 · ' + chapter.n, m.story + '\n\n' + chapter.endStory +
        (nextChapter ? '\n\n下一章 · ' + nextChapter.n + '\n' + chapter.nextHook : ''),
        [{ t: '继续走', gold: 1 }]);
      return;
    }
    modal(m.n, m.story + '\n\n' + (nx ? '下一件事 · ' + nx.n + '\n' + nx.hook : '山高水长，路还长。'), [{ t: '继续走', gold: 1 }]);
  }, 480);
}
/* 终章：主线三章走完后的收尾 */
function showEnding() {
  const old = document.getElementById('ending'); if (old) old.remove();
  const box = document.createElement('div');
  box.id = 'ending';
  box.innerHTML = '<div class="ebox">' +
    '<div class="et">' + L('meta.ending.title', '山河九渡') + '</div><div class="es">' + L('meta.ending.subtitle', '') + '</div>' +
    '<div class="eline"></div>' +
    '<div class="etxt">' + L('meta.ending.body', '') + '</div>' +
    '<div class="estat">' +
    '<div><b>' + CHAPTER_COUNT + '</b><span>' + L('meta.ending.statsChapter', '章回') + '</span></div>' +
    '<div><b>Lv.' + S.lv + '</b><span>' + L('meta.ending.statsLevel', '境界') + '</span></div>' +
    '<div><b>' + S.pets.length + '</b><span>' + L('meta.ending.statsPet', '结契') + '</span></div>' +
    '</div>' +
    '<div class="ebtns"><button class="btn gold" id="endGo">' + L('meta.ending.buttonEnd', '收剑') + '</button><button class="btn dim" id="endStay">' + L('meta.ending.buttonStay', '再看看山河') + '</button></div>' +
    '</div>';
  $('#app').appendChild(box);
  const close = (go) => {
    box.remove();
    if (S.epi !== 2) { S.epi = 1; save(); updateQuest() }
    if (go) {
      const sc = sceneById('town');
      const npc = (sc.npcs || []).find(n => n.id === 'master');
      if (S.scene === 'town') moveToPoint(npc.x + 22, npc.y + 22);
      else travelTo('town', npc.x + 42, npc.y + 42);
      toast('去街尾老槐树下，站一会儿');
    }
  };
  box.querySelector('#endGo').onclick = () => close(true);
  box.querySelector('#endStay').onclick = () => close(false);
}
function finishEpilogue() {
  if (S.epi !== 1) return;
  S.epi = 2; save(); updateQuest();
  setTimeout(() => {
    modal(L('meta.epilogue.doneTitle', '后记'), L('meta.epilogue.doneBody', ''), [{ t: '知道了', gold: 1 }, { t: '去擂台', fn: () => openSheet('arena') }]);
  }, 320);
}


function startWild(sceneId) {
  const sc = sceneById(sceneId);
  const keys = [];
  (sc.mobs || []).forEach(g => keys.push(g.key));
  if (!keys.length) return toast('这地方没有野物');
  const key = pick(keys);
  const lv = Math.min(30, Math.max(MOBS[key].lv, S.lv + ri(-1, 1)));
  startBattle({
    title: sc.n + ' · 野外', sub: '遇到 ' + MOBS[key].n, scene: sc.id, waves: [[{ key, lv }]], allowCatch: true,
    rw: {
      exp: battleExp(lv), gold: Math.round(45 + lv * 11),
      items: Math.random() < .4 ? { forge: 1 } : {}
    },
    onWin: () => {
      recordKill();
      mainEvent('kill', key);
      sideEvent('kill', key);
    }
  });
}
let GC = null;
function setGC(v) { GC = v }
function startGhost() {
  const m = MAIN[S.main.idx];
  const forQuest = !!(m && m.k === 'ghost' && !S.main.ready);
  if (S.counts.ghost >= 1 && !forQuest) return toast('今日已经走过一趟了。陈暖树的灯，夜里再点。');
  GC = { i: 0, max: 10, exp: 0, gold: 0 };
  ghostRound();
}
function ghostRound() {
  const i = GC.i, lv = Math.min(30, S.lv + Math.floor(i * .7));
  const key = (i % 4 === 3) ? 'ghostking' : 'ghost';
  startBattle({
    title: '夜巡 · ' + (i + 1) + '/10', sub: L('characters.ghost.name', '陈暖树') + '提灯 · ' + MOBS[key].n, scene: 'ruins',
    waves: [[{ key, lv }]],
    rw: { exp: battleExp(lv), gold: Math.round(55 + lv * 14) },
    onWin: () => {
      GC.i++;
      if (GC.i >= 1) S.counts.ghost = Math.max(1, S.counts.ghost);
      if (GC.i >= GC.max) {
        S.counts.ghost = (S.counts.ghost || 0) + 1;
        S.gold += 500; addItem('book', 1); addItem('wash', 1);
        toast('十轮走完 · 陈暖树把灯收了');
        mainEvent('ghost', 'ghost');
      }
    },
    next: () => {
      if (GC.i >= GC.max) { returnFromBattle(); return }
      setTimeout(ghostRound, 260);
    }
  });
}

export {
  GC, completeChapter, currentQuest, finishEpilogue, ghostRound, goQuest, mainEvent, questTarget, setGC,
  showEnding, startFinalBattle, startGhost, startWild, updateQuest
};
