/* 山河九渡 · 新手引导 */
import { save } from '../core/save.js';
import { S } from '../core/state.js';
import { $ } from '../core/util.js';
import { openSheet } from '../ui/sheet.js';
import { modal, toast } from '../ui/toast.js';
import { W, moveToPoint, travelTo } from './world.js';

/* ================= 新手引导 ================= */
const GUIDE_STEPS=[
  {t:'先走两步',d:'用左下摇杆，或者点地面。到了青石街上，脚自然会认路。',b:'走两步'},
  {t:'第一场战斗',d:'镇东龙脊山有狼。点它，或者走近，就会开打。',b:'去龙脊山'},
  {t:'升级加点',d:'再打一场，升到 2 级。升级后去修行里点武学。',b:'去历练'},
  {t:'练一门武学',d:'打开修行，进武学，花银两升一重。这就是第一次加点。',b:'去武学'}
];
function guideStep(){
  const s=S.guide.seen;
  if(!s.move)return 0;
  if(!s.battle)return 1;
  if(!s.level)return 2;
  if(!s.skill)return 3;
  return 4;
}
function tutAdvance(k){
  if(S.guide.fin||S.guide.skip||S.guide.seen[k])return;
  S.guide.seen[k]=true;
  save();
  if(k==='move')setTimeout(renderTutorial,320);else renderTutorial();
}
function renderTutorial(){
  const g=$('#guide');if(!g)return;
  document.querySelectorAll('.ent.mob.tut').forEach(e=>e.classList.remove('tut'));
  if(!S.guide||S.guide.fin||S.guide.skip){g.classList.add('hidden');return}
  const step=guideStep();
  if(step>=4){
    S.guide.fin=true;save();g.classList.add('hidden');
    toast('新手引导完成 · 修行面板可重看',1);
    return;
  }
  const c=GUIDE_STEPS[step];
  g.classList.remove('hidden');
  $('#gTitle').textContent=c.t;
  $('#gText').textContent=c.d;
  $('#gAct').textContent=c.b;
  $('#gDots').innerHTML=[0,1,2,3].map(i=>'<i class="'+(i<=step?'on':'')+'"></i>').join('');
  $('#gSkip').onclick=()=>{
    S.guide.skip=true;S.guide.fin=true;save();g.classList.add('hidden');
    toast('已跳过新手引导，修行面板可重看');
  };
  $('#gAct').onclick=()=>{
    if(step===0){
      moveToPoint(W.px+80,W.py+10);
    }else if(step===1||step===2){
      if(S.scene!=='town')travelTo('town',820,790);
      else moveToPoint(840,790);
    }else if(step===3){
      openSheet('skill');
    }
  };
  if(step===1&&S.scene==='town'&&W.mobs){
    const m=W.mobs.find(x=>!x.dead&&x.key==='wolf');
    if(m&&m.el)m.el.classList.add('tut');
  }
}
function tutorialHelp(){
  modal('新手引导','1. 先走两步：摇杆或点地面。\n2. 第一场战斗：去镇东龙脊山点狼。\n3. 升级加点：升到 2 级后去修行。\n4. 练武学：在武学里花银两升一重。\n\n跳过以后也能在这里重看。',[
    {t:'重新引导',gold:1,fn:()=>{
      S.guide={seen:{move:false,battle:false,level:S.lv>1,skill:false},fin:false,skip:false};
      save();renderTutorial();
    }},
    {t:'知道了'}
  ]);
}

export { GUIDE_STEPS, guideStep, renderTutorial, tutAdvance, tutorialHelp };
