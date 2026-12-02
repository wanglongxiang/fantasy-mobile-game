/* 山河九渡 · 师门差遣 */
import { sceneById } from '../core/scene.js';
import { S } from '../core/state.js';
import { L } from '../data/lore/index.js';
import { MOBS } from '../data/mobs.js';
import { SCENES } from '../data/scenes.js';
import { closeSheet, openSheet } from '../ui/sheet.js';
import { modal, toast } from '../ui/toast.js';
import { B, startBattle } from './battle.js';
import { addExp } from './progression.js';
import { travelTo } from './world.js';

function sectTask(){
  const pool=SCENES.filter(s=>!s.town&&s.lv<=Math.max(2,S.lv+3));
  const sc=pool.length?pool[(S.sectQ.idx+S.lv)%pool.length]:sceneById('bamboo');
  const keys=[];
  (sc.mobs||[]).forEach(g=>{if(MOBS[g.key].lv<=S.lv+6)keys.push(g.key)});
  const mob=keys.length?keys[S.sectQ.idx%keys.length]:'wolf';
  return {sc:sc.id,mob,need:2+(S.sectQ.idx%3),lv:Math.max(2,S.lv+2)};
}
function renderSect(b){
  const t=sectTask(),done=S.sectQ.idx>=20;
  b.innerHTML='<div class="card pad" style="margin-bottom:14px">'+
    '<div style="display:flex;justify-content:space-between;align-items:center"><div class="mini">师门进度</div><div class="mini" style="color:#f6e2b0">'+Math.min(S.sectQ.idx,20)+' / 20 环</div></div>'+
    '<div class="pbar" style="height:7px;margin-top:8px"><i style="width:'+Math.min(100,S.sectQ.idx/20*100)+'%"></i></div>'+
  '</div>'+
  (done?'<div class="empty">今日二十环已尽\n明日再来，师门仍有差遣</div>':
  '<div class="h2">当前差遣</div>'+
  '<div class="card pad" style="margin-bottom:14px">'+
    '<div style="font-family:var(--serif);font-size:19px;letter-spacing:2px;color:#fbf2de">'+(S.sectQ.idx+1)+' · 前往「'+SCENES.find(s=>s.id===t.sc).n+'」</div>'+
    '<div class="mini" style="margin-top:7px">讨伐 '+MOBS[t.mob].n+'　'+Math.min(S.sectQ.prog,t.need)+' / '+t.need+'</div>'+
    '<div class="pbar" style="margin-top:8px"><i style="width:'+Math.min(100,S.sectQ.prog/t.need*100)+'%"></i></div>'+
    '<div class="mini" style="margin-top:10px;color:#8fa39a">换来：修为 '+(120+S.sectQ.idx*30)+'　银两 '+(180+S.sectQ.idx*40)+'　师门记一笔</div>'+
  '</div>'+
  '<button class="btn gold wide lg" id="doSect">前往应战</button>')+
  '<div class="h2">师门说明</div>'+
  '<div class="mini" style="line-height:2;padding:0 4px">每环需击败指定妖兽。二十环为一轮，走完一轮，'+L('characters.master.name','先生')+'会在账本上记一笔。\n手上功夫，还得自己练。</div>'+
  '<div class="grid3" style="grid-template-columns:repeat(3,1fr);margin-top:14px">'+
    '<button class="btn sm" data-link="skill">武学</button>'+
    '<button class="btn sm" data-link="char">修炼</button>'+
    '<button class="btn sm" data-link="mount">马厩</button>'+
  '</div>';
  b.querySelectorAll('[data-link]').forEach(el=>el.onclick=()=>openSheet(el.dataset.link));
  const btn=b.querySelector('#doSect');
  if(btn)btn.onclick=()=>{
    closeSheet();
    const sc=sceneById(t.sc);
    travelTo(t.sc,sc.spawn.x,sc.spawn.y);
    toast('往 '+sc.n+' 去');
    setTimeout(()=>{
      if(B)return;
      startBattle({title:'师门差遣 · 第'+(S.sectQ.idx+1)+'环',sub:'讨伐 '+MOBS[t.mob].n,scene:t.sc,
        waves:[Array(Math.min(2,t.need-S.sectQ.prog)).fill(0).map(()=>({key:t.mob,lv:t.lv}))],
        onWin:()=>{
          S.sectQ.prog++;
          S.counts.sect=(S.counts.sect||0)+1;
          if(S.sectQ.prog>=t.need){
            const rx=110+S.sectQ.idx*24,rg=160+S.sectQ.idx*30;
            addExp(rx);S.gold+=rg;S.guild.contrib++;S.sectQ.idx++;S.sectQ.prog=0;S.sectQ.done++;
            toast('师门第 '+S.sectQ.idx+' 环，交了差');
            if(S.sectQ.idx>=20)setTimeout(()=>modal('师门二十环 · 圆满','二十环走完，天也黑了。\n'+L('characters.master.name','先生')+'把账本合上，说了一句：还行。'),600);
          }
        }});
    },760);
  };
}

/* ---------------- 封妖 ---------------- */

export { renderSect, sectTask };
