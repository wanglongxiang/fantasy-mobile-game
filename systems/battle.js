/* 山河九渡 · 战斗引擎 */
import { SCENE_MOOD, auSetMood, sfx } from '../core/audio.js';
import { save } from '../core/save.js';
import { curScene } from '../core/scene.js';
import { S } from '../core/state.js';
import { track } from '../core/track.js';
import { $, clamp, pick, rand } from '../core/util.js';
import { ITEMS } from '../data/items.js';
import { MOBS } from '../data/mobs.js';
import { SCENES } from '../data/scenes.js';
import { L } from '../data/lore/index.js';
import { canonicalSect, SECTS } from '../data/sects.js';
import { renderHUD } from '../ui/hud.js';
import { openSheet } from '../ui/sheet.js';
import { modal, toast } from '../ui/toast.js';
import { checkAch } from './achievements.js';
import { renderTutorial, tutAdvance } from './guide.js';
import { activePet, addExp, addItem, hasItem, stats, useItem } from './progression.js';
import { mainEvent, setGC, showEnding, updateQuest } from './quest.js';
import { W, drawMini } from './world.js';

/* ================= 战斗引擎 ================= */
let B=null;
function mkEnemy(item){
  let d,lv;
  if(typeof item==='string'){d=MOBS[item];lv=d.lv}
  else if(item&&item.key){d=MOBS[item.key];lv=item.lv||d.lv}
  else {d=item;lv=item.lv||d.lv}
  const k=1+Math.max(0,lv-d.lv)*.10;
  const hp=Math.round(d.hp*k);
  return {key:item.key||null,d,lv,hp,maxHp:hp,atk:Math.round((d.atk||30)*k),def:Math.round((d.def||15)*k),
    spd:d.spd||18,crit:d.crit||.08,ai:d.ai||null,buffs:{},dead:false};
}
function startBattle(cfg){
  const st=stats();
  if(S.hp<=0||S.hp>st.hp)S.hp=st.hp;
  if(S.hp<st.hp*.3){S.hp=st.hp;toast('调息完毕 · 气血已复原')}
  if(S.mp<0||S.mp>st.mp)S.mp=st.mp;
  B={cfg,wave:0,enemies:[],p:{hp:Math.round(S.hp),mp:Math.round(S.mp),buffs:{},rage:40,lastAct:''},busy:false,auto:false,target:0,over:false};
  B.cfg.scene=B.cfg.scene||S.scene;
  W.paused=true;
  auSetMood('battle');
  spawnWave();
  renderBattleShell();
  $('#battle').classList.remove('hidden');
  S.tab=null;$('#sheet').classList.remove('open');
  updateBars();
  if(S.guide&&!S.guide.seen.battle)tutAdvance('battle');
}
function spawnWave(){
  const w=B.cfg.waves[B.wave]||[];
  B.enemies=w.map(mkEnemy);
  B.target=B.enemies.findIndex(e=>!e.dead);
  if(B.target<0)B.target=0;
}
function renderBattleShell(){
  const cfg=B.cfg;
  const s=SECTS[canonicalSect(S.sect)];
  const sc=SCENES.find(x=>x.id===cfg.scene)||curScene();
  const canCatch=B.enemies.some(e=>MOBS[e.key]&&MOBS[e.key].pet)&&!B.enemies.some(e=>MOBS[e.key]&&MOBS[e.key].boss);
  const html=
  '<div id="btBg" style="background-image:url('+sc.art+')"></div>'+
  '<div class="btTint"></div>'+
  '<div class="btHead"><span class="nm">'+cfg.title+'</span><span class="st">'+(cfg.sub||'')+'</span>'+
    '<button class="auto'+(B.auto?' on':'')+'" id="autoBtn">自动</button>'+
    '<button class="auto" id="quitBtn" style="margin-left:6px">退出</button></div>'+
  '<div class="enemies" id="enemies"></div>'+
  '<div class="btField" id="field"></div>'+
  '<div class="cmd">'+
    '<div class="cmdTop"><span class="rageTxt">怒气</span><div class="rage"><i id="rageFill"></i></div><span class="rageTxt" id="waveTxt"></span></div>'+
    '<div class="skills" id="skills"></div>'+
    '<div class="btRow"><button class="btn sm" id="basicBtn">普通攻击</button>'+
      (canCatch?'<button class="btn sm jade" id="catchBtn">捕捉</button>':'<button class="btn sm jade" id="restBtn">调息</button>')+
      '<button class="btn sm dim" id="itemBtn">用药</button></div>'+
  '</div>';
  $('#battle').innerHTML=html;
  renderEnemies();
  renderField();
  renderSkills();
  $('#autoBtn').onclick=()=>{B.auto=!B.auto;$('#autoBtn').classList.toggle('on',B.auto);if(B.auto)autoTick()};
  $('#quitBtn').onclick=()=>{
    if(B.over)return;
    modal('退出战斗','中途退出，这一趟就算白走。',[{t:'继续打',gold:1},{t:'走',fn:()=>{B&&(B.over=true);returnFromBattle()}}]);
  };
  $('#basicBtn').onclick=()=>playerAct(-1);
  const cb=$('#catchBtn');if(cb)cb.onclick=()=>tryCatch();
  const rb=$('#restBtn');
  if(rb)rb.onclick=()=>{
    if(!B||B.busy||B.over)return;
    B.p.mp=Math.min(stats().mp,B.p.mp+stats().mp*.22);
    floatText('调息','#9ecfd8',14,'hero');updateBars();B.busy=true;
    setTimeout(()=>{if(B&&!B.over){B.busy=false;enemyTurn()}},420);
  };
  $('#itemBtn').onclick=()=>{
    if(!B||B.busy||B.over)return;
    if(!hasItem('potion'))return toast('没有金创药');
    useItem('potion');const st=stats();
    B.p.hp=Math.min(st.hp,B.p.hp+st.hp*.35);
    floatText('+'+Math.round(st.hp*.35),'#8fe0bd',20,'hero');updateBars();save();
  };
  $('#waveTxt').textContent=(B.cfg.waves.length>1?'第 '+(B.wave+1)+'/'+B.cfg.waves.length+' 波':'');
}
function renderEnemies(){
  const box=$('#enemies');if(!box)return;
  box.innerHTML=B.enemies.map((e,i)=>
    '<div class="enemy'+(e.dead?' dead':'')+(i===B.target?' tgt':'')+'" data-e="'+i+'">'+
      '<div class="spr" style="background-image:url('+e.d.art+');'+(e.d.tint?'filter:'+e.d.tint:'')+'"></div>'+
      '<div class="einfo"><div class="ename">'+e.d.n+'</div>'+
        '<div class="ebar"><i style="width:'+(e.hp/e.maxHp*100)+'%"></i></div>'+
        '<div class="elv">Lv.'+e.lv+'</div><div class="buffs">'+buffIcons(e.buffs)+'</div></div>'+
    '</div>').join('');
  box.querySelectorAll('[data-e]').forEach(el=>el.onclick=()=>{
    const i=+el.dataset.e;
    if(B.enemies[i].dead||B.enemies[i].hp<=0)return;
    B.target=i;
    box.querySelectorAll('.enemy').forEach((n,j)=>n.classList.toggle('tgt',j===B.target));
  });
}
function renderField(){
  const sid=canonicalSect(S.sect);
  const s=SECTS[sid]||SECTS.luoposhan,p=activePet();
  const allies=(S.party||[]).map(x=>{
    const asid=canonicalSect(x.sect);
    const art=SECTS[asid]?SECTS[asid].art:SECTS.luoposhan.art;
    const name=L('characters.'+(x.id||'')+'.name',x.n||'');
    return '<div class="ally" style="background-image:url('+art+')"><span>'+name+'</span></div>';
  }).join('');
  $('#field').innerHTML=
  (allies?'<div class="allies" id="allies">'+allies+'</div>':'')+
  '<div class="hero" id="hero"><div class="spr" style="background-image:url('+s.art+')"></div>'+
    '<div class="hinfo"><div class="hname">'+S.name+'</div>'+
    '<div class="hbars"><div class="bar hp"><i id="bpHp"></i></div><div class="bar mp"><i id="bpMp"></i></div></div></div></div>'+
  (p?'<div class="petSide" id="petSide"><div class="spr" style="background-image:url('+MOBS[p.mob].art+')"></div><span>'+(MOBS[p.mob]?MOBS[p.mob].n:p.name)+'</span></div>':'');
}
function renderSkills(){
  const sk=SECTS[canonicalSect(S.sect)].skills;
  $('#skills').innerHTML=sk.map((k,i)=>
    '<button class="sk" data-sk="'+i+'"><span class="si">'+k.i+'</span><span class="sn">'+k.n+'</span><span class="sc">'+k.mp+'</span></button>'
  ).join('');
  $('#skills').querySelectorAll('[data-sk]').forEach(el=>el.onclick=()=>playerAct(+el.dataset.sk));
  refreshSkillState();
}
function refreshSkillState(){
  const sk=SECTS[canonicalSect(S.sect)].skills;if(!B)return;
  $('#skills').querySelectorAll('.sk').forEach((el,i)=>{
    el.classList.toggle('noMp',B.p.mp<sk[i].mp);
  });
}
function buffIcons(b){
  const map={burn:'灼',poison:'毒',stun:'晕',freeze:'冰',armor:'破',atk:'攻',def:'守',regen:'愈'};
  return Object.keys(b).map(k=>'<span style="color:'+(k==='stun'?'#f6e2b0':k==='burn'?'#f09a94':k==='poison'?'#a8e06a':k==='freeze'?'#9ad4f0':'#c9c2b0')+'">'+map[k]+'</span>').join('');
}
function updateBars(){
  if(!B)return;
  const st=stats();
  if(!isFinite(B.p.hp))B.p.hp=st.hp;
  if(!isFinite(B.p.mp))B.p.mp=st.mp;
  B.enemies.forEach((e,i)=>{
    const el=$('#enemies').children[i];if(!el)return;
    el.classList.toggle('dead',e.dead);
    el.querySelector('.ebar>i').style.width=Math.max(0,e.hp/e.maxHp*100)+'%';
    el.querySelector('.buffs').innerHTML=buffIcons(e.buffs);
  });
  const hp=$('#bpHp'),mp=$('#bpMp');
  if(hp)hp.style.width=clamp(B.p.hp/st.hp*100,0,100)+'%';
  if(mp)mp.style.width=clamp(B.p.mp/st.mp*100,0,100)+'%';
  S.hp=B.p.hp;S.mp=B.p.mp;
  const rg=$('#rageFill');if(rg)rg.style.width=clamp(B.p.rage,0,100)+'%';
  renderHUD();refreshSkillState();
}
function floatText(txt,color,size,where){
  const host=$('#battle');if(!host)return;
  let x=50,y=42;
  if(where==='hero'){const el=$('#hero');if(el){const r=el.getBoundingClientRect(),h=host.getBoundingClientRect();x=(r.left-h.left+r.width/2)/h.width*100;y=(r.top-h.top)/h.height*100}}
  else{
    const el=$('#enemies').children[B.target];if(el){const r=el.getBoundingClientRect(),h=host.getBoundingClientRect();x=(r.left-h.left+r.width/2)/h.width*100;y=(r.top-h.top+r.height*.3)/h.height*100}
  }
  const d=document.createElement('div');
  d.className='float';d.textContent=txt;d.style.color=color;d.style.fontSize=size+'px';
  d.style.left=x+'%';d.style.top=y+'%';
  host.appendChild(d);setTimeout(()=>d.remove(),1100);
}
function banner(txt){
  const d=document.createElement('div');d.className='banner';
  d.innerHTML='<div class="bt">'+txt+'</div><div class="bl"></div>';
  d.style.top='30%';
  $('#battle').appendChild(d);setTimeout(()=>d.remove(),1200);
}
function buffMult(o,k){return o.buffs[k]?1+o.buffs[k].v:1}
function tickBuffs(o,isPlayer){
  Object.keys(o.buffs).forEach(k=>{
    const b=o.buffs[k];
    if(!b)return;
    if(k==='burn'||k==='poison'){
      const dmg=Math.max(8,Math.round((isPlayer?stats().hp:o.maxHp)*(k==='burn'?.055:.045)));
      o.hp-=dmg;
      floatText((k==='burn'?'灼 ':'毒 ')+dmg,k==='burn'?'#ff9a7a':'#b6e86a',15,isPlayer?'hero':'enemy');
    }
    b.t--;
    if(b.t<=0)delete o.buffs[k];
  });
  if(o.hp<=0)o.hp=0;
}
function dealDamage(src,dst,pw,opts){
  opts=opts||{};
  let base=src.atk*pw-dst.def*.55;
  base*=rand(.92,1.08);
  if(opts.atkBuff)base*=(1+opts.atkBuff);
  if(dst.buffs.freeze)base*=1.15;
  if(dst.buffs.armor)base*=1.12;
  const db=dst.buffs.def||dst.buffs.defBuff;
  if(db)base/=1+db.v;
  base=Math.max(6,base);
  let crit=Math.random()<(src.crit||.08)+ (opts.crit||0);
  if(crit)base*=1.85;
  base=Math.round(base);
  if(dst.buffs.shield){const s=dst.buffs.shield;if(s.v>=base){s.v-=base;base=0}else{base-=s.v;delete dst.buffs.shield}}
  dst.hp=Math.max(0,dst.hp-base);
  return {dmg:base,crit};
}
function playerAct(ski){
  if(!B||B.busy||B.over)return;
  tickBuffs(B.p,true);
  updateBars();
  if(B.p.hp<=0)return loseBattle();
  if(B.p.buffs.stun){
    delete B.p.buffs.stun;
    B.p.lastAct='stun';
    toast('心神被定，这一手慢了');
    const bt=B;
    setTimeout(()=>{if(B===bt&&!B.over)enemyTurn()},420);
    return;
  }
  const st=stats();
  const sk=SECTS[canonicalSect(S.sect)].skills;
  const isBasic=ski<0;
  const cost=isBasic?0:sk[ski].mp;
  if(!isBasic&&B.p.mp<cost)return toast('法力不足');
  B.busy=true;B.p.mp-=cost;
  const hero=$('#hero');if(hero){hero.classList.add('atk');setTimeout(()=>hero.classList.remove('atk'),480)}
  const s=sk[isBasic?0:ski];
  B.p.lastAct=isBasic?'basic':(s.t||'skill');
  if(!isBasic)sfx(s.t==='heal'?'heal':'skill');
  let target=B.enemies[B.target];
  if(!target||target.dead||target.hp<=0){B.target=B.enemies.findIndex(e=>!e.dead&&e.hp>0);target=B.enemies[B.target]}
  if(!target){B.busy=false;return}
  if(!isBasic)banner(s.n);
  const bt=B;
  setTimeout(()=>{
    if(B!==bt)return;
    if(s.t==='heal'){
      const heal=Math.round(st.atk*s.pw*1.4+B.p.hp*.02);
      B.p.hp=Math.min(st.hp,B.p.hp+heal);
      floatText('+'+heal,'#8fe0bd',19,'hero');
      B.p.buffs.regen={t:3,v:.05};
    }else if(s.t==='buff'){
      B.p.buffs[s.buff==='atk'?'atk':'def']={t:3,v:s.buff==='atk'?.35:.4};
      floatText(s.buff==='atk'?'攻击提升':'护体真气','#f6e2b0',15,'hero');
    }else{
      const pw=(isBasic?1:s.pw)*(1+(S.skLv[isBasic?0:ski]-1)*.06);
      const opts={atkBuff:B.p.buffs.atk?B.p.buffs.atk.v:0,crit:isBasic?0:.05};
      const r=dealDamage({atk:st.atk,crit:st.crit},target,pw,opts);
      showHit(B.target,r);
      if(s.eff){
        const chance={stun:.45,freeze:.5,burn:.75,poison:.7,armor:.8}[s.eff]||.6;
        if(Math.random()<chance){
          target.buffs[s.eff]={t:3,v:0};
          floatText({stun:'眩晕',freeze:'冰封',burn:'灼烧',poison:'中毒',armor:'破甲'}[s.eff],
            s.eff==='stun'?'#f6e2b0':'#9ad4f0',14,'enemy');
        }
      }
      B.p.rage=Math.min(100,B.p.rage+12);
      if(target.hp<=0){
        target.dead=true;renderEnemies();
        const nx=B.enemies.findIndex(e=>!e.dead&&e.hp>0);
        if(nx>=0)B.target=nx;
      }
    }
    updateBars();
    setTimeout(()=>{
      if(B!==bt)return;
      if(checkWin())return;
      enemyTurn();
    },520);
  },260);
}
function showHit(i,r){
  const el=$('#enemies').children[i];
  if(!el)return;
  sfx(r.crit?'crit':'hit');
  el.classList.add('hit');setTimeout(()=>el.classList.remove('hit'),340);
  floatText((r.crit?'暴击 ':'')+r.dmg,r.crit?'#ffd76a':'#ffe9d0',r.crit?26:19,'enemy');
  if(r.crit){
    const d=document.createElement('div');d.className='banner';d.style.top='24%';
    d.innerHTML='<div class="bt" style="font-size:20px;letter-spacing:6px;color:#ffd76a">暴　击</div>';
    $('#battle').appendChild(d);setTimeout(()=>d.remove(),700);
  }
}
function chooseEnemySkill(e){
  const list=e.d.skills||[{n:'攻击',pw:1.2,t:'atk'}];
  const atks=list.filter(s=>s.t!=='buff'&&s.t!=='heal');
  const heavy=atks.slice().sort((a,b)=>b.pw-a.pw)[0]||{n:'攻击',pw:1.2,t:'atk'};
  const quick=atks.slice().sort((a,b)=>a.pw-b.pw)[0]||heavy;
  const buff=list.find(s=>s.t==='buff'),heal=list.find(s=>s.t==='heal');
  const hpR=e.hp/e.maxHp,php=Math.max(0,B.p.hp/stats().hp);
  if(e.ai==='aggr')return Math.random()<.75?heavy:quick;
  if(e.ai==='turtle'){
    if(!e.buffs.def&&hpR>.55)return buff||quick;
    if(hpR<.4&&heal)return heal;
    return Math.random()<.55?heavy:quick;
  }
  if(e.ai==='hex'){
    if(php<.55&&!B.p.buffs.poison)return list.find(s=>s.eff==='poison')||heavy;
    if(hpR<.5&&heal&&Math.random()<.55)return heal;
    return Math.random()<.6?quick:heavy;
  }
  if(e.ai==='burst'){
    if(hpR<.35)return heavy;
    if(!e.buffs.def&&Math.random()<.5)return buff||quick;
    return quick;
  }
  if(e.ai==='counter'){
    if(B.p.lastAct==='skill'&&hpR>.45)return buff||heavy;
    return Math.random()<.6?heavy:quick;
  }
  if(e.ai==='control'){
    if(!B.p.buffs.stun&&!B.p.buffs.freeze)return list.find(s=>s.eff==='stun')||list.find(s=>s.eff==='freeze')||quick;
    return heavy;
  }
  return pick(list);
}
function enemyTurn(){
  if(!B||B.over)return;
  const bt=B;
  const alive=B.enemies.filter(e=>!e.dead);
  if(!alive.length)return checkWin();
  let idx=0;
  const step=()=>{
    if(!B||B.over||B!==bt)return;
    const list=B.enemies.filter(e=>!e.dead&&e.hp>0);
    if(idx>=list.length){
      // 宠物与队友追击
      petAct(()=>allyAct(()=>{
        if(checkWin())return;
        B.busy=false;B.p.rage=Math.min(100,B.p.rage+8);
        updateBars();save();
        if(B.auto)autoTick();
      }));
      return;
    }
    const e=list[idx];idx++;
    tickBuffs(e,false);
    updateBars();
    if(e.hp<=0){e.dead=true;renderEnemies();return setTimeout(step,320)}
    if(e.buffs.stun){
      floatText('眩晕','#f6e2b0',14,'enemy');
      delete e.buffs.stun;
      return setTimeout(step,520);
    }
    const el=$('#enemies').children[B.enemies.indexOf(e)];
    if(el){el.classList.add('atk');setTimeout(()=>el.classList.remove('atk'),420)}
    setTimeout(()=>{
      if(B!==bt||B.over)return;
      const sk=chooseEnemySkill(e);
      if(sk.t==='buff'){
        e.buffs.def={t:3,v:.5};
        floatText('敛息守势','#c9a4f0',13,'enemy');
      }else if(sk.t==='heal'){
        const h=Math.min(120,Math.max(18,Math.round(e.maxHp*.1)));
        e.hp=Math.min(e.maxHp,e.hp+h);
        floatText('+'+h,'#8fe0bd',16,'enemy');
      }else{
        const r=dealDamage({atk:e.atk,crit:e.crit},{...B.p,def:stats().def,buffs:B.p.buffs},sk.pw*(1+B.wave*.05));
        B.p.hp=Math.max(0,B.p.hp-r.dmg);
        const hero=$('#hero');
        if(hero){hero.classList.add('hit');setTimeout(()=>hero.classList.remove('hit'),340)}
        floatText('-'+r.dmg,'#ff9a94',19,'hero');
        sfx('hurt');
        if(sk.eff==='burn')B.p.buffs.burn={t:3,v:0};
        if(sk.eff==='poison')B.p.buffs.poison={t:3,v:0};
        if(sk.eff==='freeze')B.p.buffs.freeze={t:2,v:0};
        if(sk.eff==='stun'&&e.ai&&Math.random()<.4)B.p.buffs.stun={t:2,v:0};
      }
      updateBars();
      if(B.p.hp<=0)return loseBattle();
      setTimeout(step,480);
    },280);
  };
  setTimeout(step,300);
}
function petAct(cb){
  const p=activePet();
  if(!p){return cb()}
  const bt=B;
  const t=B.enemies.find(e=>!e.dead);
  if(!t)return cb();
  const el=$('#petSide');
  if(el){el.style.transform='translateX(18px)';setTimeout(()=>el.style.transform='',360)}
  setTimeout(()=>{
    if(B!==bt)return;
    const dmg=Math.round(p.lv*3.4*p.qual*(1+(p.skills.includes('蛮力')?.2:0)));
    t.hp=Math.max(0,t.hp-dmg);
    floatText(String(dmg),'#a8e6d0',15,'enemy');
    updateBars();
    cb();
  },300);
}
function allyAct(cb){
  const list=S.party||[];
  if(!list.length)return cb();
  let i=0;
  const step=()=>{
    if(!B||B.over||i>=list.length)return cb();
    const t=B.enemies.find(e=>!e.dead&&e.hp>0);
    if(!t)return cb();
    const el=$('#allies')&&$('#allies').children[i];
    if(el){el.classList.add('atk');setTimeout(()=>el.classList.remove('atk'),320)}
    const base=stats().atk*(0.18+Math.random()*0.1)+S.lv*1.2;
    const dmg=Math.max(3,Math.round(base*(1+(B.wave*.06))));
    t.hp=Math.max(0,t.hp-dmg);
    floatText(dmg,'#dfe6d6',13,'enemy');
    i++;updateBars();
    setTimeout(step,240);
  };
  step();
}
function returnFromBattle(){
  $('#battle').classList.add('hidden');
  B=null;setGC(null);
  W.paused=false;
  auSetMood(S.ended&&S.epi!==1?'ending':(SCENE_MOOD[S.scene]||'town'));
  save();renderHUD();
  if(S.pendingEnding){S.pendingEnding=false;save();setTimeout(showEnding,450)}
  if(W.sc){updateQuest();drawMini()}
  renderTutorial();
}
function checkWin(){
  if(!B||B.over)return true;
  if(B.enemies.every(e=>e.dead||e.hp<=0)){
    B.busy=true;
    if(B.wave<B.cfg.waves.length-1){
      B.wave++;
      setTimeout(()=>{
        spawnWave();renderEnemies();updateBars();
        banner('第 '+(B.wave+1)+' 波');
        B.busy=false;
        if(B.auto)autoTick();
      },620);
      return true;
    }
    winBattle();
    return true;
  }
  return false;
}
function gainRewards(rw){
  if(!rw)return [];
  const out=[];
  if(rw.exp){addExp(rw.exp);out.push('修为 +'+rw.exp)}
  if(rw.gold){S.gold+=rw.gold;out.push('银两 +'+rw.gold)}
  if(rw.jade){S.jade+=rw.jade;out.push('仙玉 +'+rw.jade)}
  if(rw.items){for(const k in rw.items){addItem(k,rw.items[k]);out.push(ITEMS[k].n+' ×'+rw.items[k])}}
  return out;
}
function winBattle(){
  if(B.over)return;
  B.over=true;
  sfx('win');
  const cfg=B.cfg;
  const stw=stats();
  S.hp=Math.min(stw.hp,Math.max(1,B.p.hp)+Math.round(stw.hp*.22));
  S.mp=Math.min(stw.mp,B.p.mp+Math.round(stw.mp*.2));
  const rw=cfg.rw||{};
  const lines=gainRewards(rw);
  if(cfg.onWin)try{cfg.onWin()}catch(e){console.error(e)}
  S.wins=(S.wins||0)+1;
  track('battle',{result:'win',title:cfg.title||'',scene:cfg.scene||S.scene,lv:S.lv});
  checkAch();
  save();renderHUD();
  const next=cfg.next||null;
  const box=document.createElement('div');
  box.className='result';
  box.innerHTML='<div class="box"><div style="font-size:9px;letter-spacing:5px;color:#c9a15c">VICTORY</div>'+
    '<h3>战斗胜利</h3><div class="line"></div>'+
    (lines.length?'<div class="rw">'+lines.map(l=>'<span>'+l+'</span>').join('')+'</div>':'<div class="mini">无掉落</div>')+
    '<div class="line"></div>'+
    '<button class="btn gold wide" id="resBtn">'+(next?'接着来':'回去')+'</button></div>';
  $('#battle').appendChild(box);
  box.querySelector('#resBtn').onclick=()=>{
    box.remove();
    if(next){$('#battle').classList.add('hidden');next()}
    else returnFromBattle();
  };
}
function loseBattle(){
  if(B.over)return;
  B.over=true;
  sfx('lose');
  S.lose=(S.lose||0)+1;
  track('battle',{result:'lose',title:B.cfg.title||'',scene:B.cfg.scene||S.scene,lv:S.lv});
  if(B.cfg.onLose)try{B.cfg.onLose()}catch(e){console.error(e)}
  S.hp=Math.max(1,Math.round(stats().hp*.3));
  save();renderHUD();
  const box=document.createElement('div');
  box.className='result';
  box.innerHTML='<div class="box"><div style="font-size:9px;letter-spacing:5px;color:#c9584c">DEFEAT</div>'+
    '<h3 style="color:#f0cfc0">力有不逮</h3><div class="line"></div>'+
    '<div class="mini">你被击退。醒来时，天已经黑了一半。\n回镇上歇一歇，或者再走一趟。</div><div class="line"></div>'+
    '<button class="btn wide" id="loseBtn">回去</button></div>';
  $('#battle').appendChild(box);
  box.querySelector('#loseBtn').onclick=()=>{box.remove();returnFromBattle()};
}
function autoTick(){
  if(!B||!B.auto||B.busy||B.over)return;
  setTimeout(()=>{
    if(!B||!B.auto||B.busy||B.over)return;
    const sk=SECTS[canonicalSect(S.sect)].skills;
    let best=-1;
    for(let i=sk.length-1;i>=0;i--){if(sk[i].t==='atk'&&B.p.mp>=sk[i].mp){best=i;break}}
    if(B.p.hp<stats().hp*.4&&canonicalSect(S.sect)==='guanhushuyuan'&&B.p.mp>=sk[1].mp)best=1;
    playerAct(best);
  },500);
}
function tryCatch(){
  if(!B||B.busy||B.over)return;
  const e=B.enemies[B.target];
  if(!e||e.dead)return toast('目标已倒下');
  if(!e.d.pet)return toast('此妖桀骜，无法结契');
  if(e.hp/e.maxHp>.35)return toast('需将气血压至 35% 以下');
  if(S.pets.length>=8)return toast('灵兽栏已满');
  B.busy=true;
  const chance=.55+ (1-e.hp/e.maxHp)*.4;
  if(Math.random()<chance){
    const p={mob:e.key||'wolf',name:e.d.n,lv:Math.max(1,e.lv-1),qual:+(rand(.95,1.9)).toFixed(2),skills:[],exp:0};
    S.pets.push(p);if(S.petOn<0)S.petOn=S.pets.length-1;
    S.counts.catch=(S.counts.catch||0)+1;
    mainEvent('catch',p.mob);
    B.over=true;
    save();renderHUD();
    const box=document.createElement('div');box.className='result';
    box.innerHTML='<div class="box"><div style="font-size:9px;letter-spacing:5px;color:#8fe0bd">CAPTURED</div>'+
      '<h3 style="font-size:23px">结契成功</h3><div class="line"></div>'+
      '<div style="font-size:13px;color:#f0e4cc">'+(MOBS[p.mob]?MOBS[p.mob].n:p.name)+'　资质 '+p.qual.toFixed(2)+'</div>'+
      '<div class="mini" style="margin-top:8px">已收入灵兽栏，可出战助你</div><div class="line"></div>'+
      '<button class="btn jade wide" id="capBtn">查看灵兽</button></div>';
    $('#battle').appendChild(box);
    box.querySelector('#capBtn').onclick=()=>{box.remove();$('#battle').classList.add('hidden');B=null;W.paused=false;openSheet('pet')};
  }else{
    toast('捕捉失败，妖兽挣脱了');
    setTimeout(()=>{B.busy=false;enemyTurn()},400);
  }
}

export { B, allyAct, autoTick, banner, buffIcons, buffMult, checkWin, chooseEnemySkill, dealDamage, enemyTurn, floatText, gainRewards, loseBattle, mkEnemy, petAct, playerAct, refreshSkillState, renderBattleShell, renderEnemies, renderField, renderSkills, returnFromBattle, showHit, spawnWave, startBattle, tickBuffs, tryCatch, updateBars, winBattle };
