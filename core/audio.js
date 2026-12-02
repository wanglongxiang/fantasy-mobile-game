/* 山河九渡 · WebAudio 音效与场景音乐 */
import { B } from '../systems/battle.js';
import { renderHUD } from '../ui/hud.js';
import { toast } from '../ui/toast.js';
import { save } from './save.js';
import { S } from './state.js';

/* ================= 声音 ================= */
/* 不依赖外部音频文件：用 WebAudio 现场合成环境乐与音效 */
const SCENE_MOOD={town:'town',bamboo:'bamboo',luoyan:'snow',snow:'snow',ferry:'ferry',shoal:'ferry',desert:'desert',ruins:'ruins',demon:'demon',peach:'peach'};
const MOODS={
  town:{root:0,scale:[0,2,4,7,9],step:.46,wave:'triangle',vol:.045,drone:7},
  bamboo:{root:2,scale:[0,3,5,7,10],step:.52,wave:'triangle',vol:.04,drone:5},
  snow:{root:5,scale:[0,2,4,7,11],step:.62,wave:'sine',vol:.045,drone:7},
  ferry:{root:0,scale:[0,2,4,7,9],step:.58,wave:'sine',vol:.045,drone:7},
  desert:{root:-3,scale:[0,2,3,7,8],step:.55,wave:'sawtooth',vol:.026,drone:3},
  ruins:{root:-5,scale:[0,2,5,7,10],step:.7,wave:'sine',vol:.04,drone:5},
  demon:{root:-7,scale:[0,1,5,7,8],step:.4,wave:'sawtooth',vol:.028,drone:1},
  peach:{root:4,scale:[0,2,4,7,11],step:.5,wave:'triangle',vol:.042,drone:7},
  battle:{root:-2,scale:[0,3,5,7,10],step:.22,wave:'sawtooth',vol:.038,drone:5},
  ending:{root:0,scale:[0,2,4,7,9],step:.78,wave:'sine',vol:.05,drone:7}
};
const AU={ctx:null,master:null,music:null,sfxG:null,active:false,timer:null,mood:'town',step:0,next:0,noise:null};
function audioOn(){return !!(S&&S.audioOn!==false)}
function auInit(){
  if(AU.ctx)return true;
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return false;
  try{
    AU.ctx=new AC();
    AU.master=AU.ctx.createGain();AU.master.gain.value=.55;AU.master.connect(AU.ctx.destination);
    AU.music=AU.ctx.createGain();AU.music.gain.value=.5;AU.music.connect(AU.master);
    AU.sfxG=AU.ctx.createGain();AU.sfxG.gain.value=.7;AU.sfxG.connect(AU.master);
  }catch(e){AU.ctx=null;return false}
  return true;
}
function auTone(freq,when,dur,type,vol,dest){
  const c=AU.ctx;if(!c)return;
  const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();
  o.type=type||'sine';o.frequency.setValueAtTime(freq,when);
  f.type='lowpass';f.frequency.setValueAtTime(1900,when);
  g.gain.setValueAtTime(.0001,when);
  g.gain.linearRampToValueAtTime(vol,when+.03);
  g.gain.exponentialRampToValueAtTime(.0001,when+Math.max(.06,dur));
  o.connect(f);f.connect(g);g.connect(dest||AU.music);
  o.start(when);o.stop(when+dur+.06);
}
function auNoiseBurst(when,dur,vol,dest){
  const c=AU.ctx;if(!c)return;
  if(!AU.noise){
    const len=Math.floor(c.sampleRate*.5),b=c.createBuffer(1,len,c.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
    AU.noise=b;
  }
  const src=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();
  src.buffer=AU.noise;
  f.type='bandpass';f.frequency.value=1100;f.Q.value=.7;
  g.gain.setValueAtTime(vol,when);
  g.gain.exponentialRampToValueAtTime(.0001,when+Math.max(.03,dur));
  src.connect(f);f.connect(g);g.connect(dest||AU.sfxG);
  src.start(when);src.stop(when+dur+.03);
}
function auSched(){
  if(!AU.ctx||!AU.active||!audioOn())return;
  const t=AU.ctx.currentTime;
  if(AU.next<t)AU.next=t+.05;
  const m=MOODS[AU.mood]||MOODS.town;
  while(AU.next<t+.7){
    const s=AU.step%16;
    if(s===0||s===8)auTone(110*Math.pow(2,m.root/12),AU.next,m.step*3.6,'sine',m.vol*1.15);
    if(s===0)auTone(220*Math.pow(2,(m.root+m.drone)/12),AU.next,m.step*7.5,'sine',m.vol*.5);
    if(Math.random()<(AU.mood==='battle'?.72:.38)){
      const n=m.scale[Math.floor(Math.random()*m.scale.length)]+(Math.random()<.25?12:0);
      const f=330*Math.pow(2,(m.root+n)/12);
      auTone(f,AU.next,m.step*(AU.mood==='battle'?1.4:2.6),m.wave,m.vol);
      if(Math.random()<.18)auTone(f*2,AU.next+.02,m.step*1.1,'sine',m.vol*.4);
    }
    if(AU.mood==='battle'&&s%2===0)auNoiseBurst(AU.next,.05,.018);
    AU.step++;AU.next+=m.step;
  }
}
function auStartMusic(m){
  if(!audioOn()||!AU.active||!AU.ctx)return;
  AU.mood=m||AU.mood;
  AU.step=0;AU.next=AU.ctx.currentTime+.08;
  if(!AU.timer)AU.timer=setInterval(auSched,140);
}
function auStopMusic(){if(AU.timer){clearInterval(AU.timer);AU.timer=null}}
function auSetMood(m){
  if(!m)return;
  AU.mood=m;
  if(!AU.active||!audioOn())return;
  AU.step=0;
  if(AU.ctx)AU.next=AU.ctx.currentTime+.08;
  if(!AU.timer)auStartMusic(m);
}
function auUnlock(){
  if(!audioOn())return;
  if(!auInit())return;
  if(AU.ctx.state==='suspended')AU.ctx.resume();
  AU.active=true;
  AU.master.gain.setTargetAtTime(.55,AU.ctx.currentTime,.12);
  auSetMood(B?'battle':(S&&S.ended&&S.epi!==1?'ending':(SCENE_MOOD[S.scene]||'town')));
}
function auToggle(){
  const on=!audioOn();
  S.audioOn=on;save();
  if(on){
    auUnlock();
    if(AU.ctx)AU.master.gain.setTargetAtTime(.55,AU.ctx.currentTime,.12);
  }else{
    if(AU.ctx)AU.master.gain.setTargetAtTime(0,AU.ctx.currentTime,.08);
    auStopMusic();
  }
  renderHUD();
  toast(on?'声音已开':'声音已关');
}
function sfx(name){
  if(!audioOn()||!AU.active||!AU.ctx)return;
  const c=AU.ctx,t=c.currentTime+.01;
  if(name==='tap'){auTone(660,t,.06,'sine',.045,AU.sfxG)}
  else if(name==='hit'){auNoiseBurst(t,.1,.11);auTone(120,t,.12,'sine',.15,AU.sfxG)}
  else if(name==='crit'){
    auNoiseBurst(t,.16,.16);auTone(96,t,.2,'sawtooth',.16,AU.sfxG);auTone(1320,t,.09,'square',.05,AU.sfxG);
  }
  else if(name==='hurt'){auNoiseBurst(t,.09,.08);auTone(90,t,.16,'triangle',.11,AU.sfxG)}
  else if(name==='skill'){
    const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();
    o.type='triangle';o.frequency.setValueAtTime(280,t);o.frequency.exponentialRampToValueAtTime(880,t+.18);
    f.type='lowpass';f.frequency.value=2200;
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.08,t+.03);g.gain.exponentialRampToValueAtTime(.0001,t+.3);
    o.connect(f);f.connect(g);g.connect(AU.sfxG);o.start(t);o.stop(t+.32);
  }
  else if(name==='heal'){[523,784].forEach((f,i)=>auTone(f,t+i*.09,.35,'sine',.07,AU.sfxG))}
  else if(name==='win'){[523,659,784,1046].forEach((f,i)=>auTone(f,t+i*.12,.5,'triangle',.075,AU.sfxG))}
  else if(name==='lose'){[392,330,262].forEach((f,i)=>auTone(f,t+i*.16,.5,'sine',.075,AU.sfxG))}
  else if(name==='level'){[659,880,1174].forEach((f,i)=>auTone(f,t+i*.1,.4,'sine',.065,AU.sfxG))}
  else if(name==='portal'){
    const o=c.createOscillator(),g=c.createGain();
    o.type='sine';o.frequency.setValueAtTime(880,t);o.frequency.exponentialRampToValueAtTime(220,t+.35);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.06,t+.05);g.gain.exponentialRampToValueAtTime(.0001,t+.4);
    o.connect(g);g.connect(AU.sfxG);o.start(t);o.stop(t+.42);
    auNoiseBurst(t,.3,.04);
  }
  else if(name==='page'){auNoiseBurst(t,.05,.035)}
}
document.addEventListener('visibilitychange',()=>{
  if(!AU.ctx)return;
  if(document.hidden)AU.ctx.suspend();
  else if(audioOn()&&AU.active)AU.ctx.resume();
});
['pointerdown','keydown','touchstart'].forEach(ev=>document.addEventListener(ev,()=>auUnlock(),{once:true}));
document.addEventListener('pointerdown',e=>{
  if(e.target.closest('button,.slot,.dk,.rnd,.sectCard'))sfx('tap');
});

export { AU, MOODS, SCENE_MOOD, auInit, auNoiseBurst, auSched, auSetMood, auStartMusic, auStopMusic, auToggle, auTone, auUnlock, audioOn, sfx };
