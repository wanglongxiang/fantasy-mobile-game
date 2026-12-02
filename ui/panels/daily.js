/* 山河九渡 · 日程面板 */
import { save, today } from '../../core/save.js';
import { sceneById } from '../../core/scene.js';
import { S } from '../../core/state.js';
import { DAILY, SIGN_REWARDS } from '../../data/items.js';
import { SIDE_QUESTS } from '../../data/quests.js';
import { addItem } from '../../systems/progression.js';
import { startGhost } from '../../systems/quest.js';
import { dailyPts, doSign, signIdx, signRwText } from '../../systems/signin.js';
import { moveToPoint, travelTo } from '../../systems/world.js';
import { renderHUD } from '../hud.js';
import { closeSheet, openSheet, renderSheet } from '../sheet.js';
import { toast } from '../toast.js';
import { setShopTab } from './shop.js';
import { sideRowsHTML } from './task.js';

function renderDaily(b){
  const pts=dailyPts();
  const chests=[{p:30,n:'小宝箱'},{p:60,n:'中宝箱'},{p:100,n:'大宝箱'}];
  const signed=S.sign.last===today();
  const si=signIdx();
  const sr=SIGN_REWARDS[si];
  b.innerHTML='<div class="card pad" style="margin-bottom:10px">'+
    '<div style="display:flex;align-items:center;gap:10px">'+
      '<div class="ico" style="width:38px;height:38px;border-radius:10px;display:grid;place-items:center;font-family:var(--serif);font-size:17px;color:#f6e2b0;background:rgba(217,180,108,.12);border:1px solid var(--line)">签</div>'+
      '<div><div style="font-family:var(--serif);font-size:15px;color:#fbf2de;letter-spacing:2px">每日签到</div><div class="mini">连续 '+S.sign.streak+' 天 · 累计 '+S.sign.total+' 天</div></div>'+
      '<button class="btn sm '+(signed?'dim':'gold')+'" id="signBtn" style="margin-left:auto" '+(signed?'disabled':'')+'>'+(signed?'今日已签':'签到')+'</button>'+
    '</div>'+
    '<div class="srow">'+SIGN_REWARDS.map((r,i)=>'<div class="sday '+(i===si?'on':'')+'">第 '+(i+1)+' 天</div>').join('')+'</div>'+
    '<div class="mini" style="margin-top:8px">'+(signed?'今日已领：':'签到可得：')+signRwText(sr)+'</div>'+
  '</div>'+
  '<div class="card pad" style="margin-bottom:6px">'+
    '<div style="display:flex;align-items:baseline;gap:8px"><div style="font-family:var(--serif);font-size:34px;color:#f6e2b0;line-height:1">'+pts+'</div><div class="mini">/ 100 活跃度</div>'+
    '<div style="margin-left:auto;font-size:9px;color:#8b9a95">天亮时重记</div></div>'+
    '<div class="pbar" style="height:7px;margin-top:10px"><i style="width:'+pts+'%"></i></div>'+
    '<div style="display:flex;gap:8px;margin-top:12px">'+chests.map((c,i)=>{
      const got=S.daily.claimed.includes(i);
      return '<button class="btn sm '+(got?'dim':(pts>=c.p?'gold':'dim'))+'" style="flex:1" data-chest="'+i+'">'+c.n+'<br><span style="font-size:8px">'+c.p+' 活跃</span></button>'
    }).join('')+'</div></div>'+
  '<div class="h2">今日事项 <em>'+DAILY.filter(d=>(S.counts[d.id]||0)>=d.need).length+'/'+DAILY.length+'</em></div>'+
  DAILY.map(d=>{
    const c=S.counts[d.id]||0,ok=c>=d.need;
    let act;
    if(d.id==='sign')act=ok?'<span class="mini" style="color:#8fe0bd">已签</span>':'<button class="btn sm gold" id="signTask">签到</button>';
    else act=ok?'<span class="mini" style="color:#8fe0bd">已完成</span>':'<button class="btn sm" data-go="'+d.id+'">前往</button>';
    return '<div class="row"><div class="ico">'+(ok?'✓':d.pt)+'</div><div class="main"><div class="nm">'+d.n+' <span class="tag '+(ok?'g':'')+'">'+Math.min(c,d.need)+'/'+d.need+'</span></div><div class="ds">'+d.d+'　活跃 +'+d.pt+'</div></div>'+
    '<div class="rt">'+act+'</div></div>'
  }).join('')+sideRowsHTML();
  const sb=b.querySelector('#signBtn');if(sb)sb.onclick=doSign;
  const st=b.querySelector('#signTask');if(st)st.onclick=doSign;
  b.querySelectorAll('[data-chest]').forEach(el=>el.onclick=()=>{
    const i=+el.dataset.chest,c=chests[i];
    if(S.daily.claimed.includes(i))return toast('已领取');
    if(pts<c.p)return toast('活跃度不足');
    S.daily.claimed.push(i);
    if(i===0){S.gold+=500;addItem('potion',3)}
    if(i===1){S.gold+=1200;addItem('stone',3);addItem('forge',2)}
    if(i===2){S.jade+=40;addItem('egg',1);addItem('book',2)}
    save();renderSheet();renderHUD();toast('领取 '+c.n+' 成功');
  });
  b.querySelectorAll('[data-go]').forEach(el=>el.onclick=()=>{
    const k=el.dataset.go;closeSheet();
    if(k==='sect')openSheet('sect');
    else if(k==='ghost')startGhost();
    else if(k==='seal')openSheet('seal');
    else if(k==='dungeon')openSheet('dungeon');
    else if(k==='arena')openSheet('arena');
    else if(k==='catch'){travelTo('bamboo',640,1000);toast('去青竹涧，把妖打弱了再结契')}
    else if(k==='upgrade'){setShopTab('eq');openSheet('shop');toast('选一件，交给周铁山')}
    else if(k==='talk'){travelTo('town',470,1050);toast('街上有的是人')}
    else if(k==='buy')openSheet('shop');
    else if(k==='wash')openSheet('pet');
  });
  b.querySelectorAll('[data-side]').forEach(el=>el.onclick=()=>{
    const q=SIDE_QUESTS.find(x=>x.id===el.dataset.side);
    if(!q)return;
    const sc=sceneById(q.scene),npc=(sc.npcs||[]).find(n=>n.id===q.npc)||sc.spawn;
    closeSheet();
    if(S.scene!==q.scene)travelTo(q.scene,npc.x+42,npc.y+42);
    else moveToPoint(npc.x+22,npc.y+22);
    toast('往 '+sc.n+' 去 · '+q.n);
  });
}

/* ---------------- 挑战 ---------------- */

export { renderDaily };
