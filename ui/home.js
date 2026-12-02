/* 山河九渡 · 首页入口与红点 */
import { today } from '../core/save.js';
import { S } from '../core/state.js';
import { $ } from '../core/util.js';
import { GUILD_SHOP } from '../data/guild.js';
import { SIDE_QUESTS } from '../data/quests.js';
import { sideState } from '../systems/npc.js';
import { dailyPts } from '../systems/signin.js';
import { closeDlg, dlgState } from './dialogue.js';
import { navIcon } from './icons.js';
import { openSheet } from './sheet.js';

function renderHomeUI(){
  const rail=$('#homeRail'),dock=$('#dockBar');if(!rail||!dock)return;
  const mk=(list,cls)=>list.map(x=>'<button class="'+cls+'" data-panel="'+x[0]+'"><span class="hi">'+navIcon(x[0])+'</span><em>'+x[1]+'</em><i class="bdg" id="bdg-'+x[0]+'"></i></button>').join('');
  rail.innerHTML=mk([['pet','灵兽'],['equip','装备'],['skill','武学'],['bag','行囊'],['task','任务']],'homeBtn');
  dock.innerHTML=mk([['daily','日程'],['fight','挑战'],['shop','坊市'],['guild','帮派'],['map','舆图']],'dockBtn');
  document.querySelectorAll('#homeRail [data-panel],#dockBar [data-panel]').forEach(el=>{
    el.onclick=()=>{if(dlgState)closeDlg();openSheet(el.dataset.panel)};
  });
}
function setBadge(panel,txt){
  const el=document.getElementById('bdg-'+panel);if(!el)return;
  el.textContent=txt||'';
}
function renderEntryBadges(){
  if(!S)return;
  setBadge('pet',S.pets.length?String(S.pets.length):'');
  setBadge('equip',S.gear.length?String(Math.min(99,S.gear.length)):'');
  const sideReady=SIDE_QUESTS.filter(q=>{const st=sideState(q.id);return st.st===0||(st.st===1&&st.prog>=q.need)}).length;
  const taskReady=sideReady+(S.main.ready?1:0);
  setBadge('task',taskReady?String(taskReady):'');
  const claimed=(S.daily&&S.daily.claimed)||[];
  const chest=!claimed.includes(0)&&dailyPts()>=30||!claimed.includes(1)&&dailyPts()>=60||!claimed.includes(2)&&dailyPts()>=100;
  setBadge('daily',(S.sign.last!==today()||chest)?'!':'');
  const canGuild=GUILD_SHOP.some(it=>(S.guild.bought[it.id]||0)<it.lim&&S.guild.contrib>=it.cost);
  setBadge('guild',canGuild?'!':'');
}

export { renderEntryBadges, renderHomeUI, setBadge };
