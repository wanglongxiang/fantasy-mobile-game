/* 山河九渡 · 抽屉外壳与面板分发 */
import { S } from '../core/state.js';
import { track } from '../core/track.js';
import { $ } from '../core/util.js';
import { renderAch } from '../systems/achievements.js';
import { renderTutorial } from '../systems/guide.js';
import { renderSect } from '../systems/sect.js';
import { renderWorld } from '../systems/world.js';
import { renderArena } from './panels/arena.js';
import { renderBag } from './panels/bag.js';
import { renderChar } from './panels/char.js';
import { renderDaily } from './panels/daily.js';
import { renderDungeon } from './panels/dungeon.js';
import { renderEquip } from './panels/equip.js';
import { renderFight } from './panels/fight.js';
import { renderGuild } from './panels/guild.js';
import { renderMap } from './panels/map.js';
import { renderMount } from './panels/mount.js';
import { renderPet } from './panels/pet.js';
import { renderSeal } from './panels/seal.js';
import { renderShop } from './panels/shop.js';
import { renderSkill } from './panels/skill.js';
import { renderTask } from './panels/task.js';

/* ================= 抽屉渲染 ================= */
const SHEET_META={
  char:['修行','CULTIVATION'],bag:['行囊','INVENTORY'],pet:['灵兽','SPIRIT BEASTS'],
  shop:['坊市','MARKET'],daily:['日程','DAILY SCHEDULE'],fight:['挑战','CHALLENGE'],
  sect:['师门差遣','SECT MISSIONS'],seal:['封妖','SEAL DEMONS'],dungeon:['秘境','DUNGEONS'],
  arena:['擂台','ARENA'],map:['山河舆图','WORLD MAP'],guild:['漕河帮','GUILD'],
  mount:['马厩','STABLE'],skill:['门派武学','SKILLS'],forge:['铁匠铺','FORGE'],ach:['成就','ACHIEVEMENTS'],
  task:['任务','QUESTS'],equip:['装备','EQUIPMENT']
};
function openSheet(tab){
  S.tab=tab;
  if(['shop','forge','guild','char','equip','task'].includes(tab))track('panel_view',{panel:tab,scene:S.scene,lv:S.lv});
  const m=SHEET_META[tab]||['面板',''];
  $('#shTitle').textContent=m[0];$('#shSub').textContent=m[1];
  $('#sheet').classList.add('open');
  document.body.classList.add('sheeting');
  $('#shBody').scrollTop=0;
  renderSheet();
}
function closeSheet(){$('#sheet').classList.remove('open');document.body.classList.remove('sheeting');S.tab=null;renderWorld();renderTutorial()}
$('#shClose').onclick=closeSheet;
function renderSheet(){
  const b=$('#shBody'),f=$('#shFoot');
  f.innerHTML='';f.style.display='none';
  const fn={char:renderChar,bag:renderBag,pet:renderPet,shop:renderShop,daily:renderDaily,
    fight:renderFight,sect:renderSect,seal:renderSeal,dungeon:renderDungeon,arena:renderArena,map:renderMap,
    guild:renderGuild,mount:renderMount,skill:renderSkill,ach:renderAch,task:renderTask,equip:renderEquip}[S.tab];
  if(fn)fn(b,f);
}

export { SHEET_META, closeSheet, openSheet, renderSheet };
