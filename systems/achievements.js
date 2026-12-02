/* 山河九渡 · 成就判定与奖励 */
import { save, today } from '../core/save.js';
import { S } from '../core/state.js';
import { ACHIEVEMENTS, ACH_CATS } from '../data/achievements.js';
import { ITEMS } from '../data/items.js';
import { renderHUD } from '../ui/hud.js';
import { renderSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { addItem } from './progression.js';

/* ================= 成就 ================= */
function achRwText(a){
  const p=[];
  if(a.rw.gold)p.push('银两 '+a.rw.gold);
  if(a.rw.jade)p.push('仙玉 '+a.rw.jade);
  if(a.rw.items)Object.keys(a.rw.items).forEach(k=>p.push((ITEMS[k]?ITEMS[k].n:k)+' ×'+a.rw.items[k]));
  return p.join(' · ');
}
function achState(a){
  const p=a.p();
  return {done:!!S.ach.unlocked[a.id],cur:Math.min(p[0],p[1]),need:p[1]};
}
function checkAch(silent){
  if(!S.ach)S.ach={unlocked:{}};
  if(!S.ach.unlocked)S.ach.unlocked={};
  const got=[];
  ACHIEVEMENTS.forEach(a=>{
    if(S.ach.unlocked[a.id])return;
    if(achState(a).cur<a.p()[1])return;
    S.ach.unlocked[a.id]=today();
    if(a.rw.gold)S.gold+=a.rw.gold;
    if(a.rw.jade)S.jade+=a.rw.jade;
    if(a.rw.items)Object.keys(a.rw.items).forEach(k=>addItem(k,a.rw.items[k]));
    got.push(a);
  });
  if(got.length){
    save();renderHUD();
    if(!silent)toast('成就解锁 · '+got.slice(0,2).map(a=>a.n).join('、')+(got.length>2?' 等 '+got.length+' 项':'')+'（奖励已入袋）',1);
    if(!silent&&S.tab==='ach')renderSheet();
  }
}
function renderAch(b){
  checkAch(true);
  const done=ACHIEVEMENTS.filter(a=>S.ach.unlocked[a.id]).length;
  b.innerHTML='<div class="card pad" style="margin-bottom:8px;display:flex;align-items:center;gap:12px">'+
    '<div style="font-family:var(--serif);font-size:30px;color:#f6e2b0">'+done+'</div><div><div class="mini">已解锁成就</div><div style="font-size:10px;color:#8fa39a;margin-top:3px">共 '+ACHIEVEMENTS.length+' 项 · 奖励自动发放</div></div>'+
    '<div style="margin-left:auto;font-size:9px;color:#8fa39a;text-align:right">主线 · 战斗<br>养成 · 收集</div></div>'+
    ACH_CATS.map(cat=>{
      const list=ACHIEVEMENTS.filter(a=>a.cat===cat);
      const n=list.filter(a=>S.ach.unlocked[a.id]).length;
      return '<div class="h2">'+cat+' <em>'+n+' / '+list.length+'</em></div>'+list.map(a=>{
        const st=achState(a);
        return '<div class="row" style="'+(st.done?'border-color:rgba(113,198,164,.3)':'')+'"><div class="ico" style="'+(st.done?'color:#8fe0bd':'')+'">'+(st.done?'✓':'成')+'</div>'+
        '<div class="main"><div class="nm">'+a.n+' <span class="tag '+(st.done?'g':'')+'">'+(st.done?'已得':'未成')+'</span></div>'+
        '<div class="ds">'+a.d+'</div>'+
        (st.done?'':'<div class="pbar" style="height:4px;margin-top:6px"><i style="width:'+(st.cur/st.need*100)+'%"></i></div><div class="mini" style="margin-top:3px">'+st.cur+' / '+st.need+'</div>')+
        '<div class="mini" style="margin-top:3px;color:#c9a15c">奖励：'+achRwText(a)+'</div></div></div>';
      }).join('');
    }).join('');
}

export { achRwText, achState, checkAch, renderAch };
