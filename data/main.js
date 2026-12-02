/* 山河九渡 · 主线三章。全部文案由 data/lore 提供，这里只保留 id、类型与数值。 */
import { L } from './lore/index.js';

function step(chapterId, id, data) {
  const o = Object.assign({ id: id, chapterId: chapterId, ch: Number(chapterId.slice(-2)) }, data);
  Object.defineProperties(o, {
    n: { get() { return L('chapters.' + chapterId + '.steps.' + id + '.name', id); }, enumerable: true },
    d: { get() { return L('chapters.' + chapterId + '.steps.' + id + '.desc', ''); }, enumerable: true },
    hook: { get() { return L('chapters.' + chapterId + '.steps.' + id + '.hook', ''); }, enumerable: true },
    story: { get() { return L('chapters.' + chapterId + '.steps.' + id + '.story', ''); }, enumerable: true }
  });
  return o;
}

const MAIN = [
  step('main_01', 'main_01_s1', { k: 'talk', who: 'master', sc: 'town', need: 1 }),
  step('main_01', 'main_01_s2', { k: 'kill', sc: 'bamboo', need: 3 }),
  step('main_01', 'main_01_s3', { k: 'talk', who: 'ningyao', sc: 'luoyan', need: 1 }),
  step('main_01', 'main_01_s4', { k: 'duel', who: 'xielin', sc: 'snow', need: 1 }),
  step('main_01', 'main_01_s5', { k: 'boss', sc: 'demon', need: 1, boss: 'ape', bossLv: 12 }),
  step('main_01', 'main_01_s6', { k: 'talk', who: 'master', sc: 'town', need: 1 }),

  step('main_02', 'main_02_s1', { k: 'talk', who: 'dungeon', sc: 'town', need: 1 }),
  step('main_02', 'main_02_s2', { k: 'talk', who: 'ningyao', sc: 'luoyan', need: 1 }),
  step('main_02', 'main_02_s3', { k: 'kill', sc: 'desert', need: 3 }),
  step('main_02', 'main_02_s4', { k: 'talk', who: 'li2_snow', sc: 'snow', need: 1 }),
  step('main_02', 'main_02_s5', { k: 'boss', sc: 'snow', need: 1, boss: 'oldsword', bossLv: 18 }),
  step('main_02', 'main_02_s6', { k: 'talk', who: 'aliang', sc: 'ferry', need: 1 }),
  step('main_02', 'main_02_s7', { k: 'boss', sc: 'shoal', need: 1, boss: 'jianqi', bossLv: 22 }),

  step('main_03', 'main_03_s1', { k: 'talk', who: 'aliang', sc: 'ferry', need: 1 }),
  step('main_03', 'main_03_s2', { k: 'kill', sc: 'ruins', need: 3 }),
  step('main_03', 'main_03_s3', { k: 'boss', sc: 'ruins', need: 1, boss: 'suishan', bossLv: 26 }),
  step('main_03', 'main_03_s4', { k: 'talk', who: 'lihua', sc: 'ruins', need: 1 }),
  step('main_03', 'main_03_s5', { k: 'duel', who: 'li2_ruins', sc: 'ruins', need: 1 }),
  step('main_03', 'main_03_s6', { k: 'boss', sc: 'ruins', need: 1, boss: 'baize', bossLv: 30 })
];

function chapter(id) {
  const o = { id: id, ch: Number(id.slice(-2)) };
  Object.defineProperties(o, {
    n: { get() { return L('chapters.' + id + '.title', id); }, enumerable: true },
    summary: { get() { return L('chapters.' + id + '.summary', ''); }, enumerable: true },
    endStory: { get() { return L('chapters.' + id + '.endStory', ''); }, enumerable: true },
    nextHook: { get() { return L('chapters.' + id + '.nextHook', ''); }, enumerable: true },
    levelBand: { get() { return L('chapters.' + id + '.levelBand', [1, 30]); }, enumerable: true }
  });
  return o;
}

const CHAPTERS = [chapter('main_01'), chapter('main_02'), chapter('main_03')];

const CHAPTER_STARTS = {};
MAIN.forEach((m, i) => {
  if (CHAPTER_STARTS[m.chapterId] === undefined) CHAPTER_STARTS[m.chapterId] = i;
});

const CHAPTER_COUNT = CHAPTERS.length;

function chapterOf(idx) {
  const m = MAIN[idx];
  if (!m) return null;
  return CHAPTERS.find(c => c.id === m.chapterId) || null;
}

function stepsOf(chapterId) {
  return MAIN.filter(m => m.chapterId === chapterId);
}

export { CHAPTER_COUNT, CHAPTER_STARTS, CHAPTERS, MAIN, chapterOf, stepsOf };
