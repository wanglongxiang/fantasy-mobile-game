/* 山河九渡 · 装备计算、穿脱与锻造 */
import { save } from '../core/save.js';
import { S } from '../core/state.js';
import { pick } from '../core/util.js';
import { AFFIX, EQUIP_NAMES, EQUIP_SLOTS, QUALITY } from '../data/items.js';
import { renderHUD } from '../ui/hud.js';
import { renderSheet } from '../ui/sheet.js';
import { modal, toast } from '../ui/toast.js';
import { checkAch } from './achievements.js';
import { hasItem, useItem } from './progression.js';

function equipTotals(){
  const o={atk:0,def:0,hp:0,crit:0,spd:0};
  EQUIP_SLOTS.forEach(sl=>{
    const it=S.equip[sl.id];if(!it)return;
    const k=1+(it.up||0)*.08;
    o.atk+=it.b.atk*k;o.def+=it.b.def*k;o.hp+=it.b.hp*k;o.crit+=it.b.crit;o.spd+=it.b.spd;
  });
  return o;
}
function equipScore(){
  const o=equipTotals();
  return Math.round(o.atk*2+o.def*1.6+o.hp*.22+o.spd*3+o.crit*420);
}
function gearStat(it){
  const k=1+((it&&it.up)||0)*.08,b=(it&&it.b)||{atk:0,def:0,hp:0,crit:0,spd:0};
  return {atk:Math.round((b.atk||0)*k),def:Math.round((b.def||0)*k),hp:Math.round((b.hp||0)*k),crit:+(((b.crit||0))*100).toFixed(1),spd:Math.round(b.spd||0)};
}
function qualText(it){
  const b=(it&&it.b)||{};
  const a=[];
  if(b.atk)a.push('攻 +'+Math.round(b.atk));
  if(b.def)a.push('防 +'+Math.round(b.def));
  if(b.hp)a.push('血 +'+Math.round(b.hp));
  if(b.crit)a.push('暴 +'+(b.crit*100).toFixed(1)+'%');
  if(b.spd)a.push('速 +'+Math.round(b.spd));
  return a.join('　');
}
const DIFF_LABEL={atk:'攻',def:'防',hp:'血',spd:'速',crit:'暴'};
function gearDiff(it){
  const cur=S.equip[it.slot]?gearStat(S.equip[it.slot]):{atk:0,def:0,hp:0,crit:0,spd:0};
  const me=gearStat(it);
  return ['atk','def','hp','spd','crit'].map(k=>({k,n:DIFF_LABEL[k],v:me[k],d:+(me[k]-cur[k]).toFixed(1)}));
}
function diffInline(it){
  const d=gearDiff(it).filter(x=>x.d!==0);
  if(!d.length)return '<span class="diffSame">与当前装备相当</span>';
  return d.map(x=>'<span class="'+(x.d>0?'diffUp':'diffDown')+'">'+x.n+(x.d>0?'+':'')+x.d+'</span>').join(' ');
}
function compareText(it){
  const cur=S.equip[it.slot],curS=cur?gearStat(cur):{atk:0,def:0,hp:0,crit:0,spd:0},me=gearStat(it);
  const names={atk:'攻击',def:'防御',hp:'气血',spd:'速度',crit:'暴击'};
  let s='当前：'+(cur?cur.name+' +'+(cur.up||0):'空位')+'\n\n';
  ['atk','def','hp','spd','crit'].forEach(k=>{
    const d=+(me[k]-curS[k]).toFixed(1);
    s+=names[k]+' '+curS[k]+' → '+me[k]+'（'+(d>0?'+':'')+d+(k==='crit'?'%':'')+'）\n';
  });
  return s;
}
function wearGear(it){
  if(!it)return;
  const i=S.gear.indexOf(it);if(i<0)return;
  const old=S.equip[it.slot];
  S.equip[it.slot]=it;S.gear.splice(i,1);if(old)S.gear.push(old);
  checkAch(true);save();renderSheet();renderHUD();toast('已装备 '+it.name);
}
function unequipSlot(slot){
  const it=S.equip[slot];if(!it)return;
  S.equip[slot]=null;S.gear.push(it);
  checkAch(true);save();renderSheet();renderHUD();toast('已卸下 '+it.name);
}
function sellValue(it){return Math.round(120*it.q*1.5+(it.up||0)*80)}
function confirmSellGear(it,equipped){
  if(!it)return;
  const g=sellValue(it);
  modal('分解 · '+it.name,'品质：'+QUALITY[it.q].n+'\n分解可得 '+g+' 银两。\n装备不会找回。',[
    {t:'分解',gold:1,fn:()=>{
      if(equipped){EQUIP_SLOTS.forEach(sl=>{if(S.equip[sl.id]===it)S.equip[sl.id]=null})}
      else{const i=S.gear.indexOf(it);if(i>=0)S.gear.splice(i,1)}
      S.gold+=g;save();renderSheet();renderHUD();toast('分解 '+it.name+' · 银两 +'+g);
    }},
    {t:'留着'}
  ]);
}

function makeEquip(slot,q,lv){
  const mul=QUALITY[q].k;
  const base={atk:0,def:0,hp:0,crit:0,spd:0};
  const mainAff=pick(AFFIX.filter(a=>a.k!=='hp'));
  base[mainAff.k]=Math.round((5+lv*1.5)*mul*(mainAff.k==='crit'?0.35:1));
  if(mainAff.k==='crit')base.crit=+(0.02*mul*lv/8).toFixed(3);
  base.hp=Math.round((30+lv*9)*mul);
  const extra=pick(AFFIX);
  if(extra.k!=='crit')base[extra.k]=(base[extra.k]||0)+Math.round((4+lv*1.1)*mul);
  return {slot,q,up:0,name:pick(EQUIP_NAMES[slot])+(q>=2?'·'+(q===3?'仙':q===2?'灵':'素'):''),b:base};
}
function forgeEquip(slot){
  if(!hasItem('forge',2))return toast('玄铁不足');
  if(S.gold<500)return toast('银两不足');
  useItem('forge',2);S.gold-=500;
  const roll=Math.random();
  const q=roll>.96?3:roll>.78?2:roll>.42?1:0;
  const it=makeEquip(slot,q,S.lv);
  S.gear.push(it);save();renderSheet();renderHUD();
  toast('打造出 '+QUALITY[q].n+'「'+it.name+'」');
  if(!S.equip[slot]||(it.q>S.equip[slot].q)){
    modal('打造成功','获得'+QUALITY[q].n+'装备：'+it.name+'\n'+qualText(it),[{t:'立即穿戴',gold:1,fn:()=>{const old=S.equip[slot];S.equip[slot]=it;S.gear.pop();if(old)S.gear.push(old);save();renderSheet();renderHUD()}},{t:'放入行囊'}]);
  }
}

export { DIFF_LABEL, compareText, confirmSellGear, diffInline, equipScore, equipTotals, forgeEquip, gearDiff, gearStat, makeEquip, qualText, sellValue, unequipSlot, wearGear };
