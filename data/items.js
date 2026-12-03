/* 山河九渡 · 道具、装备与签到奖励数据 */
const ITEMS={
  potion:{n:'金创药',i:'药',d:'止痛，生肉。江湖人怀里都有一包。',price:120,use:'hp',cat:'dan',src:'坊市 · 丹药页（120 银两）'},
  mana:{n:'凝神丹',i:'丹',d:'把散掉的气收回来。',price:150,use:'mp',cat:'dan',src:'坊市 · 丹药页（150 银两）'},
  stone:{n:'淬石',i:'石',d:'铁匠说，石头也有脾气。',price:300,cat:'cai',src:'坊市 · 材料页（300 银两）；签到、封妖与秘境也有掉落'},
  wash:{n:'洗髓丹',i:'髓',d:'洗去一处不该有的东西。',price:280,cat:'cai',src:'坊市 · 材料页（280 银两）；每日签到第 5 日'},
  book:{n:'兽诀残卷',i:'诀',d:'半页字，兽能看懂。',price:420,cat:'cai',src:'坊市 · 材料页（420 银两）；每日签到第 7 日'},
  forge:{n:'玄铁',i:'铁',d:'从北边来的铁，冷得快。',price:260,cat:'cai',src:'坊市 · 材料页（260 银两）；签到、封妖与秘境'},
  egg:{n:'灵兽蛋',i:'蛋',d:'蛋壳上有纹，像谁写的字。',price:1200,jade:true,cat:'ling',src:'坊市 · 灵兽页（1200 仙玉）'},
  exp:{n:'旧书残页',i:'页',d:'读一页，抵三日打坐。',price:500,cat:'dan',src:'坊市 · 丹药页（500 银两）'}
};
const QUALITY=[{n:'凡品',c:'#c9c9c9',k:1},{n:'良品',c:'#79d69a',k:1.25},{n:'珍品',c:'#6aa8e8',k:1.55},{n:'仙品',c:'#c08fed',k:1.95}];
const EQUIP_SLOTS=[{id:'wep',n:'武器'},{id:'hat',n:'头冠'},{id:'clo',n:'法袍'},{id:'belt',n:'腰带'},{id:'shoe',n:'云履'},{id:'acc',n:'灵饰'}];
const EQUIP_NAMES={wep:['青锋剑','照夜剑','断碑刀'],hat:['玉清冠','墨玉冠'],clo:['云纹袍','玄羽衣'],belt:['蟠龙带','素锦带'],shoe:['踏云履','疾风靴'],acc:['昆仑玉','照心镜']};
const EQUIP_SOURCE='坊市 · 装备打造（玄铁 ×2 + 500 银两）';
const AFFIX=[{k:'atk',n:'攻击'},{k:'def',n:'防御'},{k:'hp',n:'气血'},{k:'crit',n:'暴击'},{k:'spd',n:'速度'}];
const SKILLBOOKS=['蛮力','连击','反震','神佑','吸血','法爆'];
const DAILY=[
  {id:'sign',n:'每日签到',need:1,d:'在日程里签个到',pt:5},
  {id:'sect',n:'师门差遣',need:3,d:'替齐先生走三环山门差遣',pt:10},
  {id:'ghost',n:'夜巡抓鬼',need:1,d:'随陈暖树走一轮夜路',pt:10},
  {id:'seal',n:'封妖',need:1,d:'替守境人关上一扇门',pt:15},
  {id:'dungeon',n:'秘境',need:1,d:'进一次守境人开的口子',pt:15},
  {id:'arena',n:'擂台',need:1,d:'上曹慈的台子站一场',pt:10},
  {id:'catch',n:'结契',need:1,d:'与一只妖兽结契',pt:10},
  {id:'upgrade',n:'淬器',need:1,d:'让阮邛敲一锤',pt:10},
  {id:'talk',n:'听人说句话',need:1,d:'停下来，与镇上的人说两句',pt:5},
  {id:'buy',n:'坊市采买',need:1,d:'在宋集薪处买一样东西',pt:5},
  {id:'wash',n:'洗髓',need:1,d:'替灵兽洗一次资质',pt:10}
];
const SIGN_REWARDS=[
  {gold:200,items:{potion:1}},
  {gold:300,items:{stone:1}},
  {gold:400,items:{potion:2}},
  {gold:600,items:{forge:2}},
  {gold:800,items:{wash:1}},
  {gold:1000,items:{stone:3}},
  {gold:1500,jade:20,items:{book:1}}
];

export { AFFIX, DAILY, EQUIP_NAMES, EQUIP_SLOTS, EQUIP_SOURCE, ITEMS, QUALITY, SIGN_REWARDS, SKILLBOOKS };
