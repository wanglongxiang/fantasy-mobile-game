/* 山河九渡 · 主线、任务追踪与夜巡 */
import { save } from '../core/save.js';
import { sceneById } from '../core/scene.js';
import { S } from '../core/state.js';
import { track } from '../core/track.js';
import { $, pick, ri } from '../core/util.js';
import { MAIN } from '../data/main.js';
import { MOBS } from '../data/mobs.js';
import { SIDE_QUESTS } from '../data/quests.js';
import { recordKill } from '../services/battle.js';
import { renderHUD } from '../ui/hud.js';
import { openSheet } from '../ui/sheet.js';
import { modal, toast } from '../ui/toast.js';
import { checkAch } from './achievements.js';
import { B, returnFromBattle, startBattle } from './battle.js';
import { sideEvent, sideState } from './npc.js';
import { addExp, addItem } from './progression.js';
import { W, moveToPoint, travelTo } from './world.js';

/* ================= 主线 / 任务追踪 ================= */
function currentQuest(){
  const m=MAIN[S.main.idx];
  if(!m){
    if(S.epi===1)return {tag:'后记 · 余音',name:'铃',desc:'去街尾老槐树下，站一会儿。',pct:0,m:null,sc:'town',who:'master',epi:1};
    if(S.epi===2)return {tag:'后记',name:'山高水长',desc:'主线已了。挑战里还有旧人，随时可再会。',pct:100,m:null,ended:true};
    return {tag:'终章',name:'山高水长',desc:'剩下的路，自己走。',pct:100,m:null,ended:true};
  }
  if(S.main.ready&&m.turn){
    const sc=sceneById(m.turnSc||m.sc);
    const npc=(sc.npcs||[]).find(n=>n.id===m.turn);
    return {tag:'第'+(S.main.idx+1)+'章 · 差事已了',name:m.n,desc:'回去找'+(npc?npc.n:'人')+'。',pct:100,m,sc:sc.id,who:m.turn,ready:true};
  }
  const done=Math.min(m.need,S.main.prog||0);
  return {tag:'第'+(S.main.idx+1)+'章',name:m.n,desc:m.d,pct:done/m.need*100,m,sc:m.sc,who:m.guide||m.who};
}
function questTarget(){
  const q=currentQuest();if(!q.m)return null;
  const sc=sceneById(q.sc);
  if(q.who){const n=(sc.npcs||[]).find(x=>x.id===q.who);if(n)return n}
  if(q.m.k==='kill'&&W.sc&&W.sc.id===sc.id){
    let best=null,bd=1e9;
    W.mobs.forEach(m=>{if(m.dead)return;const d=Math.hypot(m.x-W.px,m.y-W.py);if(d<bd){bd=d;best=m}});
    if(best)return best;
  }
  return {x:sc.spawn.x,y:sc.spawn.y};
}
function updateQuest(){
  const q=currentQuest();
  $('#qTag').textContent=q.tag;
  $('#qLoc').textContent=sceneById(q.sc||S.scene).n;
  $('#qName').textContent=q.name;
  $('#qDesc').textContent=q.desc;
  $('#qBar').style.width=q.pct+'%';
  const go=$('#qGo');
  if(go)go.textContent=q.epi===1?'前 往':(q.ended?'回 顾':'前 往');
  Object.keys(W.npcEls).forEach(id=>{
    const el=W.npcEls[id];
    const sideReady=SIDE_QUESTS.some(q=>{
      const st=sideState(q.id);
      return q.scene===S.scene&&q.npc===id&&(st.st===0||(st.st===1&&st.prog>=q.need));
    });
    el.classList.toggle('q',(S.scene===q.sc&&q.who===id)||sideReady);
  });
  const mt=questTarget();
  (W.mobs||[]).forEach(m=>{if(m.el)m.el.classList.toggle('q',!!mt&&m===mt&&!m.dead)});
}
function goQuest(){
  const q=currentQuest();
  if(!q.m){
    if(q.epi===1){
      const sc=sceneById('town');
      const npc=(sc.npcs||[]).find(n=>n.id==='master');
      if(S.scene!=='town'){travelTo('town',npc.x+42,npc.y+42);toast('往 落霞镇 去')}
      else moveToPoint(npc.x+22,npc.y+22);
      return;
    }
    if(S.ended){showEnding();return}
    openSheet('daily');return;
  }
  if(S.scene!==q.sc){
    const sc=sceneById(q.sc);
    const t=(sc.npcs||[]).find(n=>n.id===q.who)||sc.spawn;
    travelTo(sc.id,t.x+42,t.y+42);
    toast('往 '+sc.n+' 去');
    return;
  }
  if(q.m.k==='boss'){startFinalBattle();return}
  const t=questTarget();
  if(t)moveToPoint(t.x+22,t.y+22);
}
function startFinalBattle(){
  if(B)return;
  startBattle({title:'长夜',sub:'槐树下的东西',scene:'town',waves:[[{key:'ghostking',lv:S.lv+5}]],
    rw:{exp:1200+S.lv*60,gold:2600,jade:80},
    onWin:()=>{mainEvent('boss','boss')}});
}
function mainEvent(type,val){
  const m=MAIN[S.main.idx];if(!m)return;
  if(type==='talk'&&S.main.ready&&m.turn===val){completeChapter();return}
  if(m.k!==type)return;
  if(m.who&&val!==m.who)return;
  if(type==='kill'&&m.sc&&m.sc!==S.scene)return;
  S.main.prog=(S.main.prog||0)+1;
  if(S.main.prog>=m.need){
    if(m.turn){
      S.main.ready=true;save();updateQuest();
      const sc=sceneById(m.turnSc||m.sc);
      const npc=(sc.npcs||[]).find(n=>n.id===m.turn);
      toast('差事了了。回去找'+(npc?npc.n:'人'));
    }else completeChapter();
  }else{updateQuest();save();toast('记下了 · '+S.main.prog+'/'+m.need);}
}
function completeChapter(){
  const m=MAIN[S.main.idx];if(!m)return;
  const ch=S.main.idx+1;
  S.main.idx++;S.main.prog=0;S.main.ready=false;
  const ended=S.main.idx>=MAIN.length;
  if(ended){S.ended=true;S.epi=0}
  const ex=180+ch*120,go=240+ch*160;
  addExp(ex);S.gold+=go;if(ch%3===0)S.jade+=15;
  track('chapter',{ch,ended,mainIdx:S.main.idx});
  checkAch();
  save();renderHUD();updateQuest();
  const nx=MAIN[S.main.idx];
  setTimeout(()=>{
    if(ended){
      if(B){S.pendingEnding=true;save()}
      else showEnding();
      return;
    }
    modal('第'+ch+'章 · '+m.n,m.story+'\n\n——\n'+(nx?('下一章 · '+nx.n+'\n'+nx.hook):'山高水长，路还长。'),
      [{t:'继续走',gold:1}]);
  },480);
}
/* 终章：主线十一章走完后的收尾 */
function showEnding(){
  const old=document.getElementById('ending');if(old)old.remove();
  const box=document.createElement('div');
  box.id='ending';
  box.innerHTML='<div class="ebox">'+
    '<div class="et">山河九渡</div><div class="es">THE ROAD GOES ON</div>'+
    '<div class="eline"></div>'+
    '<div class="etxt">天亮时，铃不响了。\n陈守拙坐在树下，像睡着了。\n你把剑收回鞘里。\n\n山门还在，渡口还在，镇上的人还在。\n有些路走完了，有些路才刚开始。</div>'+
    '<div class="estat">'+
      '<div><b>'+MAIN.length+'</b><span>章回</span></div>'+
      '<div><b>Lv.'+S.lv+'</b><span>境界</span></div>'+
      '<div><b>'+S.pets.length+'</b><span>结契</span></div>'+
    '</div>'+
    '<div class="ebtns"><button class="btn gold" id="endGo">收剑</button><button class="btn dim" id="endStay">再看看山河</button></div>'+
  '</div>';
  $('#app').appendChild(box);
  const close=(go)=>{
    box.remove();
    if(S.epi!==2){S.epi=1;save();updateQuest()}
    if(go){
      const sc=sceneById('town');
      const npc=(sc.npcs||[]).find(n=>n.id==='master');
      if(S.scene==='town')moveToPoint(npc.x+22,npc.y+22);
      else travelTo('town',npc.x+42,npc.y+42);
      toast('去街尾老槐树下，站一会儿');
    }
  };
  box.querySelector('#endGo').onclick=()=>close(true);
  box.querySelector('#endStay').onclick=()=>close(false);
}
function finishEpilogue(){
  if(S.epi!==1)return;
  S.epi=2;save();updateQuest();
  setTimeout(()=>{
    modal('后记 · 山高水长','你把剑收回鞘里。\n\n山门还在，渡口还在，镇上的人还在。\n剩下的路，不必急着走。\n\n挑战里多了「旧人重会」，想试剑时，随时可去。',[{t:'知道了',gold:1},{t:'去擂台',fn:()=>openSheet('arena')}]);
  },320);
}


function startWild(sceneId){
  const sc=sceneById(sceneId);
  const keys=[];
  (sc.mobs||[]).forEach(g=>keys.push(g.key));
  if(!keys.length)return toast('这地方没有野物');
  const key=pick(keys);
  const lv=Math.max(MOBS[key].lv,S.lv+ri(-1,1));
  startBattle({title:sc.n+' · 野外',sub:'遇到 '+MOBS[key].n,scene:sc.id,waves:[[{key,lv}]],
    rw:{exp:Math.round(35+lv*11),gold:Math.round(45+lv*11),
      items:Math.random()<.4?{forge:1}:{}},
    onWin:()=>{
      recordKill();
      mainEvent('kill',key);
      sideEvent('kill',key);
    }});
}
let GC=null;
function setGC(v){GC=v}
function startGhost(){
  const m=MAIN[S.main.idx];
  const forQuest=!!(m&&m.k==='ghost'&&!S.main.ready);
  if(S.counts.ghost>=1&&!forQuest)return toast('今日已经走过一趟了。钟九的灯，夜里再点。');
  GC={i:0,max:10,exp:0,gold:0};
  ghostRound();
}
function ghostRound(){
  const i=GC.i,lv=S.lv+Math.floor(i*.7);
  const key=(i%4===3)?'ghostking':'ghost';
  startBattle({title:'夜巡 · '+(i+1)+'/10',sub:'钟九提灯 · '+MOBS[key].n,scene:'ruins',
    waves:[[{key,lv}]],
    rw:{exp:Math.round(40+lv*13),gold:Math.round(55+lv*14)},
    onWin:()=>{
      GC.i++;
      if(GC.i>=1)S.counts.ghost=Math.max(1,S.counts.ghost);
      if(GC.i>=GC.max){
        S.counts.ghost=(S.counts.ghost||0)+1;
        S.gold+=500;addItem('book',1);addItem('wash',1);
        toast('十轮走完 · 钟九把灯收了');
        mainEvent('ghost','ghost');
      }
    },
    next:()=>{
      if(GC.i>=GC.max){returnFromBattle();return}
      setTimeout(ghostRound,260);
    }});
}

export { GC, completeChapter, currentQuest, finishEpilogue, ghostRound, goQuest, mainEvent, questTarget, setGC, showEnding, startFinalBattle, startGhost, startWild, updateQuest };
