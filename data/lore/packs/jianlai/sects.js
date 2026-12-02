/* 剑来 lore 包 · 四门派专名 */
export const sects = {
  fengxuemiao: {
    name: '风雪庙',
    short: '风雪庙',
    desc: '剑修先学收剑。山上规矩，出剑要有由头。',
    lifebound: '飞剑',
    cultivation: ['jianxiu'],
    role: 'physical_single',
    recommend: ['攻击', '速度']
  },
  guanhushuyuan: {
    name: '观湖书院',
    short: '观湖书院',
    desc: '书院也教剑，只是先生先问：你为什么拔剑。',
    lifebound: '文胆',
    cultivation: ['rusheng'],
    role: 'healer',
    recommend: ['体魄', '法力']
  },
  baiyujing: {
    name: '白玉京',
    short: '白玉京',
    desc: '白玉京在云上。观主说，雷是天上的公文。',
    lifebound: '法器',
    cultivation: ['lianqishi'],
    role: 'magic',
    recommend: ['法力', '攻击']
  },
  luoposhan: {
    name: '落魄山',
    short: '落魄山',
    desc: '拳意与剑意同源。先学做人，再学出拳。',
    lifebound: '拳意',
    cultivation: ['wufu', 'jianxiu'],
    role: 'physical',
    recommend: ['攻击', '体魄', '防御']
  }
};

export const sectAlias = {
  jian: 'fengxuemiao',
  yin: 'guanhushuyuan',
  fa: 'baiyujing',
  shou: 'luoposhan'
};
