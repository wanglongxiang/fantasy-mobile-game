/* 山河九渡 · 每日积分与签到 */
import { S } from '../core/state.js';
import { track } from '../core/track.js';
import { DAILY, ITEMS } from '../data/items.js';
import { claimSign, signIndex } from '../services/signin.js';
import { renderHUD } from '../ui/hud.js';
import { renderSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { checkAch } from './achievements.js';

function dailyPts(){
  let p=0;
  DAILY.forEach(d=>{if((S.counts[d.id]||0)>=d.need)p+=d.pt});
  return Math.min(100,p);
}

/* ================= 每日签到 ================= */
function yestStr(){
  const d=new Date();d.setDate(d.getDate()-1);
  return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
}
function signIdx(){
  return signIndex();
}
function signRwText(r){
  const p=[];
  if(r.gold)p.push('银两 '+r.gold);
  if(r.jade)p.push('仙玉 '+r.jade);
  if(r.items)Object.keys(r.items).forEach(k=>p.push((ITEMS[k]?ITEMS[k].n:k)+' ×'+r.items[k]));
  return p.join(' · ');
}
function doSign(){
  const streak=claimSign();
  if(!streak)return toast('今日已经签过了');
  checkAch(true);renderHUD();renderSheet();
  track('sign',{streak});
  toast('签到 · 连续 '+streak+' 天',1);
}

export { dailyPts, doSign, signIdx, signRwText, yestStr };
