/* 山河九渡 · 舆图面板 */
import { S } from '../../core/state.js';
import { SCENES } from '../../data/scenes.js';
import { travelTo } from '../../systems/world.js';
import { closeSheet } from '../sheet.js';
import { toast } from '../toast.js';

function renderMap(b){
  b.innerHTML='<div class="mini" style="padding:0 2px 10px">'+SCENES.length+' 处地界。走得到的地方，脚会告诉你；走不到的，图上也没有。</div>'+
  '<div class="grid2">'+SCENES.map(s=>{
    const lock=S.lv<s.lv;
    return '<button class="scCard" style="background-image:url('+s.art+')" data-sc="'+s.id+'">'+
      '<div class="t"><div class="n">'+s.n+'</div><div class="l">Lv.'+s.lv+'　'+s.d+'</div></div>'+
      (lock?'<div class="lk">需 Lv.'+s.lv+'</div>':'')+
    '</button>'
  }).join('')+'</div>';
  b.querySelectorAll('[data-sc]').forEach(el=>el.onclick=()=>{
    const s=SCENES.find(x=>x.id===el.dataset.sc);
    if(S.lv<s.lv)return toast('境界不足，需 Lv.'+s.lv);
    closeSheet();travelTo(s.id,s.spawn.x,s.spawn.y);toast('往 '+s.n+' 去');
  });
}

/* ---------------- 帮派 / 马厩 / 武学 ---------------- */

export { renderMap };
