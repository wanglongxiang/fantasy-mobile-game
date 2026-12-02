/* 山河九渡 · 天候粒子 */
import { stageSize } from '../core/scene.js';
import { $, rand } from '../core/util.js';

/* ================= 天候 ================= */
let weatherType='fog',weatherPts=[],weatherCtx=null,weatherCv=null;
function setWeather(t){
  weatherType=t||'fog';
  weatherCv=$('#weather');if(!weatherCv)return;
  const r=stageSize(),dpr=Math.min(2,window.devicePixelRatio||1);
  weatherCv.width=r.w*dpr;weatherCv.height=r.h*dpr;
  weatherCv.style.width=r.w+'px';weatherCv.style.height=r.h+'px';
  weatherCtx=weatherCv.getContext('2d');weatherCtx.setTransform(dpr,0,0,dpr,0,0);
  const cfg={snow:52,rain:64,leaf:22,petal:26,sand:52,ash:34,mist:14,fog:18}[weatherType]||18;
  weatherPts=[];
  for(let i=0;i<cfg;i++)weatherPts.push({
    x:Math.random()*r.w,y:Math.random()*r.h,
    r:rand(1,3),vx:weatherType==='sand'?rand(22,60):rand(-14,14),
    vy:weatherType==='snow'?rand(12,34):weatherType==='rain'?rand(260,420):weatherType==='ash'?rand(-26,-10):rand(8,26),
    a:rand(.2,.75),ph:rand(0,6.28),rot:rand(0,6.28)
  });
}
function weatherLoop(){
  requestAnimationFrame(weatherLoop);
  if(!weatherCtx||document.hidden)return;
  const r=stageSize(),ctx=weatherCtx;
  ctx.clearRect(0,0,r.w,r.h);
  const t=Date.now()/1000;
  weatherPts.forEach(p=>{
    p.x+=p.vx*.016+Math.sin(t+p.ph)*.3;p.y+=p.vy*.016;
    if(p.y>r.h+10){p.y=-10;p.x=Math.random()*r.w}
    if(p.y<-20){p.y=r.h+10;p.x=Math.random()*r.w}
    if(p.x>r.w+16)p.x=-16;if(p.x<-16)p.x=r.w+16;
    ctx.globalAlpha=p.a;
    if(weatherType==='rain'){
      ctx.strokeStyle='rgba(180,210,225,.75)';ctx.lineWidth=1.1;
      ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-3,p.y+16);ctx.stroke();
    }else if(weatherType==='sand'||weatherType==='ash'){
      ctx.fillStyle=weatherType==='ash'?'rgba(230,150,110,.6)':'rgba(220,190,140,.55)';
      ctx.beginPath();ctx.arc(p.x,p.y,p.r*.8,0,6.283);ctx.fill();
    }else if(weatherType==='leaf'||weatherType==='petal'){
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot+t*.6);
      ctx.fillStyle=weatherType==='petal'?'rgba(240,180,200,.7)':'rgba(170,200,140,.6)';
      ctx.beginPath();ctx.ellipse(0,0,p.r*1.5,p.r*.8,0,0,6.283);ctx.fill();ctx.restore();
    }else if(weatherType==='mist'||weatherType==='fog'){
      ctx.fillStyle='rgba(200,220,228,.05)';
      ctx.beginPath();ctx.arc(p.x,p.y,p.r*10,0,6.283);ctx.fill();
    }else{
      ctx.fillStyle='rgba(240,246,252,.85)';
      ctx.beginPath();ctx.arc(p.x,p.y,p.r*.7,0,6.283);ctx.fill();
    }
  });
  ctx.globalAlpha=1;
}

export { setWeather, weatherCtx, weatherCv, weatherLoop, weatherPts, weatherType };
