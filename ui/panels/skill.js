/* 山河九渡 · 武学面板 */
import { save } from '../../core/save.js';
import { S } from '../../core/state.js';
import { track } from '../../core/track.js';
import { fmt } from '../../core/util.js';
import { canonicalSect, SECTS } from '../../data/sects.js';
import { checkAch } from '../../systems/achievements.js';
import { tutAdvance } from '../../systems/guide.js';
import { renderHUD } from '../hud.js';
import { renderSheet } from '../sheet.js';
import { toast } from '../toast.js';

function renderSkill(b){
  const sect=SECTS[canonicalSect(S.sect)]||SECTS.luoposhan;
  const sk=sect.skills;
  b.innerHTML='<div class="mini" style="padding:0 2px 10px">'+sect.name+'的武学。练一遍，手熟一分。</div>'+
  sk.map((k,i)=>{
    const lv=S.skLv[i]||1,cost=260*lv*lv;
    return '<div class="row"><div class="ico" style="font-family:var(--serif)">'+k.i+'</div>'+
      '<div class="main"><div class="nm">'+k.n+' <span class="tag">Lv.'+lv+'</span><span class="mini" style="margin-left:4px">法力 '+k.mp+'</span></div>'+
      '<div class="ds">'+k.d+'</div><div class="mini" style="margin-top:3px;color:#8fa39a">'+(k.pw?'威力 '+Math.round(k.pw*100*lv)+'%':'守势 · 不伤敌，回气')+'</div></div>'+
      '<div class="rt"><button class="btn sm '+(lv>=9?'dim':'gold')+'" data-sk="'+i+'" '+(lv>=9?'disabled':'')+'>'+(lv>=9?'已满':'修炼<br>'+fmt(cost))+'</button></div></div>';
  }).join('')+
  '<div class="h2">心法</div><div class="mini" style="line-height:2;padding:0 4px">每重武学，威力加六分。练到第九重，师傅也没什么可教的了。</div>';
  b.querySelectorAll('[data-sk]').forEach(el=>el.onclick=()=>{
    const i=+el.dataset.sk,lv=S.skLv[i]||1,cost=260*lv*lv;
    if(S.gold<cost)return toast('银两不足');
    S.gold-=cost;S.skLv[i]=lv+1;save();
    track('spend',{kind:'skill',currency:'gold',amount:cost,skill:i});
    if(!S.guide.seen.skill)tutAdvance('skill');
    checkAch();renderHUD();renderSheet();toast((SECTS[canonicalSect(S.sect)]||SECTS.luoposhan).skills[i].n+' · 第 '+(lv+1)+' 重');
  });
}

export { renderSkill };
