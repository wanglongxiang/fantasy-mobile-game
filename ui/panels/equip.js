/* 山河九渡 · 装备面板 */
import { S } from '../../core/state.js';
import { EQUIP_SLOTS, EQUIP_SOURCE, QUALITY } from '../../data/items.js';
import { confirmSellGear, equipScore, gearStat, unequipSlot } from '../../systems/equipment.js';
import { upgradeCheck, upgradeEquip, upgradeRate } from '../../systems/progression.js';
import { eqIcon } from '../icons.js';
import { openSheet } from '../sheet.js';
import { modal, toast } from '../toast.js';
import { setBagTab } from './bag.js';

const STAT_ROWS=[['atk','攻击'],['def','防御'],['hp','气血'],['spd','速度'],['crit','暴击']];

function statText(k,v){return k==='crit'?Number(v).toFixed(1)+'%':String(v)}
function slotCell(sl){
  const it=S.equip[sl.id];
  return '<button class="gearCell '+(it?'q'+it.q:'empty')+'" type="button" data-slot="'+sl.id+'">'+
    (it?'<span class="gearUp">+'+((it.up||0))+'</span>':'')+
    '<span class="gearIc">'+eqIcon(sl.id,it?it.q:null)+'</span>'+
    '<span class="gearName">'+(it?it.name:'未装备')+'</span>'+
    '<span class="gearSlot">'+sl.n+'</span>'+
  '</button>';
}
function renderEquip(b){
  const worn=EQUIP_SLOTS.filter(sl=>S.equip[sl.id]).length;
  const stone=(S.bag&&S.bag.stone)||0;
  b.innerHTML=
  '<div class="card pad eqTop">'+
    '<div class="eqTopMain"><div class="mini">装备评分</div><div class="eqScore">'+equipScore()+'</div></div>'+
    '<div class="eqTopSide"><div class="mini">六合装束</div><div class="eqSockets">'+worn+' / 6 件</div></div>'+
    '<div class="eqTopSide"><div class="mini">淬石</div><div class="eqSockets">'+stone+' 块</div></div>'+
  '</div>'+
  '<div class="h2">六合装束 <em>点部位查看详情</em></div>'+
  '<div class="gearGrid">'+EQUIP_SLOTS.map(slotCell).join('')+'</div>'+
  '<div class="gearHint">强化每次消耗淬石 ×1 与银两。失败会累积下次成功率，+12 封顶。</div>'+
  '<div class="grid2" style="margin-top:10px">'+
    '<button class="btn sm" id="eqToBag">行囊换装</button>'+
    '<button class="btn sm" id="eqToShop">坊市打造</button>'+
  '</div>';
  b.querySelectorAll('[data-slot]').forEach(el=>el.onclick=()=>openSlotDetail(el.dataset.slot));
  const toBag=b.querySelector('#eqToBag');if(toBag)toBag.onclick=()=>{setBagTab('eq');openSheet('bag')};
  const toShop=b.querySelector('#eqToShop');if(toShop)toShop.onclick=()=>openSheet('shop');
}

function detailBody(it,chk){
  const q=QUALITY[it.q],up=it.up||0;
  const now=gearStat(it),next=up<12?gearStat({b:it.b,up:up+1}):null;
  const statRows=STAT_ROWS.map(r=>{
    const k=r[0],cur=statText(k,now[k]);
    const nx=next?statText(k,next[k]):'';
    return '<div class="mstatRow"><span>'+r[1]+'</span><span class="mv">'+cur+(next?'<i>→</i><b>'+nx+'</b>':'')+'</span></div>';
  }).join('');
  const stone=(S.bag&&S.bag.stone)||0,gold=S.gold||0;
  const needRows=
    '<div class="mneed"><span>淬石</span><b class="'+(chk.lack.stone?'no':'')+'">'+stone+' / '+chk.need.stone+'</b></div>'+
    '<div class="mneed"><span>银两</span><b class="'+(chk.lack.gold?'no':'')+'">'+gold+' / '+chk.need.gold+'</b></div>'+
    '<div class="mneed"><span>成功率</span><b>'+(up>=12?'—':Math.round(upgradeRate(it)*100)+'%')+'</b></div>';
  let lackHtml='';
  if(up>=12){
    lackHtml='<div class="mlack"><b>已至 +12 上限</b><span>这一件已经敲到不能再敲。</span></div>';
  }else if(!chk.ok){
    const lack=[];
    if(chk.lack.stone)lack.push('淬石还差 '+chk.lack.stone+' 块');
    if(chk.lack.gold)lack.push('银两还差 '+chk.lack.gold);
    lackHtml='<div class="mlack"><b>'+lack.join('，')+'</b>'+
      '<span>淬石：坊市材料页 300 银两，签到、封妖与秘境也有掉落。银两：分解装备、任务与每日签到。</span></div>';
  }
  return '<div class="mdet">'+
    '<div class="mdetHero">'+eqIcon(it.slot,it.q,'xl')+
      '<div class="mdetHead"><div class="mdetName" style="color:'+q.c+'">'+it.name+'</div>'+
        '<div class="mdetTags"><span class="tag" style="color:'+q.c+';border-color:'+q.c+'66">'+q.n+'</span>'+
        '<span class="tag">强化 +'+up+'</span><span class="tag">'+EQUIP_SLOTS.find(x=>x.id===it.slot).n+'</span></div>'+
      '</div>'+
    '</div>'+
    '<div class="mdetSec"><div class="mdetH">属性</div><div class="mstatList">'+statRows+'</div></div>'+
    '<div class="mdetSec"><div class="mdetH">来源</div><div class="mdetP">'+EQUIP_SOURCE+'</div></div>'+
    '<div class="mdetSec"><div class="mdetH">'+(up>=12?'强化已满':'强化 +'+(up+1)+' 所需')+'</div>'+needRows+lackHtml+'</div>'+
  '</div>';
}
function openSlotDetail(slot){
  const sl=EQUIP_SLOTS.find(x=>x.id===slot),it=S.equip[slot];
  if(!sl)return;
  if(!it){
    modal(sl.n+' · 空位','这一处还空着。\n去行囊挑一件，或到坊市打一件新的。',[
      {t:'去行囊换装',gold:1,fn:()=>{setBagTab('eq');openSheet('bag')}},
      {t:'去坊市打造',fn:()=>openSheet('shop')},
      {t:'关闭'}
    ]);
    return;
  }
  const chk=upgradeCheck(it),up=it.up||0;
  const btns=[];
  if(up>=12)btns.push({t:'已至 +12 上限',disabled:true});
  else if(chk.ok)btns.push({t:'强化 +'+(up+1),gold:1,fn:()=>doUpgrade(slot)});
  else btns.push({t:chk.lack.stone?'缺淬石 '+chk.lack.stone:'缺银两 '+chk.lack.gold,disabled:true});
  btns.push({t:'卸下',fn:()=>{unequipSlot(slot);toast('已卸下 · '+it.name)}});
  btns.push({t:'分解',fn:()=>confirmSellGear(it,true)});
  btns.push({t:'关闭'});
  modal(it.name+' · 详情',detailBody(it,chk),btns,{html:true});
}
function doUpgrade(slot){
  const r=upgradeEquip(slot);
  if(!r.ok){openSlotDetail(slot);return}
  const it=S.equip[slot];
  const rows=STAT_ROWS.map(x=>{
    const k=x[0],a=statText(k,r.before[k]),z=statText(k,r.after[k]);
    return '<div class="mstatRow"><span>'+x[1]+'</span><span class="mv">'+a+(r.success?'<i>→</i><b class="up">'+z+'</b>':'')+'</span></div>';
  }).join('');
  if(r.success){
    const d=r.delta,parts=[];
    if(d.atk)parts.push('攻 +'+d.atk);
    if(d.def)parts.push('防 +'+d.def);
    if(d.hp)parts.push('血 +'+d.hp);
    modal('强化成功 · +'+r.up,
      '<div class="mres"><div class="mresBig">+'+r.up+'</div>'+
      '<div class="mresName">'+it.name+'</div>'+
      (parts.length?'<div class="mresGain">'+parts.join('　')+'</div>':'')+
      '<div class="mstatList">'+rows+'</div></div>',
      [{t:'继续强化',gold:1,fn:()=>openSlotDetail(slot)},{t:'完成'}],{html:true});
  }else{
    modal('强化未成',
      '<div class="mres"><div class="mresBig fail">未成</div>'+
      '<div class="mresName">'+it.name+' · +'+r.up+'</div>'+
      '<div class="mresGain">下次成功率 '+Math.round(upgradeRate(it)*100)+'%，淬石与银两已耗。</div>'+
      '<div class="mstatList">'+rows+'</div></div>',
      [{t:'再试一次',gold:1,fn:()=>openSlotDetail(slot)},{t:'完成'}],{html:true});
  }
}

export { renderEquip };
