/* 山河九渡 · 帮派成员与商店数据 */
const GUILD_MEMBERS=[
  {n:'柳三',t:'舵主',c:186,d:'夜里从不走空船。'},
  {n:'赵五',t:'押货',c:94,d:'左臂有旧伤，照样扛两袋。'},
  {n:'阿酉',t:'账房',c:61,d:'账本记得比谁都清。'},
  {n:'哑姑',t:'守夜',c:48,d:'不说话，灯却总亮着。'},
  {n:'小满',t:'跑腿',c:27,d:'跑得快，怕水。'},
  {n:'老鸦',t:'船工',c:19,d:'只在雨天出船。'}
];
const GUILD_SHOP=[
  {id:'stone',n:'淬石',q:2,cost:4,lim:2,i:'石'},
  {id:'forge',n:'玄铁',q:2,cost:6,lim:2,i:'铁'},
  {id:'potion',n:'金创药',q:3,cost:3,lim:2,i:'药'},
  {id:'wash',n:'洗髓丹',q:1,cost:10,lim:1,i:'髓'},
  {id:'book',n:'兽诀残卷',q:1,cost:14,lim:1,i:'诀'},
  {id:'jade',n:'仙玉',q:10,cost:24,lim:1,i:'玉',jade:true}
];

export { GUILD_MEMBERS, GUILD_SHOP };
