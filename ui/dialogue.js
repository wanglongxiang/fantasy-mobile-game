/* 山河九渡 · 对话面板 */
import { sfx } from '../core/audio.js';
import { save } from '../core/save.js';
import { S } from '../core/state.js';
import { $ } from '../core/util.js';
import { L } from '../data/lore/index.js';
import { SIDE_QUESTS } from '../data/quests.js';
import { doNpcAct, sideState } from '../systems/npc.js';
import { finishEpilogue, mainEvent } from '../systems/quest.js';
import { W, hideSay } from '../systems/world.js';

/* ================= 对话 ================= */
let dlgState=null,typing=false,typeTimer=null;
function talk(npc){
  if(W.paused||dlgState||!npc)return;
  hideSay();
  S.counts.talk=(S.counts.talk||0)+1;
  if(npc.act==='side'){
    const q=SIDE_QUESTS.find(x=>x.id===npc.side);
    const st=q?sideState(q.id):null;
    if(q&&st&&(st.st===2||(st.st===1&&st.prog>=q.need))){
      npc._met=true;
      return doNpcAct(npc);
    }
  }
  if(S.epi===1&&npc.id==='master'){
    npc._met=true;
    dlgState={lines:L('meta.epilogue.lines',[]).slice(),i:0,npc,epi:true};
    showDlg(npc.n);
    return;
  }
  const first=!npc._met;
  const raw=first?npc.dlg:(npc.dlg2||npc.dlg);
  const lines=Array.isArray(raw)?raw.slice():[];
  npc._met=true;
  if(!lines.length){
    if(npc.act)doNpcAct(npc);
    return;
  }
  dlgState={lines,i:0,npc};
  showDlg(npc.n);
}
function showDlg(who){
  let el=$('#dlg');
  sfx('page');
  document.body.classList.add('dlging');
  if(!el){el=document.createElement('div');el.id='dlg';el.className='dlg';$('#app').appendChild(el)}
  el.style.display='block';
  el.innerHTML='<div class="who">'+who+'</div><div class="txt" id="dlgTxt"></div><div class="next" id="dlgNext">轻触继续 ›</div>';
  const st=dlgState;
  typeText(st.lines[0]);
  el.onclick=()=>{
    if(typing){finishTyping();return}
    st.i++;
    if(st.i>=st.lines.length){
      el.style.display='none';dlgState=null;
      document.body.classList.remove('dlging');
      save();
      const before=S.main.idx;
      mainEvent('talk',st.npc.id);
      const advanced=S.main.idx!==before;
      if(st.epi){finishEpilogue();return}
      if(!advanced&&st.npc.act)doNpcAct(st.npc);
    }else typeText(st.lines[st.i]);
  };
}
function closeDlg(){const el=$('#dlg');if(el)el.style.display='none';dlgState=null;document.body.classList.remove('dlging');clearInterval(typeTimer);typing=false}
function typeText(t){
  const box=$('#dlgTxt');if(!box)return;
  t=String(t==null?'':t);
  box.textContent='';typing=true;let i=0;
  clearInterval(typeTimer);
  typeTimer=setInterval(()=>{
    box.textContent=t.slice(0,++i);
    if(i>=t.length){clearInterval(typeTimer);typing=false}
  },28);
}
function finishTyping(){
  if(!dlgState)return;
  clearInterval(typeTimer);typing=false;
  const box=$('#dlgTxt');if(box)box.textContent=dlgState.lines[dlgState.i];
}

export { closeDlg, dlgState, finishTyping, showDlg, talk, typeText, typeTimer, typing };
