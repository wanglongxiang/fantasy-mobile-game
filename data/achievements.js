/* 山河九渡 · 成就静态数据 */
import { S } from '../core/state.js';
import { sideState } from '../systems/npc.js';
import { EQUIP_SLOTS } from './items.js';
import { CHAPTER_STARTS } from './main.js';
import { SIDE_QUESTS } from './quests.js';

const CH2_START=CHAPTER_STARTS.main_02||0;
const CH3_START=CHAPTER_STARTS.main_03||0;
const ACH_CATS=['主线','战斗','养成','收集'];
const ACHIEVEMENTS=[
  {id:'first_step',cat:'主线',n:'初出茅庐',d:'走完第一章',rw:{gold:300},p:()=>[Math.min(S.main.idx,CH2_START),CH2_START]},
  {id:'three_ch',cat:'主线',n:'山雨欲来',d:'走进第三章',rw:{gold:600,items:{forge:2}},p:()=>[Math.min(S.main.idx,CH3_START),CH3_START]},
  {id:'end_walk',cat:'主线',n:'山河故人',d:'走完三章，进入终章',rw:{gold:2000,jade:30},p:()=>[S.ended?1:0,1]},
  {id:'first_win',cat:'战斗',n:'首战告捷',d:'赢下第一场战斗',rw:{gold:200,items:{potion:2}},p:()=>[Math.min(S.wins,1),1]},
  {id:'twenty_win',cat:'战斗',n:'二十战',d:'累计赢下二十场战斗',rw:{gold:800,items:{stone:3}},p:()=>[Math.min(S.wins,20),20]},
  {id:'fifty_kill',cat:'战斗',n:'妖见愁',d:'累计击败五十只野物',rw:{gold:1200,items:{forge:3}},p:()=>[Math.min(S.counts.kill||0,50),50]},
  {id:'skill_two',cat:'养成',n:'初窥门径',d:'把任意一门武学练到第二重',rw:{gold:400},p:()=>[Math.max(...S.skLv)>=2?1:0,1]},
  {id:'six_gear',cat:'养成',n:'六合齐备',d:'六个装备位全部穿上',rw:{gold:500,items:{stone:5}},p:()=>[EQUIP_SLOTS.every(sl=>!!S.equip[sl.id])?1:0,1]},
  {id:'pet_bond',cat:'养成',n:'灵兽相伴',d:'与一只妖兽结契',rw:{gold:300,items:{wash:1}},p:()=>[S.pets.length?1:0,1]},
  {id:'night_ten',cat:'养成',n:'夜路十轮',d:'完整走完一轮夜巡',rw:{gold:600},p:()=>[(S.counts.ghost||0)>=1?1:0,1]},
  {id:'arena_first',cat:'养成',n:'台上初胜',d:'在擂台赢下一场',rw:{gold:400,jade:10},p:()=>[Math.min(S.arena.wins,1),1]},
  {id:'purse',cat:'收集',n:'家底渐厚',d:'身上攒到五万银两',rw:{jade:20},p:()=>[Math.min(S.gold,50000),50000]},
  {id:'collector',cat:'收集',n:'收藏家',d:'行囊里同时有十种东西',rw:{gold:500,items:{wash:1}},p:()=>{const n=Object.keys(S.bag).filter(k=>S.bag[k]>0).length;return [Math.min(n,10),10]}},
  {id:'two_side',cat:'收集',n:'两线皆清',d:'两条支线都做完',rw:{jade:15},p:()=>{const n=SIDE_QUESTS.filter(q=>sideState(q.id).st===2).length;return [n,SIDE_QUESTS.length]}}
];

export { ACHIEVEMENTS, ACH_CATS };
