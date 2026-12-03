/* 山河九渡 · 大世界引擎 */
import { SCENE_MOOD, auSetMood, sfx } from '../core/audio.js';
import { save } from '../core/save.js';
import { sceneById, stageSize } from '../core/scene.js';
import { S } from '../core/state.js';
import { $, clamp, rand } from '../core/util.js';
import { L } from '../data/lore/index.js';
import { MOBS } from '../data/mobs.js';
import { canonicalSect, SECTS } from '../data/sects.js';
import { closeDlg, dlgState, talk } from '../ui/dialogue.js';
import { renderHUD } from '../ui/hud.js';
import { openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { B, startBattle } from './battle.js';
import { chatSystem } from './chat.js';
import { renderTutorial, tutAdvance } from './guide.js';
import { sideEvent } from './npc.js';
import { battleExp, stats } from './progression.js';
import { mainEvent, updateQuest } from './quest.js';
import { setWeather } from './weather.js';

/* ================= 大世界引擎 ================= */
const W={sc:null,px:500,py:1060,cam:{x:0,y:0},path:[],face:1,joy:{x:0,y:0,on:false},
  keys:{},mobs:[],party:[],trail:[],trailT:0,near:null,sayEl:null,nearT:0,
  paused:false,transit:false,last:0,ready:false,npcEls:{},mobEls:[],pl:null,miniT:0,hpT:0};

function clampCam(x,y){
  const {w:vw,h:vh}=stageSize();const sc=W.sc;
  return {x:clamp(x,0,Math.max(0,sc.w-vw)),y:clamp(y,0,Math.max(0,sc.h-vh))};
}
function camTarget(){return clampCam(W.px-stageSize().w/2,W.py-stageSize().h/2)}
function snapCamera(){
  const t=camTarget();W.cam.x=t.x;W.cam.y=t.y;
  $('#gw').style.transform='translate3d('+(-t.x)+'px,'+(-t.y)+'px,0)';
  $('#far').style.transform='scale(1.1) translate3d('+(-t.x*.06)+'px,'+(-t.y*.06)+'px,0)';
}
function updateCamera(dt){
  const t=camTarget(),k=Math.min(1,dt*7.5);
  W.cam.x+=(t.x-W.cam.x)*k;W.cam.y+=(t.y-W.cam.y)*k;
  $('#gw').style.transform='translate3d('+(-W.cam.x).toFixed(1)+'px,'+(-W.cam.y).toFixed(1)+'px,0)';
  $('#far').style.transform='scale(1.1) translate3d('+(-W.cam.x*.06).toFixed(1)+'px,'+(-W.cam.y*.06).toFixed(1)+'px,0)';
}

function walkable(x,y){
  const sc=W.sc;if(!sc)return false;
  const b=sc.bounds;
  if(x<b.x1||x>b.x2||y<b.y1||y>b.y2)return false;
  for(const o of sc.obstacles||[]){
    if(x>o.x-9&&x<o.x+o.w+9&&y>o.y-7&&y<o.y+o.h+7)return false;
  }
  return true;
}
function tryMove(nx,ny){
  let ok=false;
  if(walkable(nx,W.py)){W.px=nx;ok=true}
  if(walkable(W.px,ny)){W.py=ny;ok=true}
  return ok;
}

/* ---- 场景装配 ---- */
function setScene(id,pos,instant){
  const sc=sceneById(id);
  S.scene=sc.id;
  S.pos=pos&&isFinite(pos.x)?{x:clamp(pos.x,sc.bounds.x1,sc.bounds.x2),y:clamp(pos.y,sc.bounds.y1,sc.bounds.y2)}:{x:sc.spawn.x,y:sc.spawn.y};
  save();
  W.sc=sc;W.px=S.pos.x;W.py=S.pos.y;W.path=[];W.near=null;W.trail=[];W.joy={x:0,y:0,on:false};
  hideSay();closeDlg();
  $('#gw').style.backgroundImage='url('+sc.art+')';
  $('#far').style.backgroundImage='url('+sc.art+')';
  $('#miniName').textContent=sc.n;
  $('#miniLv').textContent='Lv.'+sc.lv;
  $('#ents').innerHTML='';$('#props').innerHTML='';$('#fx').innerHTML='';
  W.npcEls={};W.mobEls=[];W.sayEl=null;
  renderProps(sc);renderNPCs(sc);renderPortals(sc);spawnMobs(sc);clearMobsNear(W.px,W.py,132);buildPlayer();buildParty();
  snapCamera();setWeather(sc.weather||'fog');updateQuest();drawMini();renderHUD();
  if(!B)auSetMood(SCENE_MOOD[sc.id]||'town');
  showSceneIntro(sc);chatSystem('【'+sc.n+'】'+sc.amb);
  W.safeUntil=Date.now()+1500;W.lastPortal=Date.now();
  W.ready=true;W.paused=false;
  renderTutorial();
}
/* 落地时把贴脸的游荡怪挪开，免得刚站稳就被拖进战斗 */
function clearMobsNear(x,y,r){
  (W.mobs||[]).forEach(m=>{
    if(Math.hypot(m.x-x,m.y-y)>=r)return;
    for(let k=0;k<30;k++){
      const a=Math.random()*Math.PI*2,d=r+16+Math.random()*70;
      const nx=x+Math.cos(a)*d,ny=y+Math.sin(a)*d;
      if(walkable(nx,ny)){m.x=nx;m.y=ny;m.home={x:nx,y:ny};m.tx=nx;m.ty=ny;if(m.el)setEnt(m.el,nx,ny);break}
    }
  });
}
function travelTo(id,tx,ty){
  if(W.transit)return;
  W.transit=true;
  sfx('portal');
  const f=$('#fade');f.classList.add('on');
  setTimeout(()=>{
    setScene(id,{x:tx,y:ty},true);
    setTimeout(()=>{f.classList.remove('on');W.transit=false},140);
  },420);
}
function renderWorld(){
  if(!W.sc||W.sc.id!==S.scene){setScene(S.scene,S.pos,true);return}
  W.paused=false;
  updateQuest();drawMini();renderHUD();
}
function showSceneIntro(sc){
  const el=$('#sceneIntro');
  el.innerHTML='<div class="zh">'+sc.n+'</div><div class="en">'+sc.en+'</div><div class="ln"></div>'+
    '<div class="ds">'+sc.d+'</div>'+(sc.q?'<div class="qte">「'+sc.q+'」</div>':'')+'<div class="amb">'+sc.amb+'</div>';
  el.classList.add('on');
  document.body.classList.add('introing');
  clearTimeout(el._t);el._t=setTimeout(()=>{el.classList.remove('on');document.body.classList.remove('introing')},3800);
}

/* ---- 道具绘制 ---- */
function propSVG(p){
  const c=p.c||'#b8863f';
  switch(p.t){
    case 'lantern':return '<svg width="40" height="96" viewBox="0 0 40 96"><path d="M20 26v64" stroke="#3a2f24" stroke-width="3"/><path d="M20 28 Q34 28 34 26" stroke="#3a2f24" stroke-width="2" fill="none"/><ellipse cx="20" cy="20" rx="12" ry="14" fill="#c9524c" opacity=".92"/><ellipse cx="20" cy="20" rx="7" ry="14" fill="#f0a08a" opacity=".55"/><rect x="16" y="5" width="8" height="3" rx="1" fill="#d9b46c"/><path d="M20 34v7" stroke="#d9b46c" stroke-width="2"/><circle cx="20" cy="20" r="20" fill="#ffb080" opacity=".13"/></svg>';
    case 'banner':return '<svg width="46" height="120" viewBox="0 0 46 120"><path d="M14 8v108" stroke="#4a3c2c" stroke-width="3"/><path d="M14 12h22l-4 12 4 12H14z" fill="'+c+'" opacity=".85"/><path d="M18 16h14" stroke="#f0e0bc" stroke-width="1.4" opacity=".7"/><circle cx="14" cy="8" r="3" fill="#d9b46c"/></svg>';
    case 'stall':return '<svg width="120" height="86" viewBox="0 0 120 86"><path d="M10 30h100l-8-18H18z" fill="'+c+'" opacity=".85"/><path d="M10 30h100v5H10z" fill="#5a442e"/><path d="M18 35v44M102 35v44" stroke="#4a3826" stroke-width="3"/><rect x="26" y="48" width="68" height="6" rx="2" fill="#6b5238"/><rect x="34" y="58" width="12" height="12" rx="2" fill="#8a6a44"/><rect x="54" y="58" width="12" height="12" rx="2" fill="#a98a5c"/><rect x="74" y="58" width="12" height="12" rx="2" fill="#8a6a44"/></svg>';
    case 'rock':return '<svg width="110" height="66" viewBox="0 0 110 66"><path d="M8 60 Q14 26 38 20 Q62 12 78 34 Q96 44 102 60Z" fill="#5d6068"/><path d="M26 58 Q34 36 48 30" stroke="#7a7e88" stroke-width="2" fill="none" opacity=".6"/><path d="M8 60h96" stroke="#1f2329" stroke-width="3" opacity=".5"/></svg>';
    case 'bamboo':return '<svg width="90" height="150" viewBox="0 0 90 150"><path d="M30 148V18M52 148V34M70 148V44" stroke="#4e7f4a" stroke-width="4"/><path d="M30 60 L10 48M30 84 L8 76M52 70 L74 56M52 96 L76 88M70 70 L88 62" stroke="#5f9a58" stroke-width="3"/><path d="M30 44 L18 28M52 52 L40 36" stroke="#4e7f4a" stroke-width="2.5"/></svg>';
    case 'pine':return '<svg width="96" height="140" viewBox="0 0 96 140"><path d="M48 138V60" stroke="#4a3a2a" stroke-width="6"/><path d="M48 8 L78 54H18Z" fill="#3d5c46"/><path d="M48 38 L84 84H12Z" fill="#466b52"/><path d="M48 66 L88 112H8Z" fill="#3a5a46"/><path d="M30 110h36" stroke="#e8eef0" stroke-width="3" opacity=".5"/></svg>';
    case 'gate':return '<svg width="130" height="150" viewBox="0 0 130 150"><path d="M22 148V26M108 148V26" stroke="#5a4a38" stroke-width="7"/><path d="M4 22h122" stroke="#6b5238" stroke-width="8"/><path d="M12 38h106" stroke="#6b5238" stroke-width="5"/><path d="M22 26 Q65 6 108 26" stroke="#d9b46c" stroke-width="2" fill="none" opacity=".8"/></svg>';
    case 'boat':return '<svg width="120" height="56" viewBox="0 0 120 56"><path d="M10 30 Q60 56 110 30 L102 38 Q60 52 18 38Z" fill="#4a3a2a"/><path d="M60 30V4" stroke="#5a4632" stroke-width="3"/><path d="M62 8 L94 26 L62 26Z" fill="#cbb78c" opacity=".8"/><path d="M4 44h112" stroke="#8fb8c4" stroke-width="2" opacity=".5"/></svg>';
    case 'statue':return '<svg width="90" height="120" viewBox="0 0 90 120"><rect x="24" y="104" width="42" height="12" rx="3" fill="#4a4a50"/><path d="M34 104 Q32 58 45 40 Q58 58 56 104Z" fill="#6a6a72"/><circle cx="45" cy="32" r="13" fill="#72727a"/><path d="M45 18 Q45 6 52 4" stroke="#c9a15c" stroke-width="2" fill="none"/><circle cx="45" cy="36" r="20" fill="#ffd9a0" opacity=".1"/></svg>';
    case 'incense':return '<svg width="60" height="100" viewBox="0 0 60 100"><path d="M18 96h24l-3-16H21z" fill="#5a4a38"/><path d="M30 80V60" stroke="#8a6a44" stroke-width="2"/><path d="M30 58 Q24 46 30 36 Q36 26 30 14" stroke="#c8c8cc" stroke-width="2" fill="none" opacity=".5"/><circle cx="30" cy="90" r="3" fill="#ff9a5a"/></svg>';
    case 'grave':return '<svg width="76" height="70" viewBox="0 0 76 70"><path d="M22 66V26 Q38 8 54 26 V66Z" fill="#6a6c72"/><path d="M28 66V30 Q38 18 48 30 V66Z" fill="#7c7e86"/><path d="M32 38h12M38 32v16" stroke="#4a4c52" stroke-width="2" opacity=".7"/><path d="M14 66h48" stroke="#2a2c30" stroke-width="3" opacity=".6"/></svg>';
    default:return '';
  }
}
function renderProps(sc){
  const box=$('#props');
  (sc.props||[]).forEach(p=>{
    const d=document.createElement('div');
    d.className='prop';
    d.style.left=p.x+'px';d.style.top=p.y+'px';d.style.zIndex=Math.round(p.y);
    d.innerHTML=propSVG(p);
    box.appendChild(d);
  });
}

/* ---- 人物绘制 ---- */
function figureSVG(o){
  o=o||{};
  const robe=o.robe||'#cfd6dc',trim=o.trim||'#5a6672',hair=o.hair||'#26262a',skin='#f0d6bc';
  const w=o.w||52,h=Math.round(w*1.5);
  const hairBack=o.female?'<path d="M18 26 Q16 8 32 8 Q48 8 46 26 L47 46 Q42 34 41 22 Q32 30 23 22 Q22 34 17 46Z" fill="'+hair+'"/>'
    :'<path d="M18 25 Q17 9 32 9 Q47 9 46 25 Q43 14 32 16 Q21 14 18 25Z" fill="'+hair+'"/>';
  let hat='';
  if(o.hat==='straw')hat='<ellipse cx="32" cy="14" rx="23" ry="6.5" fill="#c9ac74"/><path d="M21 14 Q32 1 43 14Z" fill="#dcbf88"/><path d="M21 14h22" stroke="#8e7448" stroke-width="1.4"/>';
  else if(o.hat==='official')hat='<path d="M23 9h18v7H23z" fill="#2b3038"/><path d="M16 15h32l-2 4H18z" fill="#2b3038"/><path d="M32 4v5" stroke="#c9a15c" stroke-width="2"/>';
  else if(o.hat==='bun')hat='<circle cx="32" cy="7" r="5" fill="'+hair+'"/><path d="M27 9h10" stroke="#c9a15c" stroke-width="1.5"/>';
  const beard=o.beard?'<path d="M26 30 Q32 47 38 30 Q32 37 26 30Z" fill="'+hair+'" opacity=".92"/>':'';
  const eyes='<circle cx="27" cy="26" r="1.7" fill="#3a2b21"/><circle cx="37" cy="26" r="1.7" fill="#3a2b21"/>'+
    '<path d="M24 22.6 Q27 21.2 30 22.6" stroke="'+hair+'" stroke-width="1.2" fill="none" opacity=".9"/>'+
    '<path d="M34 22.6 Q37 21.2 40 22.6" stroke="'+hair+'" stroke-width="1.2" fill="none" opacity=".9"/>'+
    '<path d="M31.6 29.4 Q32 30.4 32.4 29.4" stroke="#c99a80" stroke-width="1" fill="none"/>'+
    '<path d="M29 32.4 Q32 34.2 35 32.4" stroke="#b98a78" stroke-width="1.2" fill="none" opacity=".85"/>';
  let wp='';
  if(o.weapon==='sword')wp='<path d="M47 18 L55 66" stroke="#cdd7e2" stroke-width="3.4"/><path d="M44 26 L52 20" stroke="#c9a15c" stroke-width="4"/><path d="M55 66l-1 5" stroke="#8a5a3a" stroke-width="3"/>';
  else if(o.weapon==='staff')wp='<path d="M53 16 L53 76" stroke="#8a6a44" stroke-width="3"/><circle cx="53" cy="13" r="5" fill="#9ad4f0" opacity=".85"/><circle cx="53" cy="13" r="10" fill="#9ad4f0" opacity=".16"/>';
  else if(o.weapon==='hammer')wp='<path d="M50 20 L50 70" stroke="#6b4a34" stroke-width="3.4"/><rect x="42" y="12" width="17" height="11" rx="2.5" fill="#8a9099"/><rect x="42" y="12" width="17" height="4" rx="2" fill="#b0b6be"/>';
  if(o.mask)wp+='<path d="M21 17 Q32 12 43 17 L43 30 Q32 38 21 30Z" fill="#eef2f4" opacity=".95"/><path d="M26 22h4M34 22h4" stroke="#8fa0a8" stroke-width="1.4"/>';
  const foxEars=o.fox?'<path d="M19 16 L15 2 L27 10Z" fill="#e8dde4"/><path d="M45 16 L49 2 L37 10Z" fill="#e8dde4"/><path d="M19 14 L17 6 L24 11Z" fill="#d3a9bb"/><path d="M45 14 L47 6 L40 11Z" fill="#d3a9bb"/>':'';
  const wide=o.burly?3:0;
  return '<svg class="fig" width="'+w+'" height="'+h+'" viewBox="0 0 64 96">'+
    '<path d="M25 70 L24 89" stroke="#2b3038" stroke-width="7" stroke-linecap="round"/>'+
    '<path d="M39 70 L40 89" stroke="#2b3038" stroke-width="7" stroke-linecap="round"/>'+
    '<path d="M20 87h9M35 87h9" stroke="#191d24" stroke-width="5" stroke-linecap="round"/>'+
    '<path d="M'+(18-wide)+' 40 Q32 33 '+(46+wide)+' 40 L'+(50+wide)+' 74 Q32 82 '+(14-wide)+' 74 Z" fill="'+robe+'"/>'+
    '<path d="M'+(18-wide)+' 40 Q32 33 '+(46+wide)+' 40 L'+(47+wide)+' 51 Q32 47 '+(17-wide)+' 51 Z" fill="'+trim+'" opacity=".62"/>'+
    '<rect x="'+(17-wide)+'" y="56" width="'+(30+wide*2)+'" height="5" rx="2" fill="'+trim+'"/>'+
    '<path d="M19 42 Q10 54 12 68 L19 70 Q22 56 24 44Z" fill="'+robe+'" stroke="'+trim+'" stroke-width="1"/>'+
    '<path d="M45 42 Q54 54 52 68 L45 70 Q42 56 40 44Z" fill="'+robe+'" stroke="'+trim+'" stroke-width="1"/>'+
    '<circle cx="14" cy="70" r="3.4" fill="'+skin+'"/><circle cx="50" cy="70" r="3.4" fill="'+skin+'"/>'+
    '<rect x="29" y="33" width="6" height="7" fill="'+skin+'"/>'+
    hairBack+
    '<circle cx="32" cy="25" r="12.5" fill="'+skin+'"/>'+
    foxEars+hat+eyes+beard+wp+
  '</svg>';
}
function mountSVG(){
  return '<svg width="96" height="64" viewBox="0 0 96 64"><ellipse cx="48" cy="54" rx="30" ry="6" fill="#000" opacity=".3"/>'+
    '<path d="M22 52 L22 34 Q30 24 48 26 Q66 24 72 36 L72 52" fill="#6b4a34"/>'+
    '<path d="M70 34 Q78 24 82 18 L88 20 Q84 30 78 38Z" fill="#7a563c"/>'+
    '<circle cx="84" cy="17" r="6" fill="#7a563c"/><path d="M80 12l2-5 3 5z" fill="#5a3e2a"/>'+
    '<path d="M24 52l-4 8M38 54v8M58 54v8M70 52l4 8" stroke="#4a3222" stroke-width="4" stroke-linecap="round"/>'+
    '<path d="M22 38 Q14 44 12 54" stroke="#4a3222" stroke-width="4" fill="none"/>'+
    '<path d="M30 30h24l-3 9H33z" fill="#8a3f3a" opacity=".9"/><path d="M74 15l6-3" stroke="#d9b46c" stroke-width="2"/></svg>';
}
function entsBox(){return $('#ents')}
function setEnt(el,x,y){
  el.style.left=x.toFixed(1)+'px';el.style.top=y.toFixed(1)+'px';el.style.zIndex=Math.round(y);
}
function buildPlayer(){
  if(W.pl){W.pl.remove();W.pl=null}
  const sid=canonicalSect(S.sect);
  const s=SECTS[sid]||SECTS.luoposhan;
  const robe={fengxuemiao:'#b9cfdd',guanhushuyuan:'#c3dbc9',baiyujing:'#cfc2e2',luoposhan:'#dcc3a5'}[sid]||'#dcc3a5';
  const trim={fengxuemiao:'#4a6478',guanhushuyuan:'#48705c',baiyujing:'#6a558c',luoposhan:'#7a5636'}[sid]||'#7a5636';
  const hair={fengxuemiao:'#23262b',guanhushuyuan:'#2b2a26',baiyujing:'#2a2630',luoposhan:'#2e2720'}[sid]||'#2e2720';
  const weapon={fengxuemiao:'sword',guanhushuyuan:'none',baiyujing:'staff',luoposhan:'none'}[sid]||'none';
  const el=document.createElement('div');
  el.className='ent ply'+(S.mountOn?' mounted':'');
  el.id='ply';
  el.innerHTML='<div class="sh"></div><div class="ring"></div>'+
    '<div class="mntfig">'+mountSVG()+'</div>'+
    '<div class="figwrap">'+figureSVG({robe,trim,hair,weapon,w:62})+'</div>'+
    '<div class="plate"><div class="nm">'+S.name+'</div></div>';
  el.onclick=e=>{e.stopPropagation();openSheet('char')};
  entsBox().appendChild(el);
  W.pl=el;setEnt(el,W.px,W.py);
}
function npcFigure(n){
  const look=n.look||{};
  return figureSVG(Object.assign({w:48},look));
}
function renderNPCs(sc){
  (sc.npcs||[]).forEach(n=>{
    const el=document.createElement('div');
    el.className='ent npc';el.dataset.npc=n.id;
    el.innerHTML='<div class="ring"></div><div class="qmark">▾</div><div class="figwrap">'+npcFigure(n)+'</div>'+
      '<div class="plate"><div class="nm">'+n.n+'</div><div class="tt">'+n.t+'</div></div>';
    el.onclick=ev=>{ev.stopPropagation();talk(n)};
    entsBox().appendChild(el);setEnt(el,n.x,n.y);
    W.npcEls[n.id]=el;
  });
}
function renderPortals(sc){
  (sc.portals||[]).forEach((p,i)=>{
    const el=document.createElement('div');
    el.className='ent portal';el.dataset.portal=i;
    el.innerHTML='<div class="pgate"></div><div class="plate"><div class="nm">'+p.n+'</div></div>';
    el.onclick=ev=>{ev.stopPropagation();travelTo(p.to,p.tx,p.ty)};
    entsBox().appendChild(el);setEnt(el,p.x,p.y);
  });
}

/* ---- 怪物 ---- */
function spawnMobs(sc){
  W.mobs=[];
  const box=entsBox();
  (sc.mobs||[]).forEach(g=>{
    const [x1,y1,x2,y2]=g.zone;
    for(let i=0;i<g.n;i++){
      let x=x1+Math.random()*(x2-x1),y=y1+Math.random()*(y2-y1),tries=0;
      const safe=[{x:sc.spawn.x,y:sc.spawn.y}].concat((sc.portals||[]).map(p=>({x:p.x,y:p.y})));
      const far=()=>W.mobs.every(m=>Math.hypot(m.x-x,m.y-y)>64)&&safe.every(s=>Math.hypot(s.x-x,s.y-y)>105);
      while((!walkable(x,y)||!far())&&tries++<48){
        x=x1+Math.random()*(x2-x1);y=y1+Math.random()*(y2-y1);
      }
      const lv=Math.max(MOBS[g.key].lv,sc.lv);
      const el=document.createElement('div');
      el.className='ent mob';
      const d=MOBS[g.key];
      el.innerHTML='<div class="sh"></div><div class="qmark">▾</div><div class="msp" style="background-image:url('+d.art+');'+(d.tint?'filter:'+d.tint:'')+'"></div>'+
        '<div class="plate"><div class="nm">'+d.n+'</div><div class="lv">Lv.'+lv+'</div></div>';
      const m={key:g.key,lv,x,y,home:{x,y},tx:x,ty:y,wait:rand(.8,3),dead:false,el};
      el.onclick=ev=>{ev.stopPropagation();startMobBattle(m)};
      box.appendChild(el);setEnt(el,x,y);
      W.mobs.push(m);
    }
  });
}
function startMobBattle(m){
  if(!m||m.dead||B)return;
  const d=MOBS[m.key];
  W.paused=true;
  startBattle({title:W.sc.n+' · 野外',sub:'遇到 '+d.n,scene:W.sc.id,waves:[[{key:m.key,lv:m.lv}]],allowCatch:true,
    rw:{exp:battleExp(m.lv),gold:Math.round(38+m.lv*12),items:Math.random()<.34?{forge:1}:{}},
    onWin:()=>{
      S.counts.kill=(S.counts.kill||0)+1;
      m.dead=true;if(m.el)m.el.classList.add('dead');
      mainEvent('kill',m.key);
      sideEvent('kill',m.key);
      setTimeout(()=>{
        if(W.sc&&W.sc.id===S.scene&&m.el){
          let x=m.home.x+rand(-40,40),y=m.home.y+rand(-30,30);
          if(!walkable(x,y)){x=m.home.x;y=m.home.y}
          m.x=x;m.y=y;m.dead=false;m.wait=1;m.el.classList.remove('dead');setEnt(m.el,x,y);
        }
      },9000);
    }});
}

/* ---- 队伍 ---- */
function buildParty(){
  W.party.forEach(p=>p.el&&p.el.remove());
  W.party=[];W.trail=[];
  for(let i=0;i<36;i++)W.trail.push({x:W.px,y:W.py});
  (S.party||[]).forEach((p,i)=>{
    const el=document.createElement('div');
    el.className='ent allyEnt';
    const sid=canonicalSect(p.sect);
    const robe=sid==='guanhushuyuan'?'#c3dbc9':sid==='baiyujing'?'#cfc2e2':sid==='luoposhan'?'#dcc3a5':'#b9cfdd';
    const trim=sid==='guanhushuyuan'?'#48705c':sid==='baiyujing'?'#6a558c':sid==='luoposhan'?'#7a5636':'#4a6478';
    const hair=sid==='guanhushuyuan'?'#2b2a26':sid==='baiyujing'?'#2a2630':sid==='luoposhan'?'#2e2720':'#23262b';
    const name=L('characters.'+(p.id||'')+'.name',p.n||'');
    el.innerHTML='<div class="sh"></div><div class="figwrap">'+figureSVG({robe,trim,hair,w:50,weapon:sid==='fengxuemiao'?'sword':'none',female:sid==='guanhushuyuan'?1:0})+'</div>';
    el.onclick=ev=>{ev.stopPropagation();toast(name+'：跟上，别掉队。')};
    entsBox().appendChild(el);setEnt(el,W.px-30-i*26,W.py+8+i*8);
    W.party.push({x:W.px-30-i*26,y:W.py+8+i*8,el});
  });
  renderPartyHUD();
}
function renderPartyHUD(){
  const box=$('#party');if(!box)return;
  box.innerHTML=(S.party||[]).map(p=>{
    const sid=canonicalSect(p.sect);
    const sec=SECTS[sid]||SECTS.luoposhan;
    const name=L('characters.'+(p.id||'')+'.name',p.n||'');
    return '<div class="pm" style="background-image:url('+sec.art+')"><span>'+name+'</span></div>';
  }).join('');
}
function updateParty(dt){
  W.trailT+=dt;
  if(W.trailT>.08){
    W.trailT=0;W.trail.push({x:W.px,y:W.py});
    if(W.trail.length>120)W.trail.shift();
  }
  W.party.forEach((p,i)=>{
    const want=48+i*40;
    let acc=0,tx=null,ty=null;
    for(let j=W.trail.length-1;j>0;j--){
      const a=W.trail[j],b=W.trail[j-1];
      const d=Math.hypot(a.x-b.x,a.y-b.y);
      if(acc+d>=want){
        const t=(want-acc)/(d||1);
        tx=b.x+(a.x-b.x)*t;ty=b.y+(a.y-b.y)*t;break;
      }
      acc+=d;
    }
    if(tx==null){
      if(i===0){tx=W.px-64;ty=W.py+16}
      else{tx=W.px+64;ty=W.py+22}
    }
    p.x+=(tx-p.x)*Math.min(1,dt*8);
    p.y+=(ty-p.y)*Math.min(1,dt*8);
    setEnt(p.el,p.x,p.y);
  });
}

/* ---- 场景寻路 ---- */
function nearestFreeCell(g,c,r){
  if(!g.blocked[r*g.cols+c])return [c,r];
  for(let rad=1;rad<6;rad++){
    for(let dr=-rad;dr<=rad;dr++)for(let dc=-rad;dc<=rad;dc++){
      const nc=c+dc,nr=r+dr;
      if(nc<0||nr<0||nc>=g.cols||nr>=g.rows)continue;
      if(!g.blocked[nr*g.cols+nc])return [nc,nr];
    }
  }
  return null;
}
function findPath(sx,sy,tx,ty){
  const sc=W.sc,cs=32;
  const cols=Math.ceil(sc.w/cs),rows=Math.ceil(sc.h/cs);
  const blocked=new Uint8Array(cols*rows);
  const b=sc.bounds;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const x=c*cs+cs/2,y=r*cs+cs/2;
    let blk=(x<b.x1||x>b.x2||y<b.y1||y>b.y2);
    if(!blk)for(const o of sc.obstacles||[]){
      if(x>o.x-10&&x<o.x+o.w+10&&y>o.y-8&&y<o.y+o.h+8){blk=true;break}
    }
    blocked[r*cols+c]=blk?1:0;
  }
  const g={cols,rows,blocked,cs};
  let a=nearestFreeCell(g,clamp(Math.floor(sx/cs),0,cols-1),clamp(Math.floor(sy/cs),0,rows-1));
  let z=nearestFreeCell(g,clamp(Math.floor(tx/cs),0,cols-1),clamp(Math.floor(ty/cs),0,rows-1));
  if(!a||!z)return null;
  const [ac,ar]=a,[zc,zr]=z;
  const start=ar*cols+ac,goal=zr*cols+zc;
  const open=[start],f={[start]:0},came={},gScore={[start]:0},closed={};
  const H=(i)=>{const c=i%cols,r=(i-c)/cols;return Math.abs(c-zc)+Math.abs(r-zr)};
  let guard=0;
  while(open.length&&guard++<6000){
    let bi=0;for(let i=1;i<open.length;i++)if((f[open[i]]||1e9)<(f[open[bi]]||1e9))bi=i;
    const cur=open.splice(bi,1)[0];
    if(cur===goal)break;
    closed[cur]=1;
    const c=cur%cols,r=(cur-c)/cols;
    for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
      const nc=c+dc,nr=r+dr;
      if(nc<0||nr<0||nc>=cols||nr>=rows)continue;
      const ni=nr*cols+nc;
      if(blocked[ni]||closed[ni])continue;
      if(dc&&dr&&(blocked[r*cols+nc]||blocked[nr*cols+c]))continue;
      const cost=(dc&&dr)?1.42:1;
      const ng=(gScore[cur]||0)+cost;
      if(ng<(gScore[ni]??1e9)){
        gScore[ni]=ng;f[ni]=ng+H(ni);came[ni]=cur;
        if(!open.includes(ni))open.push(ni);
      }
    }
  }
  if(!came[goal]&&goal!==start)return null;
  const cells=[];let cur=goal;
  while(cur!==start){cells.push(cur);cur=came[cur];if(cur==null)return null}
  cells.push(start);cells.reverse();
  const pts=cells.map(i=>{const c=i%cols,r=(i-c)/cols;return {x:c*cs+cs/2,y:r*cs+cs/2}});
  pts.push({x:tx,y:ty});
  const out=[{x:pts[0].x,y:pts[0].y}];
  let i=0;
  while(i<pts.length-1){
    let far=i+1;
    for(let j=pts.length-1;j>i;j--){
      if(losClear(pts[i],pts[j])){far=j;break}
    }
    if(far<=i)far=i+1;
    out.push(pts[far]);
    i=far;
  }
  if(out.length)out[out.length-1]=pts[pts.length-1];
  return out;
}
function losClear(a,b){
  const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.ceil(d/10);
  for(let i=1;i<n;i++){
    const x=a.x+(b.x-a.x)*i/n,y=a.y+(b.y-a.y)*i/n;
    if(!walkable(x,y))return false;
  }
  return true;
}
function moveToPoint(x,y){
  const p=findPath(W.px,W.py,x,y);
  if(p&&p.length)W.path=p;else W.path=[{x,y}];
}

/* ---- 交互 ---- */
function distTo(e){return Math.hypot(W.px-e.x,W.py-e.y)}
function showSay(n){
  hideSay();
  const el=document.createElement('div');
  el.className='say';
  el.dataset.npc=n.id;
  el.innerHTML='<b>'+(n.n)+'</b>'+((n.auto||(n.dlg&&n.dlg[0])||'……'));
  /* 气泡默认挂头顶；若会压到左上任务栏，就改挂脚下，别露半截 */
  const vw=$('#stage').clientWidth||375;
  let bx=n.x-85,by=n.y-124;
  if(by-W.cam.y<270&&bx-W.cam.x<212)by=n.y+94;
  bx=Math.min(Math.max(bx,W.cam.x+8),W.cam.x+vw-178);
  by=Math.max(by,W.cam.y+64);
  el.style.left=bx+'px';el.style.top=by+'px';el.style.width='170px';
  el.onclick=ev=>{ev.stopPropagation();hideSay();talk(n)};
  el.style.pointerEvents='auto';
  $('#fx').appendChild(el);W.sayEl=el;n._sayT=Date.now();
  const ne=W.npcEls[n.id];if(ne)ne.classList.add('speaking');
  clearTimeout(el._t);el._t=setTimeout(()=>{el.remove();if(W.sayEl===el)W.sayEl=null;if(ne)ne.classList.remove('speaking')},5600);
}
function hideSay(){
  if(W.sayEl){W.sayEl.remove();W.sayEl=null}
  document.querySelectorAll('.ent.npc.speaking').forEach(e=>e.classList.remove('speaking'));
}
function updateNear(dt){
  W.nearT-=dt;if(W.nearT>0)return;W.nearT=.26;
  const sc=W.sc;let best=null,bd=72;
  (sc.npcs||[]).forEach(n=>{
    const d=Math.hypot(W.px-n.x,W.py-n.y);
    const el=W.npcEls[n.id];if(el)el.classList.toggle('far',d>150);
    if(d>130)n._autoMet=false;
    if(d<bd){bd=d;best=n}
  });
  Object.keys(W.npcEls).forEach(id=>{
    W.npcEls[id].classList.toggle('near',!!best&&best.id===id);
  });
  if(best!==W.near){
    W.near=best;W.nearStay=0;
    hideSay();
  }
  /* 走近站定片刻，自动开口（每个 NPC 每次靠近只自动一次，之后靠点） */
  if(best&&!W.moving&&!dlgState&&!B&&!best._autoMet&&!document.querySelector('#sheet').classList.contains('open')){
    if(!W.staySince)W.staySince=Date.now();
    if(Date.now()-W.staySince>900){best._autoMet=true;W.staySince=0;talk(best);return}
  }else W.staySince=0;
  if(best&&!W.moving&&!W.sayEl&&Date.now()-(best._sayT||0)>9000)showSay(best);
}
function checkPortals(){
  if(W.transit||W.paused)return;
  const now=Date.now();if(now-W.lastPortal<1600||now<(W.safeUntil||0))return;
  for(const p of W.sc.portals||[]){
    if(Math.hypot(W.px-p.x,W.py-p.y)<42){W.lastPortal=now;travelTo(p.to,p.tx,p.ty);return}
  }
}
function checkMobTouch(){
  if(W.paused||B||Date.now()<(W.safeUntil||0))return;
  const now=Date.now();if(now-W.lastBattle<1400)return;
  for(const m of W.mobs){
    if(m.dead)continue;
    if(Math.hypot(W.px-m.x,W.py-m.y)<27){W.lastBattle=now;startMobBattle(m);return}
  }
}

/* ---- 输入 ---- */
function bindInput(){
  const stage=$('#stage');
  let down=null;
  stage.addEventListener('pointerdown',e=>{
    if(e.target.closest('.ent')||e.target.closest('#joy'))return;
    down={x:e.clientX,y:e.clientY,t:Date.now()};
  });
  stage.addEventListener('pointerup',e=>{
    if(!down)return;
    const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y);
    const dt=Date.now()-down.t;down=null;
    if(moved>12||dt>520||W.paused||!W.sc)return;
    const r=stage.getBoundingClientRect();
    const wx=e.clientX-r.left+W.cam.x,wy=e.clientY-r.top+W.cam.y;
    if(!walkable(wx,wy)){toast('那边过不去');return}
    moveToPoint(wx,wy);
  });
  const joy=$('#joy'),knob=$('#joyKnob');
  let jid=null,center=null;
  const start=e=>{
    jid=e.pointerId;joy.setPointerCapture(jid);
    const r=joy.getBoundingClientRect();center={x:r.left+r.width/2,y:r.top+r.height/2};
    move(e);
  };
  const move=e=>{
    if(jid==null||!center)return;
    let dx=e.clientX-center.x,dy=e.clientY-center.y;
    const max=36,len=Math.hypot(dx,dy);
    if(len>max){dx=dx/len*max;dy=dy/len*max}
    knob.style.transform='translate('+dx+'px,'+dy+'px)';
    W.joy={x:dx/max,y:dy/max,on:true};
    if(Math.hypot(dx,dy)>6)W.path=[];
  };
  const end=()=>{jid=null;center=null;knob.style.transform='translate(0,0)';W.joy={x:0,y:0,on:false}};
  joy.addEventListener('pointerdown',start);
  joy.addEventListener('pointermove',move);
  joy.addEventListener('pointerup',end);
  joy.addEventListener('pointercancel',end);
  window.addEventListener('keydown',e=>{
    W.keys[e.key.toLowerCase()]=true;
    if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase()))e.preventDefault();
    if(e.key.toLowerCase()==='m')toggleMount();
  });
  window.addEventListener('keyup',e=>{W.keys[e.key.toLowerCase()]=false});
}

/* ---- 主循环 ---- */
function isPaused(){
  return W.paused||W.transit||!W.sc||document.body.classList.contains('creating')||
    $('#sheet').classList.contains('open')||$('#modal')&&!$('#modal').classList.contains('hidden')||
    ($('#battle')&&!$('#battle').classList.contains('hidden'));
}
function worldTick(ts){
  requestAnimationFrame(worldTick);
  const dt=Math.min(.05,((ts-W.last)||16)/1000);W.last=ts;
  if(!W.sc||!W.ready)return;
  if(isPaused()){updateCamera(dt);return}
  let vx=0,vy=0;
  if(W.joy.on){vx=W.joy.x;vy=W.joy.y}
  const k=W.keys;
  if(k['a']||k['arrowleft'])vx=-1;
  if(k['d']||k['arrowright'])vx=1;
  if(k['w']||k['arrowup'])vy=-1;
  if(k['s']||k['arrowdown'])vy=1;
  const moving=Math.hypot(vx,vy)>.08;
  W.moving=moving||W.path.length>0;
  if(W.moving&&S.guide&&!S.guide.seen.move)tutAdvance('move');
  if(moving&&W.sayEl)hideSay();
  const spd=(S.mountOn?228:152)*(1+Math.min(.35,S.mount*.02));
  if(moving){
    W.path=[];
    const len=Math.hypot(vx,vy)||1;
    tryMove(W.px+vx/len*spd*dt,W.py+vy/len*spd*dt);
    W.face=vx>=0?1:-1;
  }else if(W.path.length){
    const t=W.path[0],dx=t.x-W.px,dy=t.y-W.py,d=Math.hypot(dx,dy);
    if(d<7)W.path.shift();
    else{
      const step=Math.min(d,spd*dt);
      if(!tryMove(W.px+dx/d*step,W.py+dy/d*step))W.path=[];
      W.face=dx>=0?1:-1;
    }
  }
  if(W.pl){
    setEnt(W.pl,W.px,W.py);
    W.pl.classList.toggle('walk',moving||W.path.length>0);
    W.pl.querySelector('.figwrap').style.transform=W.face<0?'scaleX(-1)':'';
    if(S.mountOn)W.pl.classList.add('mounted');else W.pl.classList.remove('mounted');
  }
  S.pos={x:W.px,y:W.py};
  updateParty(dt);updateMobs(dt);updateCamera(dt);updateNear(dt);
  checkPortals();checkMobTouch();
  W.hpT+=dt;
  if(W.hpT>3){W.hpT=0;save();const st=stats();
    if(S.hp<st.hp){S.hp=Math.min(st.hp,S.hp+st.hp*.012)}
    if(S.mp<st.mp){S.mp=Math.min(st.mp,S.mp+st.mp*.02)}
    renderHUD();
  }
  W.miniT+=dt;
  if(W.miniT>.22){W.miniT=0;drawMini()}
}
function updateMobs(dt){
  const now=Date.now();
  W.mobs.forEach(m=>{
    if(m.dead)return;
    if(m.wait>0){m.wait-=dt;return}
    const d=Math.hypot(m.tx-m.x,m.ty-m.y);
    if(d<6){
      const [x1,y1,x2,y2]=m.zone||[m.home.x-70,m.home.y-40,m.home.x+70,m.home.y+40];
      m.tx=clamp(m.home.x+rand(-70,70),x1,x2);
      m.ty=clamp(m.home.y+rand(-50,50),y1,y2);
      m.wait=rand(.6,2.6);
      return;
    }
    const sp=26,step=Math.min(d,sp*dt);
    const nx=m.x+(m.tx-m.x)/d*step,ny=m.y+(m.ty-m.y)/d*step;
    if(walkable(nx,ny)){m.x=nx;m.y=ny}
    else{m.tx=m.home.x;m.ty=m.home.y;m.wait=.4}
    setEnt(m.el,m.x,m.y);
  });
}

/* ---- 坐骑 ---- */
function toggleMount(){
  S.mountOn=!S.mountOn;
  if(W.pl){
    W.pl.classList.toggle('mounted',S.mountOn);
    if(S.mountOn){
      W.pl.querySelector('.mntfig').style.display='block';
      toast('唤来一匹瘦马');
    }else{
      W.pl.querySelector('.mntfig').style.display='none';
      toast('下马');
    }
  }
  renderHUD();save();
}

/* ---- 小地图 ---- */
const miniImgs={};
function drawMini(){
  const c=$('#miniC');if(!c||!W.sc)return;
  const ctx=c.getContext('2d'),Wc=c.width,Hc=c.height;
  ctx.clearRect(0,0,Wc,Hc);
  const sc=W.sc,pad=8;
  const s=Math.min((Wc-pad*2)/sc.w,(Hc-pad*2)/sc.h);
  const ox=(Wc-sc.w*s)/2,oy=(Hc-sc.h*s)/2;
  ctx.fillStyle='rgba(6,12,18,.9)';ctx.fillRect(0,0,Wc,Hc);
  let im=miniImgs[sc.art];
  if(!im){im=new Image();im.src=sc.art;miniImgs[sc.art]=im}
  if(im.complete&&im.naturalWidth){
    ctx.globalAlpha=.9;ctx.drawImage(im,ox,oy,sc.w*s,sc.h*s);ctx.globalAlpha=1;
    ctx.fillStyle='rgba(5,10,15,.42)';ctx.fillRect(ox,oy,sc.w*s,sc.h*s);
  }else{
    ctx.fillStyle='rgba(70,90,96,.3)';ctx.fillRect(ox,oy,sc.w*s,sc.h*s);
  }
  ctx.strokeStyle='rgba(217,180,108,.25)';ctx.lineWidth=1;ctx.strokeRect(ox+sc.bounds.x1*s,oy+sc.bounds.y1*s,(sc.bounds.x2-sc.bounds.x1)*s,(sc.bounds.y2-sc.bounds.y1)*s);
  (sc.portals||[]).forEach(p=>{
    ctx.fillStyle='#7fe0d8';ctx.beginPath();ctx.arc(ox+p.x*s,oy+p.y*s,3,0,6.283);ctx.fill();
  });
  (sc.npcs||[]).forEach(n=>{
    ctx.fillStyle='#e8c98a';ctx.beginPath();ctx.arc(ox+n.x*s,oy+n.y*s,2.6,0,6.283);ctx.fill();
  });
  W.mobs.forEach(m=>{
    if(m.dead)return;
    ctx.fillStyle='#d06a60';ctx.beginPath();ctx.arc(ox+m.x*s,oy+m.y*s,2,0,6.283);ctx.fill();
  });
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(ox+W.px*s,oy+W.py*s,4,0,6.283);ctx.fill();
  ctx.strokeStyle='rgba(246,226,176,.8)';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(ox+W.px*s,oy+W.py*s,7,0,6.283);ctx.stroke();
}

export { W, bindInput, buildParty, buildPlayer, camTarget, checkMobTouch, checkPortals, clampCam, clearMobsNear, distTo, drawMini, entsBox, figureSVG, findPath, hideSay, isPaused, losClear, miniImgs, mountSVG, moveToPoint, nearestFreeCell, npcFigure, propSVG, renderNPCs, renderPartyHUD, renderPortals, renderProps, renderWorld, setEnt, setScene, showSay, showSceneIntro, snapCamera, spawnMobs, startMobBattle, toggleMount, travelTo, tryMove, updateCamera, updateMobs, updateNear, updateParty, walkable, worldTick };
