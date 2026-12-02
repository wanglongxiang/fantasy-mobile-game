/* 山河九渡 · 门派静态数据。中文名与描述全部由 data/lore 提供。 */
import { A, L, SECT_ALIAS } from './lore/index.js';

const SECT_BASE = {
  fengxuemiao: { color: '#7fb6d8', base: { hp: 250, mp: 80, atk: 36, def: 18, spd: 23, crit: .13 } },
  guanhushuyuan: { color: '#7fd8b0', base: { hp: 290, mp: 130, atk: 26, def: 21, spd: 19, crit: .08 } },
  baiyujing: { color: '#b79ae8', base: { hp: 235, mp: 150, atk: 40, def: 14, spd: 20, crit: .11 } },
  luoposhan: { color: '#e8a06a', base: { hp: 305, mp: 95, atk: 32, def: 21, spd: 21, crit: .12 } }
};

function skill(id, data) {
  const o = Object.assign({ id: id }, data);
  Object.defineProperties(o, {
    n: { get() { return L('skills.' + id + '.name', id); }, enumerable: true },
    i: { get() { return L('skills.' + id + '.icon', '武'); }, enumerable: true },
    d: { get() { return L('skills.' + id + '.desc', id); }, enumerable: true }
  });
  return o;
}

function sect(id, data) {
  const o = Object.assign({ id: id }, data);
  Object.defineProperties(o, {
    name: { get() { return L('sects.' + id + '.name', id); }, enumerable: true },
    desc: { get() { return L('sects.' + id + '.desc', ''); }, enumerable: true },
    art: { get() { return A('sect.' + id + '.portrait'); }, enumerable: true }
  });
  return o;
}

const SECTS = {
  fengxuemiao: sect('fengxuemiao', {
    ...SECT_BASE.fengxuemiao,
    skills: [
      skill('fx_chunfeng', { mp: 8, pw: 1.55, t: 'atk' }),
      skill('fx_shibating', { mp: 14, pw: 1.15, t: 'atk', eff: 'bleed' }),
      skill('fx_pishan', { mp: 22, pw: 2.35, t: 'atk' }),
      skill('fx_shoujian', { mp: 18, t: 'buff', buff: 'atk' })
    ]
  }),
  guanhushuyuan: sect('guanhushuyuan', {
    ...SECT_BASE.guanhushuyuan,
    skills: [
      skill('gh_haoqi', { mp: 10, pw: 1.15, t: 'atk' }),
      skill('gh_chunyu', { mp: 16, t: 'heal', pw: 1.6 }),
      skill('gh_dushu', { mp: 24, pw: 1.35, t: 'atk', eff: 'stun' }),
      skill('gh_dingfeng', { mp: 20, t: 'buff', buff: 'def' })
    ]
  }),
  baiyujing: sect('baiyujing', {
    ...SECT_BASE.baiyujing,
    skills: [
      skill('by_lei', { mp: 9, pw: 1.6, t: 'atk' }),
      skill('by_bing', { mp: 16, pw: 1.25, t: 'atk', eff: 'freeze' }),
      skill('by_huo', { mp: 20, pw: 1.15, t: 'atk', eff: 'burn' }),
      skill('by_wulei', { mp: 26, pw: 2.6, t: 'atk' })
    ]
  }),
  luoposhan: sect('luoposhan', {
    ...SECT_BASE.luoposhan,
    skills: [
      skill('lp_hanshan', { mp: 8, pw: 1.5, t: 'atk' }),
      skill('lp_zhuang', { mp: 16, t: 'buff', buff: 'atk' }),
      skill('lp_leigu', { mp: 18, pw: 1.9, t: 'atk', eff: 'armor' }),
      skill('lp_yijian', { mp: 25, pw: 2.5, t: 'atk' })
    ]
  })
};

// 旧 id 别名：只做读取，不进入创角列表，旧存档不会断链。
Object.keys(SECT_ALIAS).forEach(oldId => {
  Object.defineProperty(SECTS, oldId, { value: SECTS[SECT_ALIAS[oldId]], enumerable: false });
});

function canonicalSect(id) {
  if (SECTS[id] && !SECT_ALIAS[id]) return id;
  if (SECT_ALIAS[id]) return SECT_ALIAS[id];
  return 'luoposhan';
}

export { SECT_ALIAS, SECTS, canonicalSect };
