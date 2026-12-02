/* 山河九渡 · 装备面板 */
import { S } from '../../core/state.js';
import { EQUIP_SLOTS, QUALITY } from '../../data/items.js';
import { compareText, confirmSellGear, diffInline, equipScore, unequipSlot, wearGear } from '../../systems/equipment.js';
import { upgradeEquip } from '../../systems/progression.js';
import { eqIcon } from '../icons.js';
import { renderSheet } from '../sheet.js';
import { modal } from '../toast.js';
import { qualText } from './bag.js';

let equipFilter='all',equipQ=-1;
function setEquipFilter(filter,q){equipFilter=filter;equipQ=q}
function renderEquip(b){
  const list=S.gear.filter(it=>(equipFilter==='all'||it.slot===equipFilter)&&(equipQ<0||it.q===equipQ))
    .sort((a,b)=>b.q-a.q||(b.up||0)-(a.up||0));
  const slotTabs=[['all','全部']].concat(EQUIP_SLOTS.map(sl=>[sl.id,sl.n]));
  const qTabs=[[-1,'全部'],[0,'凡品'],[1,'良品'],[2,'珍品'],[3,'仙品']];
  b.innerHTML=
  '<div class="card pad" style="margin-bottom:8px;display:flex;align-items:center;gap:12px">'+
    '<div><div class="mini">装备评分</div><div style="font-family:var(--serif);font-size:26px;color:#f6e2b0;line-height:1.15">'+equipScore()+'</div></div>'+
    '<div><div class="mini">六合装束</div><div style="font-size:11px;color:#cdbf9d;margin-top:3px">'+EQUIP_SLOTS.filter(sl=>S.equip[sl.id]).length+' / 6 件</div></div>'+
    '<div style="margin-left:auto;text-align:right"><div class="mini">行囊装备</div><div style="font-size:11px;color:#cdbf9d;margin-top:3px">'+S.gear.length+' 件</div></div>'+
  '</div>'+
  '<div class="h2">六合装束 <em>点部位查看</em></div>'+
  '<div class="eqGrid">'+EQUIP_SLOTS.map(sl=>{
    const it=S.equip[sl.id];
    return '<button class="eqSlotCard'+(it?'':' noq')+'" data-slot="'+sl.id+'">'+eqIcon(sl.id,it?it.q:null)+
      '<span class="slotLabel">'+sl.n+'</span><span class="slotItem">'+(it?it.name+' +'+(it.up||0):'未装备')+'</span></button>';
  }).join('')+'</div>'+
  '<div class="h2">行囊装备 <em>'+list.length+' / '+S.gear.length+'</em></div>'+
  '<div class="tabs" style="padding-bottom:6px">'+slotTabs.map(t=>'<button class="tab '+(equipFilter===t[0]?'on':'')+'" data-eqf="'+t[0]+'" style="padding:5px 10px;font-size:10.5px">'+t[1]+'</button>').join('')+'</div>'+
  '<div class="tabs" style="padding-bottom:10px">'+qTabs.map(t=>'<button class="tab '+(equipQ===t[0]?'on':'')+'" data-eqq="'+t[0]+'" style="padding:4px 10px;font-size:10px">'+t[1]+'</button>').join('')+'</div>'+
  (list.length?list.map(it=>{
    const qi=QUALITY[it.q];
    return '<div class="eqRow">'+eqIcon(it.slot,it.q)+
      '<div class="eqBody"><div class="eqName" style="color:'+qi.c+'">'+it.name+' <span class="mini">+'+(it.up||0)+'</span> <span class="tag" style="color:'+qi.c+';border-color:'+qi.c+'66">'+qi.n+'</span></div>'+
      '<div class="eqStats">'+qualText(it)+'</div>'+
      '<div class="eqDiff">对比当前：'+diffInline(it)+'</div>'+
      '<div class="eqActs"><button class="btn sm gold" data-wear="'+S.gear.indexOf(it)+'">穿戴</button>'+
      '<button class="btn sm" data-cmp="'+S.gear.indexOf(it)+'">属性对比</button>'+
      '<button class="btn sm dim" data-sell="'+S.gear.indexOf(it)+'">分解</button></div></div></div>';
  }).join(''):'<div class="empty">这一栏还空着\n去铁匠铺打造，或下趟秘境</div>');
  b.querySelectorAll('[data-slot]').forEach(el=>el.onclick=()=>{
    const id=el.dataset.slot,it=S.equip[id],sl=EQUIP_SLOTS.find(x=>x.id===id);
    if(!it)return modal(sl.n+' · 空位','这里还空着。\n去铁匠铺打造，或者从行囊里挑一件。',[
      {t:'去行囊挑选',gold:1,fn:()=>{equipFilter=id;equipQ=-1;renderSheet()}},
      {t:'知道了'}
    ]);
    modal(it.name+' +'+(it.up||0),'品质：'+QUALITY[it.q].n+'\n'+qualText(it)+'\n\n强化上限 +12，失败会累积下次成功率。',[
      {t:'强化',fn:()=>upgradeEquip(id)},
      {t:'卸下',fn:()=>unequipSlot(id)},
      {t:'分解',fn:()=>confirmSellGear(it,true)}
    ]);
  });
  b.querySelectorAll('[data-eqf]').forEach(el=>el.onclick=()=>{equipFilter=el.dataset.eqf;renderSheet()});
  b.querySelectorAll('[data-eqq]').forEach(el=>el.onclick=()=>{equipQ=+el.dataset.eqq;renderSheet()});
  b.querySelectorAll('[data-wear]').forEach(el=>el.onclick=()=>wearGear(S.gear[+el.dataset.wear]));
  b.querySelectorAll('[data-cmp]').forEach(el=>el.onclick=()=>{
    const it=S.gear[+el.dataset.cmp];if(!it)return;
    modal('属性对比 · '+it.name,compareText(it),[{t:'立即穿戴',gold:1,fn:()=>wearGear(it)},{t:'再看看'}]);
  });
  b.querySelectorAll('[data-sell]').forEach(el=>el.onclick=()=>confirmSellGear(S.gear[+el.dataset.sell],false));
}

/* ---------------- 任务总览 ---------------- */

export { renderEquip, setEquipFilter };
