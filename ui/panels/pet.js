/* 山河九渡 · 灵兽面板 */
import { save } from '../../core/save.js';
import { S } from '../../core/state.js';
import { ART, pick, rand } from '../../core/util.js';
import { SKILLBOOKS } from '../../data/items.js';
import { MOBS } from '../../data/mobs.js';
import { hasItem, useItem } from '../../systems/progression.js';
import { travelTo } from '../../systems/world.js';
import { renderHUD } from '../hud.js';
import { closeSheet, renderSheet } from '../sheet.js';
import { toast } from '../toast.js';

function renderPet(b){
  if(!S.pets.length){
    b.innerHTML='<div class="card" style="height:186px;overflow:hidden;position:relative;margin-bottom:14px">'+
      '<div style="position:absolute;inset:0;background:url('+ART+'mob_fox.jpg) center 26%/cover;opacity:.55;filter:saturate(.85)"></div>'+
      '<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,12,18,.25),rgba(8,12,18,.95))"></div>'+
      '<div style="position:absolute;left:16px;right:16px;bottom:14px">'+
        '<div style="font-family:var(--serif);font-size:20px;letter-spacing:3px;color:#fbf2de">尚未结契</div>'+
        '<div style="font-size:10px;color:#b9c2ba;margin-top:6px;line-height:1.8">气血越低越好抓，满血也能试。\n捕捉耗法力，不耗道具，失败也扣。</div>'+
      '</div>'+
    '</div>'+
    '<button class="btn gold wide lg" id="toWild">去龙脊山找一只</button>'+
    '<div class="h2">可结契妖兽</div>'+
    Object.keys(MOBS).filter(k=>MOBS[k].pet).slice(0,4).map(k=>
      '<div class="row"><div class="ico" style="background:url('+MOBS[k].art+') center 35%/cover;color:transparent;'+(MOBS[k].tint?'filter:'+MOBS[k].tint:'')+'">·</div>'+
      '<div class="main"><div class="nm">'+MOBS[k].n+'</div><div class="ds">Lv.'+Math.max(1,MOBS[k].lv-5)+' 起可捕 · 出没于 Lv.'+MOBS[k].lv+' 以上地界</div></div>'+
      '<div class="rt"><span class="tag">可结契</span></div></div>').join('');
    b.querySelector('#toWild').onclick=()=>{closeSheet();travelTo('bamboo',640,1000);toast('龙脊山里有的是妖')};
    return;
  }
  const p=S.pets[S.petOn];
  b.innerHTML=(p?
    '<div class="card" style="padding:0;overflow:hidden;margin-bottom:12px">'+
      '<div style="height:172px;background:url('+MOBS[p.mob].art+') center 30%/cover;position:relative">'+
        '<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,10,15,.15),rgba(6,10,15,.92))"></div>'+
        '<div style="position:absolute;left:16px;bottom:12px">'+
          '<div style="font-family:var(--serif);font-size:22px;letter-spacing:3px;color:#fbf2de">'+(MOBS[p.mob]?MOBS[p.mob].n:p.name)+'</div>'+
          '<div style="font-size:10px;color:#c9bb9a;margin-top:3px">Lv.'+p.lv+'　资质 '+p.qual.toFixed(2)+'　凶性 '+Math.round(p.lv*6*p.qual)+'</div>'+
        '</div>'+
        '<div style="position:absolute;right:12px;top:12px;font-size:9px;padding:3px 8px;border-radius:7px;background:rgba(0,0,0,.55);border:1px solid var(--line);color:#f6e2b0">出战中</div>'+
      '</div>'+
      '<div style="padding:12px 14px">'+
        '<div class="mini" style="margin-bottom:6px">天赋技能</div>'+
        '<div style="display:flex;gap:6px;flex-wrap:wrap;min-height:24px">'+(p.skills.length?p.skills.map(s=>'<span class="tag g">'+s+'</span>').join(''):'<span class="mini">尚未习得技能，可使用兽诀打书</span>')+'</div>'+
      '</div>'+
    '</div>':'<div class="empty">选择一只灵兽出战</div>')+
  '<div class="grid2" style="margin-bottom:12px">'+
    '<button class="btn gold" id="pWash">洗练资质<br><span style="font-size:9px">280 银两</span></button>'+
    '<button class="btn jade" id="pBook">打书<br><span style="font-size:9px">消耗兽诀</span></button>'+
  '</div>'+
  '<div class="h2">灵兽栏 <em>'+S.pets.length+'/8</em></div>'+
  S.pets.map((x,i)=>
    '<div class="row"><div class="ico" style="background-image:url('+MOBS[x.mob].art+');background-size:cover;background-position:center 35%;color:transparent;'+(MOBS[x.mob].tint?'filter:'+MOBS[x.mob].tint:'')+'">·</div>'+
    '<div class="main"><div class="nm">'+(MOBS[x.mob]?MOBS[x.mob].n:x.name)+' <span class="tag '+(x.qual>1.5?'p':x.qual>1.2?'b':'')+'">资质 '+x.qual.toFixed(2)+'</span></div>'+
    '<div class="ds">Lv.'+x.lv+'　'+(x.skills.length?x.skills.join(' · '):'无技能')+'</div></div>'+
    '<div class="rt"><button class="btn sm '+(S.petOn===i?'dim':'gold')+'" data-on="'+i+'">'+(S.petOn===i?'出战中':'出战')+'</button></div></div>'
  ).join('');
  if(p){
    b.querySelector('#pWash').onclick=()=>{
      if(S.gold<280)return toast('银两不足');
      S.gold-=280;const old=p.qual;p.qual=+(rand(.9,2)).toFixed(2);
      S.counts.wash=(S.counts.wash||0)+1;save();renderSheet();renderHUD();
      toast('资质 '+old.toFixed(2)+' → '+p.qual.toFixed(2));
    };
    b.querySelector('#pBook').onclick=()=>{
      if(!hasItem('book',1))return toast('兽诀不足');
      if(p.skills.length>=4)return toast('技能已满 4 格');
      useItem('book',1);
      const pool=SKILLBOOKS.filter(x=>!p.skills.includes(x));
      const sk=pick(pool);p.skills.push(sk);save();renderSheet();toast('习得兽诀 · '+sk);
    };
  }
  b.querySelectorAll('[data-on]').forEach(el=>el.onclick=()=>{
    S.petOn=+el.dataset.on;save();renderSheet();renderHUD();
  });
}

/* ---------------- 坊市 ---------------- */

export { renderPet };
