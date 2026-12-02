/* 山河九渡 · 秘境玩法入口 */
import { S } from '../core/state.js';
import { DUNGEONS } from '../data/quests.js';
import { SCENES } from '../data/scenes.js';
import { canEnterDungeon, recordDungeonClear } from '../services/battle.js';
import { toast } from '../ui/toast.js';
import { startBattle } from './battle.js';
import { mainEvent } from './quest.js';

function startDungeon(id){
  const d=DUNGEONS.find(x=>x.id===id);
  if(!d||S.lv<d.lv)return toast('境界不足');
  if(!canEnterDungeon(3))return toast('今日三道门都关了。守境人说：明日再来。');
  const first=!S.dun.clears[id];
  const waves=[
    [d.mobs[0],d.mobs[1]].map(k=>({key:k,lv:d.lv+1})),
    [d.boss,{key:d.mobs[0],lv:d.lv+2}],
    [{key:d.boss,lv:d.lv+5}]
  ];
  startBattle({title:'秘境 · '+d.n,sub:first?'这扇门第一次开':'门还认得你',scene:(SCENES.find(s=>s.art===d.art)||{id:'bamboo'}).id,
    waves,
    rw:{exp:d.rw.exp,gold:d.rw.gold,items:d.rw.items,jade:first?30:0},
    onWin:()=>{
      recordDungeonClear(id);
      if(first)toast('首通 · 仙玉 +30');
      mainEvent('dungeon',id);
    }});
}

export { startDungeon };
