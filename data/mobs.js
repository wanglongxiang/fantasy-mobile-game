/* 山河九渡 · 妖兽静态数据。名称由 data/lore 提供，数值留在这里。 */
import { A, L } from './lore/index.js';

const ART = 'assets/art/';

const DEFS = {
  wolf: { art: ART + 'mob_wolf.jpg', lv: 3, hp: 180, atk: 18, def: 8, spd: 18, crit: .08, tint: '', pet: true,
    skills: [{ n: '撕咬', pw: 1.3, t: 'atk' }, { n: '低嚎', pw: .9, t: 'atk', eff: 'armor' }] },
  wolfred: { art: ART + 'mob_wolf.jpg', lv: 9, hp: 330, atk: 30, def: 12, spd: 22, crit: .1, tint: 'hue-rotate(-28deg) saturate(1.3)', pet: true,
    skills: [{ n: '带火扑咬', pw: 1.4, t: 'atk', eff: 'burn' }, { n: '疯扑', pw: 1.7, t: 'atk' }] },
  wolfsnow: { art: ART + 'mob_wolf.jpg', lv: 16, hp: 520, atk: 44, def: 18, spd: 24, crit: .12, tint: 'hue-rotate(150deg) saturate(.85) brightness(1.1)', pet: true,
    skills: [{ n: '霜口', pw: 1.4, t: 'atk', eff: 'freeze' }, { n: '雪里扑', pw: 1.9, t: 'atk' }] },
  ghost: { art: ART + 'mob_ghost.jpg', lv: 5, hp: 210, atk: 20, def: 6, spd: 20, crit: .09, tint: '', pet: true,
    skills: [{ n: '阴风', pw: 1.3, t: 'atk' }, { n: '摄魂', pw: 1.0, t: 'atk', eff: 'stun' }] },
  ghostking: { art: ART + 'mob_ghost.jpg', lv: 22, hp: 1500, atk: 62, def: 24, spd: 26, crit: .15, tint: 'hue-rotate(-90deg) saturate(1.4)', boss: true,
    skills: [{ n: '旧戟', pw: 1.7, t: 'atk' }, { n: '营火', pw: 1.35, t: 'atk', eff: 'burn' }, { n: '点名', pw: 2.1, t: 'atk', eff: 'stun' }] },
  snake: { art: ART + 'mob_snake.jpg', lv: 6, hp: 240, atk: 22, def: 9, spd: 21, crit: .1, tint: '', pet: true,
    skills: [{ n: '毒牙', pw: 1.2, t: 'atk', eff: 'poison' }, { n: '缠', pw: 1.5, t: 'atk', eff: 'stun' }] },
  stone: { art: ART + 'mob_stone.jpg', lv: 11, hp: 620, atk: 34, def: 26, spd: 10, crit: .05, tint: '', pet: true,
    skills: [{ n: '落石', pw: 1.6, t: 'atk' }, { n: '抱山', pw: 0, t: 'buff', buff: 'def' }] },
  fire: { art: ART + 'mob_fire.jpg', lv: 20, hp: 980, atk: 58, def: 20, spd: 19, crit: .12, tint: '', boss: true,
    skills: [{ n: '地火喷', pw: 1.6, t: 'atk', eff: 'burn' }, { n: '熔锤', pw: 2.0, t: 'atk' }] },
  fox: { art: ART + 'mob_fox.jpg', lv: 26, hp: 1800, atk: 76, def: 26, spd: 28, crit: .18, tint: '', boss: true, pet: true,
    skills: [{ n: '惑心', pw: 1.2, t: 'atk', eff: 'stun' }, { n: '狐火', pw: 1.9, t: 'atk', eff: 'burn' }, { n: '幻月', pw: 2.4, t: 'atk' }] },
  sea: { art: ART + 'mob_sea.jpg', lv: 19, hp: 700, atk: 48, def: 18, spd: 23, crit: .12, tint: '', pet: true,
    skills: [{ n: '潮口', pw: 1.5, t: 'atk' }, { n: '水牢', pw: 1.1, t: 'atk', eff: 'freeze' }] },
  plant: { art: ART + 'mob_plant.jpg', lv: 13, hp: 560, atk: 38, def: 20, spd: 12, crit: .06, tint: '', pet: true,
    skills: [{ n: '藤鞭', pw: 1.4, t: 'atk', eff: 'poison' }, { n: '缠根', pw: 1.2, t: 'atk', eff: 'stun' }] },
  flower: { art: ART + 'mob_fox.jpg', lv: 15, hp: 500, atk: 42, def: 16, spd: 24, crit: .1, tint: 'hue-rotate(28deg) saturate(.9)', pet: true,
    skills: [{ n: '花雨', pw: 1.35, t: 'atk' }, { n: '迷障', pw: 1.0, t: 'atk', eff: 'stun' }] },

  ape: { art: A('mob.ape.portrait', ART + 'mob_stone.jpg'), lv: 12, hp: 2200, atk: 70, def: 30, spd: 18, crit: .12, tint: 'hue-rotate(18deg) saturate(.85)', boss: true,
    skills: [{ n: '搬山', pw: 1.8, t: 'atk', eff: 'stun' }, { n: '捶地', pw: 1.45, t: 'atk', eff: 'armor' }, { n: '怒吼', pw: 0, t: 'buff', buff: 'def' }] },
  oldsword: { art: A('mob.oldsword.portrait', ART + 'mob_ghost.jpg'), lv: 18, hp: 3000, atk: 88, def: 35, spd: 26, crit: .15, tint: 'hue-rotate(165deg) saturate(.7) brightness(1.1)', boss: true,
    skills: [{ n: '三道剑气', pw: 1.7, t: 'atk' }, { n: '问剑', pw: 2.0, t: 'atk', eff: 'freeze' }, { n: '收剑', pw: 0, t: 'buff', buff: 'def' }] },
  jianqi: { art: A('mob.jianqi.portrait', ART + 'mob_fire.jpg'), lv: 22, hp: 3600, atk: 105, def: 38, spd: 30, crit: .18, tint: 'hue-rotate(190deg) saturate(1.2)', boss: true,
    skills: [{ n: '十八停', pw: 1.6, t: 'atk' }, { n: '剑气长河', pw: 2.2, t: 'atk', eff: 'bleed' }, { n: '蓄势', pw: 0, t: 'buff', buff: 'def' }] },
  suishan: { art: A('mob.suishan.portrait', ART + 'mob_stone.jpg'), lv: 26, hp: 4200, atk: 118, def: 46, spd: 22, crit: .12, tint: 'hue-rotate(-18deg) brightness(.9)', boss: true,
    skills: [{ n: '穗山压顶', pw: 1.9, t: 'atk', eff: 'stun' }, { n: '山神问路', pw: 1.5, t: 'atk', eff: 'armor' }, { n: '守山', pw: 0, t: 'buff', buff: 'def' }] },
  baize: { art: A('mob.baize.portrait', ART + 'mob_fox.jpg'), lv: 30, hp: 6000, atk: 145, def: 55, spd: 30, crit: .2, tint: 'hue-rotate(180deg) saturate(.6) brightness(1.15)', boss: true,
    skills: [{ n: '问名', pw: 2.0, t: 'atk', eff: 'stun' }, { n: '万妖谱', pw: 2.3, t: 'atk', eff: 'poison' }, { n: '知天下', pw: 0, t: 'heal' }] }
};

const MOBS = {};
Object.keys(DEFS).forEach(key => {
  const o = Object.assign({ key: key }, DEFS[key]);
  Object.defineProperty(o, 'n', {
    get() { return L('mobs.' + key + '.name', key); },
    enumerable: true
  });
  Object.defineProperty(o, 'desc', {
    get() { return L('mobs.' + key + '.desc', ''); },
    enumerable: true
  });
  MOBS[key] = o;
});

export { MOBS };
