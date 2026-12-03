/* 山河九渡 · NPC 交互与支线 */
import { save } from '../core/save.js';
import { S } from '../core/state.js';
import { L } from '../data/lore/index.js';
import { MAIN } from '../data/main.js';
import { SIDE_QUESTS } from '../data/quests.js';
import * as questApi from '../services/quest.js';
import { renderHUD } from '../ui/hud.js';
import { setShopTab } from '../ui/panels/shop.js';
import { openSheet } from '../ui/sheet.js';
import { modal, toast } from '../ui/toast.js';
import { checkAch } from './achievements.js';
import { arenaDef } from './arena.js';
import { startBattle } from './battle.js';
import { addExp, addItem } from './progression.js';
import { mainEvent, startGhost, updateQuest } from './quest.js';

/* ================= NPC 功能入口 ================= */
function doNpcAct(npc){
  const a=npc.act;
  if(a==='sect')return openSheet('sect');
  if(a==='forge'){setShopTab('eq');return openSheet('shop')}
  if(a==='shop')return openSheet('shop');
  if(a==='daily')return openSheet('daily');
  if(a==='dungeon')return openSheet('dungeon');
  if(a==='mount')return openSheet('mount');
  if(a==='guild')return openSheet('guild');
  if(a==='arena')return openSheet('arena');
  if(a==='pet')return openSheet('pet');
  if(a==='seal')return openSheet('seal');
  if(a==='ghost')return askGhost();
  if(a==='duel'){
    const step=MAIN[S.main.idx];
    if(S.main.ready||!step||step.k!=='duel'||step.who!==npc.id)return;
    return duelNpc(npc);
  }
  if(a==='side')return sideTalk(npc);
}
function sideState(id){
  return questApi.sideState(id);
}
function sideEvent(type,val){
  if(type!=='kill')return;
  SIDE_QUESTS.forEach(q=>{
    const st=questApi.sideState(q.id);
    if(!st||st.st!==1||st.prog>=q.need)return;
    if(S.scene!==q.scene||!q.kill.includes(val))return;
    questApi.progressSide(q.id);
    if(st.prog>=q.need)toast('支线「'+q.n+'」可以回去交差了');
    else toast('支线 · '+q.n+' '+st.prog+' / '+q.need);
    save();updateQuest();
  });
}
function sideTalk(npc){
  const q=SIDE_QUESTS.find(x=>x.id===npc.side);
  if(!q)return;
  const st=questApi.sideState(q.id);
  if(st.st===2){
    return modal(q.n+' · 已了',q.done,[{t:'知道了'}]);
  }
  if(st.st===0){
    return modal(q.n,q.intro,[
      {t:'接下这桩事',gold:1,fn:()=>{
        questApi.acceptSide(q.id);save();renderHUD();updateQuest();
        toast('接下支线 · '+q.n);
      }},
      {t:'改日'}
    ]);
  }
  if(st.prog>=q.need){
    return modal(q.n+' · 可以交差',q.turn,[
      {t:'交差',gold:1,fn:()=>{
        questApi.completeSide(q.id);
        addExp(q.rw.exp);
        S.gold+=q.rw.gold||0;
        if(q.rw.jade)S.jade+=q.rw.jade;
        if(q.rw.items)Object.keys(q.rw.items).forEach(k=>addItem(k,q.rw.items[k]));
        checkAch();save();renderHUD();updateQuest();
        toast('支线完成 · '+q.n);
      }},
      {t:'再等等'}
    ]);
  }
  return modal(q.n,q.intro+'\n\n进度：'+st.prog+' / '+q.need,[{t:'知道了'}]);
}
function askGhost(){
  modal('夜巡抓鬼',L('characters.ghost.name','陈暖树')+'把一盏旧灯笼递过来。\n“走十轮。撑不住就说。”',[
    {t:'跟他走',gold:1,fn:()=>startGhost()},
    {t:'改日'}]);
}
function duelNpc(npc){
  startBattle({title:'问剑 · '+npc.n,sub:'真珠山 · 一场',scene:S.scene,waves:[[arenaDef(npc.n,S.lv+2)]],
    rw:{exp:120+S.lv*20,gold:160,jade:6},
    onWin:()=>{mainEvent('duel',npc.id);toast('他把剑收回鞘里');},
    onLose:()=>toast('他留了手。')});
}

export { askGhost, doNpcAct, duelNpc, sideEvent, sideState, sideTalk };
