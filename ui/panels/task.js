/* 山河九渡 · 任务面板 */
import { today } from '../../core/save.js';
import { sceneById } from '../../core/scene.js';
import { S } from '../../core/state.js';
import { SIDE_QUESTS } from '../../data/quests.js';
import { sideState } from '../../systems/npc.js';
import { currentQuest, goQuest } from '../../systems/quest.js';
import { dailyPts, doSign } from '../../systems/signin.js';
import { moveToPoint, travelTo } from '../../systems/world.js';
import { closeSheet, openSheet } from '../sheet.js';
import { toast } from '../toast.js';

function bindSideRows(b){
  b.querySelectorAll('[data-side]').forEach(el=>el.onclick=()=>{
    const q=SIDE_QUESTS.find(x=>x.id===el.dataset.side);if(!q)return;
    const sc=sceneById(q.scene),npc=(sc.npcs||[]).find(n=>n.id===q.npc)||sc.spawn;
    closeSheet();
    if(S.scene!==q.scene)travelTo(q.scene,npc.x+42,npc.y+42);
    else moveToPoint(npc.x+22,npc.y+22);
    toast('往 '+sc.n+' 去 · '+q.n);
  });
}
function renderTask(b){
  const q=currentQuest(),pts=dailyPts(),signed=S.sign.last===today();
  b.innerHTML=
  '<div class="taskHero">'+
    '<div class="taskKicker">'+q.tag+'</div>'+
    '<div class="taskTitle">'+q.name+'</div>'+
    '<div class="taskDesc">'+q.desc+'</div>'+
    '<div class="pbar" style="height:6px;margin-top:10px"><i style="width:'+q.pct+'%"></i></div>'+
    '<div class="taskMeta"><span>'+sceneById(q.sc||S.scene).n+'</span><span>进度 '+Math.round(q.pct)+'%</span></div>'+
    '<button class="btn gold wide" id="tGo" style="margin-top:11px">'+(q.ended?'回 顾':'前 往')+'</button>'+
  '</div>'+
  sideRowsHTML()+
  '<div class="h2">今日 <em>活跃 '+pts+' / 100</em></div>'+
  '<div class="card pad"><div style="display:flex;align-items:center;gap:10px">'+
    '<div class="bi" style="width:34px;height:34px;border-radius:9px;display:grid;place-items:center;font-family:var(--serif);font-size:15px;color:#f6e2b0;background:rgba(217,180,108,.12);border:1px solid var(--line)">签</div>'+
    '<div style="flex:1;min-width:0"><div style="font-size:12px;color:#f0e4cc">每日签到</div><div class="mini" style="margin-top:2px">'+(signed?'今日已签':'尚未签到')+' · 连续 '+S.sign.streak+' 天</div></div>'+
    '<button class="btn sm '+(signed?'dim':'gold')+'" id="tSign" '+(signed?'disabled':'')+'>'+(signed?'已签':'签到')+'</button>'+
  '</div><div class="grid2" style="margin-top:10px">'+
    '<button class="btn sm" data-nav="daily">日程明细</button>'+
    '<button class="btn sm" data-nav="ach">成就进度</button>'+
  '</div></div>'+
  '<div class="h2">挑战</div><div class="grid2">'+
    '<button class="btn sm" data-nav="fight">挑战总览</button>'+
    '<button class="btn sm" data-nav="seal">封妖</button>'+
    '<button class="btn sm" data-nav="dungeon">秘境</button>'+
    '<button class="btn sm" data-nav="arena">擂台</button>'+
  '</div>';
  b.querySelector('#tGo').onclick=()=>{closeSheet();goQuest()};
  const ts=b.querySelector('#tSign');if(ts)ts.onclick=()=>doSign();
  b.querySelectorAll('[data-nav]').forEach(el=>el.onclick=()=>openSheet(el.dataset.nav));
  bindSideRows(b);
}

function sideRowsHTML(){
  return '<div class="h2">支线 <em>'+SIDE_QUESTS.filter(q=>sideState(q.id).st===2).length+' / '+SIDE_QUESTS.length+'</em></div>'+
  SIDE_QUESTS.map(q=>{
    const st=sideState(q.id);
    const tag=st.st===0?'未接':(st.st===2?'已完成':(st.prog>=q.need?'可交差':'进行中'));
    const desc=st.st===0?q.intro.split('“')[0]:st.st===2?q.done:(q.intro.split('“')[0]+'进度 '+Math.min(st.prog,q.need)+' / '+q.need);
    const btn=st.st===2?'<span class="mini" style="color:#8fe0bd">已了</span>':'<button class="btn sm gold" data-side="'+q.id+'">'+(st.st===0?'去接':(st.prog>=q.need?'去交差':'前往'))+'</button>';
    return '<div class="row"><div class="ico">'+(st.st===2?'✓':'支')+'</div><div class="main"><div class="nm">'+q.n+' <span class="tag '+(st.st===2?'g':'')+'">'+tag+'</span></div><div class="ds">'+desc+'</div></div>'+
    '<div class="rt">'+btn+'</div></div>';
  }).join('');
}

export { bindSideRows, renderTask, sideRowsHTML };
