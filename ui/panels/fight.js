/* 山河九渡 · 挑战面板 */
import { S } from '../../core/state.js';
import { L } from '../../data/lore/index.js';
import { startGhost } from '../../systems/quest.js';
import { closeSheet, openSheet } from '../sheet.js';
import { toast } from '../toast.js';
import { bindEchoes, echoHTML } from './arena.js';

function renderFight(b){
  const rows=[
    {t:'师门差遣',d:'第 '+(S.sectQ.idx+1)+' / 20 环。'+L('characters.master.name','先生')+'记着账。',i:'门',fn:()=>{closeSheet();openSheet('sect')}},
    {t:'夜巡抓鬼',d:'十轮夜路。'+L('characters.ghost.name','陈暖树')+'提灯在前。',i:'鬼',fn:()=>{closeSheet();startGhost()},tag:'今日 '+Math.min(S.counts.ghost,1)+'/1'},
    {t:'封妖',d:'替守境人关门。门后头的东西，不老。',i:'妖',fn:()=>{closeSheet();openSheet('seal')},tag:'今日 '+Math.min(S.counts.seal,3)+'/3'},
    {t:'秘境',d:'守境人开的口子，只开三次。',i:'境',fn:()=>{closeSheet();openSheet('dungeon')}},
    {t:'擂台',d:'曹慈的台子。赢了有积分，输了有伤。',i:'斗',fn:()=>{closeSheet();openSheet('arena')},tag:'积分 '+S.arena.pts},
    {t:'帮派差事',d:'落魄山的货，夜里走。',i:'帮',fn:()=>{closeSheet();openSheet('guild')},tag:'贡献 '+S.guild.contrib},
    {t:'野外',d:'走出镇子，遇上什么算什么。',i:'野',fn:()=>{closeSheet();toast('往东走，或者往南坐船')}}
  ];
  b.innerHTML='<div class="h2">手上的事</div>'+rows.map((r,i)=>
    '<div class="row"><div class="ico">'+r.i+'</div><div class="main"><div class="nm">'+r.t+(r.tag?' <span class="tag">'+r.tag+'</span>':'')+'</div><div class="ds">'+r.d+'</div></div>'+
    '<div class="rt"><button class="btn sm gold" data-f="'+i+'">前往</button></div></div>').join('')+
    (S.ended?echoHTML():'');
  b.querySelectorAll('[data-f]').forEach(el=>el.onclick=()=>rows[+el.dataset.f].fn());
  bindEchoes(b);
}

/* ---------------- 师门 ---------------- */

export { renderFight };
