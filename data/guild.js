/* 山河九渡 · 帮派成员与商店数据 */
const GUILD_MEMBERS=[
  {n:'李二',t:'管事',c:186,d:'山要一座一座买，拳要一拳一拳打。'},
  {n:'郑大风',t:'押货',c:94,d:'左臂有旧伤，照样扛两袋。'},
  {n:'陈灵均',t:'账房',c:61,d:'账本记得比谁都清。'},
  {n:'陈暖树',t:'守夜',c:48,d:'不说话，灯却总亮着。'},
  {n:'李槐',t:'跑腿',c:27,d:'跑得快，怕水。'},
  {n:'刘羡阳',t:'拳师',c:19,d:'只在雨天出拳。'}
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
