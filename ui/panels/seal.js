/* 山河九渡 · 封妖面板 */
import { rollSeal, today } from '../../core/save.js';
import { S } from '../../core/state.js';
import { MOBS } from '../../data/mobs.js';
import { startBattle } from '../../systems/battle.js';
import { addExp, addItem } from '../../systems/progression.js';
import { mainEvent } from '../../systems/quest.js';
import { closeSheet } from '../sheet.js';
import { toast } from '../toast.js';

function renderSeal(b){
  rollSealIfNeeded();
  b.innerHTML='<div class="mini" style="line-height:1.9;padding:0 2px 10px">封妖司每日只开三扇门。门后的东西，比同阶妖兽硬得多。打赢了，门就关上一年，门里的东西不能结契。</div>'+
  S.seal.list.map((x,i)=>{
    const m=MOBS[x.mob];
    return '<div class="row"><div class="ico" style="background:url('+m.art+') center 35%/cover;color:transparent">·</div>'+
    '<div class="main"><div class="nm">'+m.n+' <span class="tag r">Lv.'+x.lv+'</span></div><div class="ds">'+(x.done?'门已关上':'门还开着。里面的东西在等。')+'</div></div>'+
    '<div class="rt"><button class="btn sm '+(x.done?'dim':'gold')+'" data-seal="'+i+'" '+(x.done?'disabled':'')+'>'+(x.done?'已封':'封印')+'</button></div></div>'
  }).join('');
  b.querySelectorAll('[data-seal]').forEach(el=>el.onclick=()=>{
    const i=+el.dataset.seal,x=S.seal.list[i];
    closeSheet();
    startBattle({title:'封妖 · '+MOBS[x.mob].n,sub:'门后',scene:'demon',waves:[[{key:x.mob,lv:x.lv}]],allowCatch:false,
      onWin:()=>{
        x.done=true;S.counts.seal=(S.counts.seal||0)+1;
        S.gold+=340;addExp(560);addItem('stone',2);addItem('forge',2);
        if(Math.random()<.35)addItem('wash',1);
        toast('门关上了');mainEvent('seal',x.mob);
      }});
  });
}
function rollSealIfNeeded(){
  if(S.seal.day!==today()){rollSeal(S)}
}

/* ---------------- 副本 ---------------- */

export { renderSeal, rollSealIfNeeded };
