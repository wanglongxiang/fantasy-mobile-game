/* 山河九渡 · 行囊面板 */
import { save } from '../../core/save.js';
import { S } from '../../core/state.js';
import { EQUIP_SLOTS, EQUIP_SOURCE, ITEMS, QUALITY } from '../../data/items.js';
import { compareText, confirmSellGear, diffInline, equipScore, gearStat, wearGear } from '../../systems/equipment.js';
import { addExp, hatchEgg, stats, useItem } from '../../systems/progression.js';
import { renderHUD } from '../hud.js';
import { eqIcon, itemIcon } from '../icons.js';
import { renderSheet } from '../sheet.js';
import { modal, toast } from '../toast.js';

const CATS=[['dan','丹药'],['cai','材料'],['ling','灵兽'],['eq','装备']];
const STAT_ROWS=[['atk','攻击'],['def','防御'],['hp','气血'],['spd','速度'],['crit','暴击']];
let bagTab='dan';
function setBagTab(t){bagTab=t}

function itemCell(k){
  const it=ITEMS[k],n=S.bag[k]||0;
  return '<button class="bagCell" type="button" data-it="'+k+'">'+
    '<span class="bagCnt">×'+n+'</span>'+
    '<span class="bagIc">'+itemIcon(k)+'</span>'+
    '<span class="bagName">'+it.n+'</span>'+
  '</button>';
}
function gearCell(it,i){
  const sl=EQUIP_SLOTS.find(x=>x.id===it.slot)||{n:'装备'};
  return '<button class="gearCell q'+it.q+'" type="button" data-gear="'+i+'">'+
    '<span class="gearUp">+'+((it.up||0))+'</span>'+
    '<span class="gearIc">'+eqIcon(it.slot,it.q)+'</span>'+
    '<span class="gearName">'+it.name+'</span>'+
    '<span class="gearSlot">'+sl.n+'</span>'+
  '</button>';
}
function renderBag(b){
  const tab=bagTab;
  const tabs='<div class="tabs bagTabs">'+CATS.map(t=>'<button class="tab '+(tab===t[0]?'on':'')+'" data-bt="'+t[0]+'">'+t[1]+
    (t[0]==='eq'&&S.gear.length?' <i>'+S.gear.length+'</i>':'')+'</button>').join('')+'</div>';
  let body='';
  if(tab==='eq'){
    const worn=EQUIP_SLOTS.filter(sl=>S.equip[sl.id]).length;
    body='<div class="bagGearTop"><span>装备评分 '+equipScore()+'</span><span>已装备 '+worn+' / 6</span></div>'+
      (S.gear.length?'<div class="gearGrid">'+S.gear.map(gearCell).join('')+'</div>':
        '<div class="empty">行囊里还没有备用装备\n去坊市铁匠处打一件，或下趟秘境</div>');
  }else{
    const keys=Object.keys(ITEMS).filter(k=>ITEMS[k].cat===tab&&(S.bag[k]||0)>0);
    body=keys.length?'<div class="bagGrid">'+keys.map(itemCell).join('')+'</div>':
      '<div class="empty">这一栏还空着\n去坊市转转，或者下趟秘境</div>';
  }
  b.innerHTML=tabs+body;
  b.querySelectorAll('[data-bt]').forEach(el=>el.onclick=()=>{bagTab=el.dataset.bt;renderSheet()});
  b.querySelectorAll('[data-it]').forEach(el=>el.onclick=()=>openItem(el.dataset.it));
  b.querySelectorAll('[data-gear]').forEach(el=>{
    const it=S.gear[+el.dataset.gear];if(it)el.onclick=()=>openGear(it);
  });
}

function openItem(k){
  const it=ITEMS[k];if(!it)return;
  const n=S.bag[k]||0;
  const catName=(CATS.find(x=>x[0]===it.cat)||['','物品'])[1];
  const usable=it.use||k==='exp'||k==='egg';
  const body='<div class="mdet">'+
    '<div class="mdetHero">'+itemIcon(k,'xl')+
      '<div class="mdetHead"><div class="mdetName">'+it.n+'</div>'+
        '<div class="mdetTags"><span class="tag">'+catName+'</span><span class="tag">持有 ×'+n+'</span></div>'+
      '</div>'+
    '</div>'+
    '<div class="mdetSec"><div class="mdetH">说明</div><div class="mdetP">'+it.d+'</div></div>'+
    '<div class="mdetSec"><div class="mdetH">来源</div><div class="mdetP">'+it.src+'</div></div>'+
  '</div>';
  const btns=usable?[{t:'使用',gold:1,fn:()=>useFromBag(k)},{t:'关闭'}]:[{t:'关闭'}];
  modal(it.n,body,btns,{html:true});
}
function useFromBag(k){
  const it=ITEMS[k];if(!it)return;
  if(it.use==='hp'){
    const st=stats();S.hp=Math.min(st.hp,S.hp+st.hp*.35);useItem(k);save();renderHUD();renderSheet();toast('气血回复');return;
  }
  if(it.use==='mp'){
    const st=stats();S.mp=Math.min(st.mp,S.mp+st.mp*.4);useItem(k);save();renderHUD();renderSheet();toast('法力回复');return;
  }
  if(k==='exp'){useItem(k);addExp(400);save();renderSheet();renderHUD();toast('修为 +400');return}
  if(k==='egg'){useItem(k);hatchEgg();return}
  toast(it.n+' 暂时用不上');
}

function openGear(it){
  const q=QUALITY[it.q],sl=EQUIP_SLOTS.find(x=>x.id===it.slot)||{n:'装备'},st=gearStat(it);
  const rows=STAT_ROWS.map(x=>{
    const k=x[0],v=k==='crit'?Number(st[k]).toFixed(1)+'%':String(st[k]);
    return '<div class="mstatRow"><span>'+x[1]+'</span><span class="mv"><b>'+v+'</b></span></div>';
  }).join('');
  const body='<div class="mdet">'+
    '<div class="mdetHero">'+eqIcon(it.slot,it.q,'xl')+
      '<div class="mdetHead"><div class="mdetName" style="color:'+q.c+'">'+it.name+'</div>'+
        '<div class="mdetTags"><span class="tag" style="color:'+q.c+';border-color:'+q.c+'66">'+q.n+'</span>'+
        '<span class="tag">强化 +'+((it.up||0))+'</span><span class="tag">'+sl.n+'</span></div>'+
      '</div>'+
    '</div>'+
    '<div class="mdetSec"><div class="mdetH">属性</div><div class="mstatList">'+rows+'</div>'+
      '<div class="mdetDiff">对比当前：'+diffInline(it)+'</div></div>'+
    '<div class="mdetSec"><div class="mdetH">来源</div><div class="mdetP">'+EQUIP_SOURCE+'</div></div>'+
  '</div>';
  modal(it.name,body,[
    {t:'穿戴',gold:1,fn:()=>wearGear(it)},
    {t:'属性对比',fn:()=>modal('属性对比 · '+it.name,compareText(it),[{t:'立即穿戴',gold:1,fn:()=>wearGear(it)},{t:'关闭'}])},
    {t:'分解',fn:()=>confirmSellGear(it,false)},
    {t:'关闭'}
  ],{html:true});
}

export { renderBag, setBagTab };
