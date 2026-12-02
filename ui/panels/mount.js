/* 山河九渡 · 马厩面板 */
import { save } from '../../core/save.js';
import { S } from '../../core/state.js';
import { fmt } from '../../core/util.js';
import { mountSVG, toggleMount } from '../../systems/world.js';
import { renderHUD } from '../hud.js';
import { renderSheet } from '../sheet.js';
import { toast } from '../toast.js';

function renderMount(b){
  const spdMul=(1.5+S.mount*.03).toFixed(2);
  b.innerHTML='<div class="card" style="padding:0;overflow:hidden;margin-bottom:12px">'+
    '<div style="height:158px;background:linear-gradient(180deg,#18222b,#0a1016);position:relative;overflow:hidden">'+
    '<div style="position:absolute;inset:0;background:radial-gradient(58% 52% at 50% 72%,rgba(217,180,108,.18),transparent 72%)"></div>'+
    '<div style="position:absolute;left:50%;bottom:2px;transform:translateX(-50%);width:186px;opacity:.96">'+mountSVG()+'</div>'+
    '<div style="position:absolute;left:16px;bottom:12px"><div style="font-family:var(--serif);font-size:21px;letter-spacing:3px;color:#fbf2de">瘦马</div>'+
    '<div class="mini" style="margin-top:3px">马老六说：它不认路，认人。</div></div>'+
    '<div style="position:absolute;right:12px;top:12px;font-size:9px;padding:3px 8px;border-radius:7px;background:rgba(0,0,0,.55);border:1px solid var(--line);color:#f6e2b0">'+(S.mountOn?'已召唤':'未召唤')+'</div></div>'+
    '<div style="padding:12px 14px;display:flex;gap:14px">'+
    '<div><div class="mini">脚力</div><div style="font-family:var(--serif);font-size:18px;color:#f6e2b0">'+spdMul+' 倍</div></div>'+
    '<div><div class="mini">气血</div><div style="font-family:var(--serif);font-size:18px;color:#f6e2b0">+'+S.mount*22+'</div></div>'+
    '<div style="margin-left:auto"><button class="btn sm '+(S.mountOn?'dim':'gold')+'" id="mountGo">'+(S.mountOn?'下马':'召唤')+'</button></div></div>'+
  '</div>'+
  '<div class="h2">喂养</div>'+
  '<div class="row"><div class="ico">'+S.mount+'</div><div class="main"><div class="nm">草料与蹄铁 <span class="tag">'+fmt(600*(S.mount+1))+' 银两</span></div>'+
  '<div class="ds">喂一次，它能多跑一程。脚力 +3%，气血 +22。</div></div>'+
  '<div class="rt"><button class="btn sm gold" id="mountUp">喂养</button></div></div>'+
  '<div class="mini" style="line-height:2;padding:6px 4px">马老六说，别在夜里喂它。\n——问他为什么，他不说。</div>';
  const g=b.querySelector('#mountGo');if(g)g.onclick=()=>{toggleMount();renderSheet()};
  const u=b.querySelector('#mountUp');if(u)u.onclick=()=>{
    const cost=600*(S.mount+1);
    if(S.gold<cost)return toast('银两不足');
    S.gold-=cost;S.mount++;save();renderHUD();renderSheet();toast('马精神了些');
  };
}

export { renderMount };
