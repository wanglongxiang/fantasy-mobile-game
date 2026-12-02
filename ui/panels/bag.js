/* 山河九渡 · 行囊面板 */
import { save } from '../../core/save.js';
import { S } from '../../core/state.js';
import { ITEMS, QUALITY } from '../../data/items.js';
import { compareText, confirmSellGear, diffInline, wearGear } from '../../systems/equipment.js';
import { addExp, hatchEgg, stats, useItem } from '../../systems/progression.js';
import { renderHUD } from '../hud.js';
import { eqIcon } from '../icons.js';
import { openSheet, renderSheet } from '../sheet.js';
import { modal, toast } from '../toast.js';
import { setEquipFilter } from './equip.js';

function renderBag(b,f){
  const items=Object.keys(S.bag).filter(k=>ITEMS[k]&&S.bag[k]>0);
  b.innerHTML=
  '<div class="h2">丹药材料 <em>'+items.length+' 种</em></div>'+
  '<div class="slots">'+(items.length?items.map(k=>{
    const it=ITEMS[k];
    return '<button class="slot" data-it="'+k+'"><div class="g">'+it.i+'</div><div>'+it.n+'</div><div class="cnt">×'+S.bag[k]+'</div></button>'
  }).join(''):'<div class="empty" style="grid-column:1/-1">行囊空空如也</div>')+'</div>'+
  '<div class="h2">装备 <em>'+S.gear.length+' 件</em></div>'+
  '<button class="btn sm wide" id="toEquip" style="margin-bottom:10px">打开装备管理</button>'+
  (S.gear.length?S.gear.map((it,i)=>
    '<div class="eqRow">'+eqIcon(it.slot,it.q)+
    '<div class="eqBody"><div class="eqName" style="color:'+QUALITY[it.q].c+'">'+it.name+' <span class="mini">+'+(it.up||0)+'</span><span class="tag" style="color:'+QUALITY[it.q].c+';border-color:'+QUALITY[it.q].c+'66">'+QUALITY[it.q].n+'</span></div>'+
    '<div class="eqStats">'+qualText(it)+'</div><div class="eqDiff">对比当前：'+diffInline(it)+'</div>'+
    '<div class="eqActs"><button class="btn sm gold" data-wear="'+i+'">穿戴</button><button class="btn sm" data-cmp="'+i+'">对比</button><button class="btn sm dim" data-sell="'+i+'">分解</button></div></div></div>'
  ).join(''):'<div class="empty">身上空着\n去铁匠铺看看，或下趟秘境</div>');
  b.querySelectorAll('[data-it]').forEach(el=>el.onclick=()=>{
    const k=el.dataset.it,it=ITEMS[k];
    if(it.use==='hp'){
      const st=stats();S.hp=Math.min(st.hp,S.hp+st.hp*.35);useItem(k);toast('气血回复');renderHUD();renderSheet();return;
    }
    if(it.use==='mp'){
      const st=stats();S.mp=Math.min(st.mp,S.mp+st.mp*.4);useItem(k);toast('法力回复');renderHUD();renderSheet();return;
    }
    if(k==='exp'){useItem(k);addExp(400);toast('修为 +400');save();renderSheet();renderHUD();return}
    if(k==='egg'){useItem(k);hatchEgg();return}
    modal(it.n,it.d+'\n当前持有 '+S.bag[k]+' 个');
  });
  b.querySelectorAll('[data-wear]').forEach(el=>el.onclick=()=>wearGear(S.gear[+el.dataset.wear]));
  b.querySelectorAll('[data-cmp]').forEach(el=>el.onclick=()=>{
    const it=S.gear[+el.dataset.cmp];if(!it)return;
    modal('属性对比 · '+it.name,compareText(it),[{t:'立即穿戴',gold:1,fn:()=>wearGear(it)},{t:'再看看'}]);
  });
  b.querySelectorAll('[data-sell]').forEach(el=>el.onclick=()=>confirmSellGear(S.gear[+el.dataset.sell],false));
  const te=b.querySelector('#toEquip');if(te)te.onclick=()=>{setEquipFilter('all',-1);openSheet('equip')};
}
function qualText(it){
  const a=[];
  if(it.b.atk)a.push('攻 +'+Math.round(it.b.atk));
  if(it.b.def)a.push('防 +'+Math.round(it.b.def));
  if(it.b.hp)a.push('血 +'+Math.round(it.b.hp));
  if(it.b.crit)a.push('暴 +'+(it.b.crit*100).toFixed(1)+'%');
  if(it.b.spd)a.push('速 +'+Math.round(it.b.spd));
  return a.join('　');
}

export { qualText, renderBag };
