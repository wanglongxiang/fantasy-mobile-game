/* 山河九渡 · 地图与场景静态数据。显示名、描述、对白与资源路径全部由 data/lore 提供。 */
import { A, L } from './lore/index.js';

function npc(id, d) {
  const o = Object.assign({ id: id }, d);
  Object.defineProperties(o, {
    n: { get() { return L('characters.' + id + '.name', id); }, enumerable: true },
    t: { get() { return L('characters.' + id + '.title', ''); }, enumerable: true },
    auto: { get() { return L('characters.' + id + '.lines.auto', ''); }, enumerable: true },
    dlg: { get() { return L('characters.' + id + '.lines.greet', []); }, enumerable: true },
    dlg2: { get() { return L('characters.' + id + '.lines.again', []); }, enumerable: true }
  });
  return o;
}

function portal(dir, d) {
  const o = Object.assign({}, d);
  Object.defineProperty(o, 'n', {
    get() { return L('portals.' + dir, d.n || ''); },
    enumerable: true
  });
  return o;
}

function scene(id, d) {
  const o = Object.assign({ id: id }, d);
  Object.defineProperties(o, {
    n: { get() { return L('geography.' + id + '.name', id); }, enumerable: true },
    en: { get() { return L('geography.' + id + '.en', ''); }, enumerable: true },
    d: { get() { return L('geography.' + id + '.desc', ''); }, enumerable: true },
    q: { get() { return L('geography.' + id + '.quote', ''); }, enumerable: true },
    amb: { get() { return L('geography.' + id + '.ambience', ''); }, enumerable: true },
    subAreas: { get() { return L('geography.' + id + '.subAreas', []); }, enumerable: true },
    art: { get() { return A('scene.' + id + '.background'); }, enumerable: true }
  });
  return o;
}

const SCENES = [
  scene('town', {
    lv: 1, town: 1, w: 1000, h: 1330, weather: 'fog',
    spawn: { x: 500, y: 1060 }, bounds: { x1: 60, y1: 660, x2: 945, y2: 1275 },
    obstacles: [{ x: 110, y: 690, w: 230, h: 110 }, { x: 660, y: 690, w: 250, h: 110 }, { x: 350, y: 1120, w: 110, h: 70 }],
    props: [{ t: 'lantern', x: 340, y: 860 }, { t: 'lantern', x: 660, y: 860 }, { t: 'banner', x: 520, y: 760, c: '#b8863f' },
      { t: 'stall', x: 180, y: 1180 }, { t: 'stall', x: 790, y: 1210 }, { t: 'gate', x: 940, y: 1030 }, { t: 'gate', x: 500, y: 1270 }],
    npcs: [
      npc('master', { x: 300, y: 930, look: { robe: '#8e9aa6', trim: '#3f4b57', hair: '#e2ddd0', beard: 1, hat: 'bun', weapon: 'sword', old: 1 }, act: 'sect' }),
      npc('smith', { x: 700, y: 940, look: { robe: '#6b4a34', trim: '#2c2118', hair: '#3a3028', weapon: 'hammer', burly: 1 }, act: 'forge' }),
      npc('inn', { x: 430, y: 1010, look: { robe: '#a5656a', trim: '#5b3034', hair: '#2e2422', female: 1 }, act: 'shop' }),
      npc('head', { x: 545, y: 1150, look: { robe: '#4a5b6e', trim: '#26313c', hair: '#c9c2b2', hat: 'official', beard: 1, old: 1 }, act: 'daily' }),
      npc('dungeon', { x: 810, y: 1010, look: { robe: '#dfe3e6', trim: '#8c949c', hair: '#e8e8e8', hat: 'none', weapon: 'none', mask: 1 }, act: 'talk' }),
      npc('mount', { x: 190, y: 1120, look: { robe: '#7c6a4e', trim: '#3d3324', hair: '#4a3d2c', hat: 'straw' }, act: 'mount' }),
      npc('guild', { x: 870, y: 1140, look: { robe: '#4d6357', trim: '#26382f', hair: '#2c2a24', hat: 'none', weapon: 'none' }, act: 'guild' }),
      npc('arena', { x: 730, y: 1200, look: { robe: '#8a4a44', trim: '#4a2320', hair: '#2a2020', weapon: 'sword' }, act: 'arena' }),
      npc('tamer', { x: 180, y: 1000, look: { robe: '#6f8c5c', trim: '#3c5231', hair: '#2f2a22', female: 1, hat: 'none' }, act: 'pet' }),
      npc('seal', { x: 635, y: 830, look: { robe: '#6c5a86', trim: '#382d4a', hair: '#d8d2c4', beard: 1, weapon: 'staff', old: 1 }, act: 'seal' }),
      npc('ghost', { x: 890, y: 900, look: { robe: '#33373f', trim: '#1a1d22', hair: '#1f1f1f', hat: 'official', weapon: 'none' }, act: 'ghost' })
    ],
    portals: [
      portal('town.east', { x: 940, y: 1060, to: 'bamboo', tx: 190, ty: 1000 }),
      portal('town.south', { x: 500, y: 1275, to: 'ferry', tx: 540, ty: 1150 })
    ],
    mobs: [{ key: 'wolf', n: 2, zone: [760, 700, 940, 860] }]
  }),

  scene('bamboo', {
    lv: 4, town: 0, w: 1000, h: 1330, weather: 'leaf',
    spawn: { x: 150, y: 1000 }, bounds: { x1: 60, y1: 660, x2: 945, y2: 1270 },
    obstacles: [{ x: 400, y: 800, w: 120, h: 80 }, { x: 560, y: 1060, w: 150, h: 70 }],
    props: [{ t: 'bamboo', x: 250, y: 900 }, { t: 'bamboo', x: 760, y: 820 }, { t: 'bamboo', x: 860, y: 1180 }, { t: 'rock', x: 460, y: 880 }, { t: 'stall', x: 110, y: 1120 },
      { t: 'gate', x: 60, y: 1000 }, { t: 'gate', x: 520, y: 670 }, { t: 'gate', x: 940, y: 900 }],
    npcs: [
      npc('apos', { x: 215, y: 1085, look: { robe: '#8d7f66', trim: '#4a4234', hair: '#ded8cc', female: 1, old: 1, hat: 'none' }, act: 'shop' }),
      npc('daoist', { x: 300, y: 890, look: { robe: '#7f7a63', trim: '#403c30', hair: '#b8b0a0', beard: 1, weapon: 'none', hat: 'none', old: 1 }, act: 'seal' }),
      npc('woodman', { x: 780, y: 1160, look: { robe: '#6b5e48', trim: '#332c20', hair: '#4a4038', hat: 'straw', burly: 1 }, act: 'talk' }),
      npc('peddler', { x: 520, y: 980, look: { robe: '#7a6a52', trim: '#3b3224', hair: '#3a342c', hat: 'none' }, act: 'shop' })
    ],
    portals: [
      portal('bamboo.west', { x: 60, y: 1000, to: 'town', tx: 840, ty: 1080 }),
      portal('bamboo.east', { x: 940, y: 900, to: 'peach', tx: 200, ty: 900 }),
      portal('bamboo.north', { x: 520, y: 670, to: 'luoyan', tx: 520, ty: 1160 })
    ],
    mobs: [{ key: 'wolf', n: 3, zone: [600, 760, 930, 1150] }, { key: 'snake', n: 2, zone: [470, 700, 760, 950] }]
  }),

  scene('luoyan', {
    lv: 8, town: 0, w: 1000, h: 1330, weather: 'mist',
    spawn: { x: 520, y: 1160 }, bounds: { x1: 60, y1: 660, x2: 945, y2: 1270 },
    obstacles: [{ x: 360, y: 780, w: 180, h: 80 }, { x: 640, y: 1040, w: 150, h: 70 }],
    props: [{ t: 'rock', x: 250, y: 900 }, { t: 'rock', x: 780, y: 860 }, { t: 'pine', x: 150, y: 1100 }, { t: 'banner', x: 520, y: 760, c: '#6a5a3a' },
      { t: 'gate', x: 520, y: 670 }, { t: 'gate', x: 520, y: 1275 }],
    npcs: [
      npc('shishu', { x: 300, y: 1080, look: { robe: '#6f6452', trim: '#35302a', hair: '#d8d2c4', beard: 1, hat: 'straw', old: 1 }, act: 'side', side: 'bridge' }),
      npc('ahe', { x: 760, y: 980, look: { robe: '#7a8466', trim: '#3a4030', hair: '#2f2b26', female: 1, hat: 'none' }, act: 'talk' }),
      npc('ningyao', { x: 620, y: 900, look: { robe: '#cfd8de', trim: '#6d7d8a', hair: '#22221f', weapon: 'sword', female: 1 }, act: 'talk' })
    ],
    portals: [
      portal('luoyan.south', { x: 520, y: 1275, to: 'bamboo', tx: 545, ty: 790 }),
      portal('luoyan.north', { x: 520, y: 670, to: 'snow', tx: 545, ty: 1150 })
    ],
    mobs: [{ key: 'wolf', n: 3, zone: [560, 760, 920, 1120] }, { key: 'stone', n: 2, zone: [240, 760, 520, 1040] }, { key: 'snake', n: 1, zone: [620, 960, 880, 1180] }]
  }),

  scene('snow', {
    lv: 12, town: 0, w: 1000, h: 1330, weather: 'snow',
    spawn: { x: 520, y: 1150 }, bounds: { x1: 60, y1: 680, x2: 945, y2: 1270 },
    obstacles: [{ x: 300, y: 760, w: 160, h: 90 }, { x: 700, y: 740, w: 140, h: 80 }],
    props: [{ t: 'grave', x: 260, y: 960 }, { t: 'grave', x: 360, y: 1010 }, { t: 'grave', x: 460, y: 950 }, { t: 'pine', x: 780, y: 880 }, { t: 'pine', x: 880, y: 1080 },
      { t: 'gate', x: 520, y: 1275 }, { t: 'gate', x: 65, y: 900 }],
    npcs: [
      npc('xingjiu', { x: 370, y: 1090, look: { robe: '#7a8288', trim: '#3a4147', hair: '#e4e0d6', beard: 1, weapon: 'sword', old: 1 }, act: 'talk' }),
      npc('shenmo', { x: 420, y: 900, look: { robe: '#4e6579', trim: '#2a3846', hair: '#3a3630', hat: 'none', weapon: 'none' }, act: 'talk' }),
      npc('xielin', { x: 650, y: 1020, look: { robe: '#cfd8de', trim: '#6d7d8a', hair: '#22221f', weapon: 'sword', female: 1 }, act: 'duel' }),
      npc('li2_snow', { x: 600, y: 860, look: { robe: '#8a6f4a', trim: '#443420', hair: '#3a3028', weapon: 'none', burly: 1 }, act: 'talk' })
    ],
    portals: [
      portal('snow.south', { x: 520, y: 1275, to: 'bamboo', tx: 545, ty: 790 }),
      portal('snow.west', { x: 65, y: 900, to: 'ruins', tx: 810, ty: 980 })
    ],
    mobs: [{ key: 'wolfsnow', n: 3, zone: [560, 740, 930, 1180] }, { key: 'stone', n: 2, zone: [300, 700, 600, 940] }]
  }),

  scene('ferry', {
    lv: 16, town: 1, w: 1000, h: 1330, weather: 'rain',
    spawn: { x: 520, y: 1050 }, bounds: { x1: 60, y1: 660, x2: 945, y2: 1270 },
    obstacles: [{ x: 600, y: 720, w: 280, h: 120 }, { x: 100, y: 760, w: 120, h: 70 }],
    props: [{ t: 'boat', x: 760, y: 880, c: '#4a5560' }, { t: 'lantern', x: 330, y: 900 }, { t: 'lantern', x: 520, y: 820 }, { t: 'stall', x: 250, y: 1150 }, { t: 'rock', x: 140, y: 800 },
      { t: 'gate', x: 520, y: 680 }, { t: 'gate', x: 940, y: 1000 }, { t: 'gate', x: 520, y: 1275 }],
    npcs: [
      npc('ferryman', { x: 300, y: 1160, look: { robe: '#5d6b62', trim: '#2e3832', hair: '#d8d2c4', beard: 1, hat: 'straw', old: 1 }, act: 'talk' }),
      npc('boatgirl', { x: 450, y: 1030, look: { robe: '#7fa9b4', trim: '#3f6068', hair: '#28292b', female: 1, hat: 'none' }, act: 'shop' }),
      npc('trader', { x: 760, y: 1120, look: { robe: '#8a6f4a', trim: '#443420', hair: '#4a4038', hat: 'none' }, act: 'shop' }),
      npc('aliang', { x: 650, y: 940, look: { robe: '#6b5e48', trim: '#332c20', hair: '#3a3028', hat: 'straw', weapon: 'none' }, act: 'talk' })
    ],
    portals: [
      portal('ferry.north', { x: 520, y: 680, to: 'town', tx: 540, ty: 1150 }),
      portal('ferry.east', { x: 940, y: 1000, to: 'desert', tx: 200, ty: 980 }),
      portal('ferry.south', { x: 520, y: 1275, to: 'shoal', tx: 520, ty: 760 })
    ],
    mobs: [{ key: 'sea', n: 2, zone: [600, 760, 880, 980] }, { key: 'ghost', n: 2, zone: [700, 1000, 920, 1200] }]
  }),

  scene('shoal', {
    lv: 18, town: 0, w: 1000, h: 1330, weather: 'rain',
    spawn: { x: 520, y: 760 }, bounds: { x1: 60, y1: 660, x2: 945, y2: 1270 },
    obstacles: [{ x: 320, y: 820, w: 170, h: 80 }, { x: 660, y: 1060, w: 160, h: 80 }],
    props: [{ t: 'boat', x: 200, y: 900, c: '#4a5560' }, { t: 'rock', x: 780, y: 860 }, { t: 'lantern', x: 520, y: 1160 }, { t: 'stall', x: 300, y: 1140 },
      { t: 'gate', x: 520, y: 680 }, { t: 'gate', x: 940, y: 900 }],
    npcs: [
      npc('ating', { x: 300, y: 1080, look: { robe: '#7fa9b4', trim: '#3f6068', hair: '#28292b', female: 1, hat: 'none' }, act: 'side', side: 'pearl' }),
      npc('jiangbo', { x: 720, y: 960, look: { robe: '#5d6b62', trim: '#2e3832', hair: '#d8d2c4', beard: 1, hat: 'straw', old: 1 }, act: 'talk' })
    ],
    portals: [
      portal('shoal.north', { x: 520, y: 680, to: 'ferry', tx: 520, ty: 1150 }),
      portal('shoal.east', { x: 940, y: 900, to: 'peach', tx: 540, ty: 1150 })
    ],
    mobs: [{ key: 'sea', n: 3, zone: [560, 760, 900, 1120] }, { key: 'ghost', n: 2, zone: [240, 920, 500, 1180] }, { key: 'snake', n: 1, zone: [640, 1040, 880, 1200] }]
  }),

  scene('desert', {
    lv: 20, town: 0, w: 1000, h: 1330, weather: 'sand',
    spawn: { x: 160, y: 1000 }, bounds: { x1: 60, y1: 660, x2: 945, y2: 1270 },
    obstacles: [{ x: 380, y: 740, w: 190, h: 80 }, { x: 700, y: 760, w: 140, h: 70 }],
    props: [{ t: 'banner', x: 260, y: 850, c: '#8a5a32' }, { t: 'stall', x: 420, y: 1140 }, { t: 'rock', x: 840, y: 800 }, { t: 'grave', x: 600, y: 1220 },
      { t: 'gate', x: 60, y: 980 }, { t: 'gate', x: 940, y: 900 }],
    npcs: [
      npc('yicheng', { x: 250, y: 1020, look: { robe: '#6d6152', trim: '#39322a', hair: '#3c3730', hat: 'official', beard: 1 }, act: 'daily' }),
      npc('biaoshi', { x: 470, y: 1130, look: { robe: '#6f5140', trim: '#35251c', hair: '#2c2622', weapon: 'sword', burly: 1 }, act: 'talk' }),
      npc('mashang', { x: 740, y: 1080, look: { robe: '#7c6a4e', trim: '#3d3324', hair: '#4a3d2c', hat: 'straw' }, act: 'mount' })
    ],
    portals: [
      portal('desert.west', { x: 60, y: 980, to: 'ferry', tx: 810, ty: 1000 }),
      portal('desert.east', { x: 940, y: 900, to: 'demon', tx: 200, ty: 1000 })
    ],
    mobs: [{ key: 'wolfred', n: 3, zone: [520, 760, 930, 1150] }, { key: 'ghost', n: 2, zone: [640, 980, 900, 1200] }]
  }),

  scene('ruins', {
    lv: 26, town: 0, w: 1000, h: 1330, weather: 'mist',
    spawn: { x: 700, y: 1000 }, bounds: { x1: 60, y1: 680, x2: 945, y2: 1270 },
    obstacles: [{ x: 420, y: 800, w: 110, h: 80 }, { x: 180, y: 720, w: 140, h: 90 }],
    props: [{ t: 'statue', x: 520, y: 900 }, { t: 'incense', x: 600, y: 1000 }, { t: 'rock', x: 820, y: 820 }, { t: 'grave', x: 300, y: 1180 },
      { t: 'gate', x: 940, y: 980 }],
    npcs: [
      npc('monk', { x: 330, y: 1080, look: { robe: '#8a7a5c', trim: '#463c2c', hair: '#d8d2c4', hat: 'none', weapon: 'none' }, act: 'dungeon' }),
      npc('herbalist', { x: 600, y: 1170, look: { robe: '#5f6b4e', trim: '#2f3626', hair: '#3a352c', hat: 'straw' }, act: 'seal' }),
      npc('pilgrim', { x: 790, y: 1150, look: { robe: '#8a7a70', trim: '#443a34', hair: '#c9c2b2', female: 1, old: 1 }, act: 'talk' }),
      npc('lihua', { x: 480, y: 1040, look: { robe: '#7f8a9a', trim: '#3c4652', hair: '#2c2a26', hat: 'none', weapon: 'none' }, act: 'talk' }),
      npc('li2_ruins', { x: 760, y: 980, look: { robe: '#8a6f4a', trim: '#443420', hair: '#3a3028', weapon: 'none', burly: 1 }, act: 'duel' })
    ],
    portals: [
      portal('ruins.east', { x: 940, y: 980, to: 'snow', tx: 200, ty: 900 })
    ],
    mobs: [{ key: 'ghost', n: 3, zone: [500, 740, 930, 1150] }, { key: 'ghostking', n: 1, zone: [700, 760, 880, 920] }]
  }),

  scene('demon', {
    lv: 10, town: 0, w: 1000, h: 1330, weather: 'ash',
    spawn: { x: 150, y: 1020 }, bounds: { x1: 60, y1: 660, x2: 945, y2: 1270 },
    obstacles: [{ x: 380, y: 780, w: 190, h: 90 }, { x: 640, y: 1080, w: 160, h: 70 }],
    props: [{ t: 'rock', x: 300, y: 880 }, { t: 'banner', x: 520, y: 900, c: '#7a3a30' }, { t: 'incense', x: 220, y: 1160 }, { t: 'grave', x: 760, y: 840 },
      { t: 'gate', x: 60, y: 1000 }],
    npcs: [
      npc('qinzhao', { x: 280, y: 1100, look: { robe: '#5a4a5e', trim: '#2c2330', hair: '#2a2622', weapon: 'sword' }, act: 'seal' }),
      npc('caoyao', { x: 500, y: 1180, look: { robe: '#6b5a44', trim: '#332a20', hair: '#c8c0b0', beard: 1, hat: 'straw', old: 1 }, act: 'shop' }),
      npc('guard7', { x: 430, y: 930, look: { robe: '#4f5560', trim: '#242a32', hair: '#26231f', weapon: 'sword' }, act: 'talk' })
    ],
    portals: [
      portal('demon.west', { x: 60, y: 1000, to: 'desert', tx: 810, ty: 900 })
    ],
    mobs: [{ key: 'fire', n: 2, zone: [560, 760, 900, 1080] }, { key: 'ghostking', n: 1, zone: [640, 900, 880, 1140] }]
  }),

  scene('peach', {
    lv: 24, town: 0, w: 1000, h: 1330, weather: 'petal',
    spawn: { x: 150, y: 900 }, bounds: { x1: 60, y1: 660, x2: 945, y2: 1270 },
    obstacles: [{ x: 600, y: 700, w: 190, h: 100 }, { x: 260, y: 760, w: 120, h: 70 }],
    props: [{ t: 'pine', x: 380, y: 880 }, { t: 'stall', x: 500, y: 1140 }, { t: 'rock', x: 800, y: 1000 }, { t: 'bamboo', x: 200, y: 1120 },
      { t: 'gate', x: 60, y: 900 }, { t: 'gate', x: 520, y: 1275 }],
    npcs: [
      npc('fox', { x: 330, y: 1040, look: { robe: '#e7dfe4', trim: '#b09aae', hair: '#efe6ea', female: 1, fox: 1 }, act: 'talk' }),
      npc('wine', { x: 560, y: 1120, look: { robe: '#7a6648', trim: '#3b3222', hair: '#d8d2c4', beard: 1, hat: 'none', old: 1 }, act: 'shop' }),
      npc('farmer', { x: 720, y: 1160, look: { robe: '#7f7a5e', trim: '#3c392a', hair: '#3a342c', hat: 'straw' }, act: 'talk' })
    ],
    portals: [
      portal('peach.west', { x: 60, y: 900, to: 'bamboo', tx: 810, ty: 900 }),
      portal('peach.south', { x: 520, y: 1275, to: 'shoal', tx: 800, ty: 1000 })
    ],
    mobs: [{ key: 'flower', n: 3, zone: [560, 760, 920, 1150] }, { key: 'fox', n: 1, zone: [760, 900, 920, 1080] }]
  })
];

export { SCENES };
