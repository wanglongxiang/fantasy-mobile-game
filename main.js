/* 山河九渡 · 应用入口与启动 */
import { auToggle } from './core/audio.js';
import { defaultParty, save } from './core/save.js';
import { sceneById } from './core/scene.js';
import { S } from './core/state.js';
import { $ } from './core/util.js';
import { MAIN } from './data/main.js';
import { MOBS } from './data/mobs.js';
import { SCENES } from './data/scenes.js';
import { canonicalSect, SECTS } from './data/sects.js';
import { B, startBattle } from './systems/battle.js';
import { chatOpen, initChat, renderChat, setChatFilter, toggleChat } from './systems/chat.js';
import { startDungeon } from './systems/dungeon.js';
import { renderTutorial } from './systems/guide.js';
import { startGuild } from './systems/guild.js';
import { stats } from './systems/progression.js';
import { completeChapter, finishEpilogue, goQuest, showEnding, startGhost, startWild, updateQuest } from './systems/quest.js';
import { startArena, startEcho } from './systems/arena.js';
import { setWeather, weatherLoop } from './systems/weather.js';
import { W, bindInput, drawMini, moveToPoint, setScene, snapCamera, toggleMount, travelTo, worldTick } from './systems/world.js';
import { hasLocalSave, loadPlayer } from './services/player.js';
import { showCreate } from './ui/create.js';
import { renderHomeUI } from './ui/home.js';
import { renderHUD } from './ui/hud.js';
import { closeSheet, openSheet } from './ui/sheet.js';import { toast } from './ui/toast.js';

/* ================= 初始化 ================= */
function preloadArt(){
  const first=new Set();
  const cur=sceneById(S.scene)||SCENES[0];
  first.add(cur.art);
  (cur.portals||[]).forEach(p=>{const s=sceneById(p.to);if(s)first.add(s.art)});
  if(SECTS[S.sect])first.add(SECTS[S.sect].art);
  first.forEach(u=>{const im=new Image();im.src=u});
  const rest=[];
  SCENES.forEach(s=>{if(!first.has(s.art))rest.push(s.art)});
  Object.keys(SECTS).forEach(k=>{if(!first.has(SECTS[k].art))rest.push(SECTS[k].art)});
  Object.keys(MOBS).forEach(k=>rest.push(MOBS[k].art));
  const later=[...new Set(rest)].filter(u=>!first.has(u));
  const load=()=>later.forEach(u=>{const im=new Image();im.src=u});
  if('requestIdleCallback' in window)requestIdleCallback(load,{timeout:6000});
  else setTimeout(load,2500);
}
function boot(){
  const fresh=!hasLocalSave();
  loadPlayer();
  const st0=stats();
  if(!S.hp||S.hp>st0.hp)S.hp=st0.hp;
  if(!S.mp||S.mp>st0.mp)S.mp=st0.mp;
  if(!S.counts)S.counts={};
  if(!S.main)S.main={idx:0,prog:0,ready:false};
  S.main.idx=Math.max(0,Math.min(MAIN.length,Number(S.main.idx)||0));
  if(S.main.idx>=MAIN.length)S.ended=true;
  if(S.main.ready==null)S.main.ready=false;
  if(!S.party||!S.party.length)S.party=defaultParty();
  if(S.pos==null)S.pos={x:500,y:1060};
  if(S.scene==='city')S.scene='town';
  if(S.scene==='sea')S.scene='ferry';
  S.sect=canonicalSect(S.sect);
  renderHomeUI();
  bindInput();
  setScene(S.scene,S.pos,true);
  setTimeout(renderTutorial,900);
  initChat();
  weatherLoop();
  requestAnimationFrame(worldTick);
  $('#mountBtn').onclick=toggleMount;
  $('#audioBtn').onclick=auToggle;
  $('#chatBtn').onclick=()=>toggleChat();
  $('#chatTg').onclick=e=>{e.stopPropagation();toggleChat()};
  $('#chatTop').onclick=e=>{if(e.target.classList.contains('ch'))return;toggleChat()};
  $('#chatTop').querySelectorAll('.ch').forEach(el=>{
    el.onclick=ev=>{
      ev.stopPropagation();
      $('#chatTop').querySelectorAll('.ch').forEach(x=>x.classList.remove('on'));
      el.classList.add('on');
      const t=el.textContent;
      setChatFilter(t==='世界'?'world':t==='帮派'?'guild':'sys');
      renderChat();
      if(!chatOpen)toggleChat(true);
    };
  });
  $('#qGo').onclick=goQuest;
  $('#qtr').addEventListener('click',e=>{
    if(e.target.closest('#qGo'))return;
    if(document.body.classList.contains('dlging'))return;
    openSheet('task');
  });
  $('#avatar').onclick=()=>openSheet('char');
  $('#mini').onclick=()=>openSheet('map');
  window.addEventListener('resize',()=>{
    if(!W.sc)return;
    setWeather(W.sc.weather||'fog');snapCamera();drawMini();
  });
  setInterval(()=>{
    if(B&&!B.over)return;
    const st=stats();
    if(S.hp<st.hp){S.hp=Math.min(st.hp,S.hp+st.hp*.012);renderHUD()}
    if(S.mp<st.mp){S.mp=Math.min(st.mp,S.mp+st.mp*.02);renderHUD()}
  },5000);
  setInterval(save,15000);
  setTimeout(preloadArt,1200);
  if(fresh){
    setTimeout(showCreate,140);
  }else{
    const q=MAIN[S.main.idx];
    if(q)setTimeout(()=>{updateQuest();toast(q.hook,1)},900);
  }
}
window.addEventListener('DOMContentLoaded',boot);
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
  window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js').catch(()=>{})});
}

// 调试模式下暴露内部入口，供回归脚本驱动完整闭环；正常访问不生效。
if(new URLSearchParams(location.search).has('debug')){
  window.__SHJZ__={
    get state(){return S},
    get battle(){return B},
    save, openSheet, closeSheet,
    startWild, startGhost, startGuild, startDungeon, startArena, startEcho,
    startBattle, completeChapter, showEnding, finishEpilogue,
    updateQuest, goQuest, moveToPoint, travelTo, setScene, toast
  };
}

export { boot, preloadArt };
