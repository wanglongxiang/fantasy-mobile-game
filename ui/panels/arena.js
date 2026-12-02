/* 山河九渡 · 擂台面板 */
import { S } from '../../core/state.js';
import { AI_KIND, ARENA_FOES, ECHOES } from '../../data/arena.js';
import { startArena, startEcho } from '../../systems/arena.js';
import { closeSheet } from '../sheet.js';

function arenaOffers(){
  const d=new Date();
  const seed=d.getFullYear()*372+d.getMonth()*31+d.getDate()+Math.floor(S.arena.pts/40);
  return [0,1,2].map(i=>ARENA_FOES[(seed+i*3)%ARENA_FOES.length]);
}
function echoHTML(){
  return '<div class="h2">旧人重会 <em>胜 '+(S.echoWins||0)+'</em></div>'+
  '<div class="mini" style="padding:0 2px 9px;line-height:1.9">主线已了。这些人还在原处等你，随时可以再试一场，不限次数。</div>'+
  ECHOES.map((e,i)=>{
    const lv=Math.max(12,S.lv+e.lv);
    return '<div class="row"><div class="ico">'+e.n.slice(0,1)+'</div><div class="main"><div class="nm">'+e.n+' <span class="tag">Lv.'+lv+'</span> <span class="tag r">'+AI_KIND[e.ai]+'</span></div>'+
    '<div class="ds">'+e.t+' · '+e.d+'</div></div>'+
    '<div class="rt"><button class="btn sm jade" data-echo="'+i+'">再会</button></div></div>';
  }).join('');
}
function bindEchoes(b){
  b.querySelectorAll('[data-echo]').forEach(el=>el.onclick=()=>{
    closeSheet();startEcho(ECHOES[+el.dataset.echo].id);
  });
}
function renderArena(b){
  const foes=arenaOffers();
  b.innerHTML='<div class="card pad" style="margin-bottom:12px;display:flex;align-items:center;gap:14px">'+
    '<div style="font-family:var(--serif);font-size:32px;color:#f6e2b0">'+S.arena.pts+'</div>'+
    '<div><div class="mini">台上的分</div><div style="font-size:10px;color:#8fa39a;margin-top:3px">胜 '+S.arena.wins+'　负 '+S.arena.lose+'</div></div>'+
    '<div style="margin-left:auto;font-size:9px;color:#8fa39a;text-align:right">今日 '+Math.min(S.counts.arena,5)+'/5<br>多了伤身</div>'+
  '</div>'+
  '<div class="h2">台上的人 <em>各有套路</em></div>'+
  (S.counts.arena>=5?'<div class="empty">今日五场已满\n霍七说：回去睡</div>':
  foes.map((f,i)=>{
    const lv=Math.max(3,S.lv+f.lv);
    return '<div class="row"><div class="ico">'+f.n.slice(0,1)+'</div><div class="main"><div class="nm">'+f.n+' <span class="tag">Lv.'+lv+'</span> <span class="tag r">'+AI_KIND[f.ai]+'</span></div>'+
    '<div class="ds">'+f.d+'</div></div>'+
    '<div class="rt"><button class="btn sm gold" data-ar="'+i+'">上台</button></div></div>'
  }).join(''))+
  (S.ended?echoHTML():'');
  b.querySelectorAll('[data-ar]').forEach(el=>el.onclick=()=>{
    const f=foes[+el.dataset.ar];
    closeSheet();startArena(f.id,Math.max(3,S.lv+f.lv));
  });
  bindEchoes(b);
}

/* ---------------- 舆图 ---------------- */

export { arenaOffers, bindEchoes, echoHTML, renderArena };
