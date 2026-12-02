/* 山河九渡 · 创角界面 */
import { sceneById } from '../core/scene.js';
import { S } from '../core/state.js';
import { $ } from '../core/util.js';
import { SECTS } from '../data/sects.js';
import { createCharacter } from '../services/auth.js';
import { renderTutorial } from '../systems/guide.js';
import { buildParty, buildPlayer, moveToPoint, renderWorld } from '../systems/world.js';
import { renderHUD } from './hud.js';
import { modal, toast } from './toast.js';

/* ================= 创角 ================= */
function showCreate(){
  let sel=S.sect||'jian';
  const c=$('#create');
  const build=()=>{
    c.innerHTML='<div class="ch"><div class="t">初出山门</div><div class="s">落 霞 镇 · 山 雨 欲 来</div>'+
      '<div style="font-size:10.5px;line-height:1.9;color:#a9b3ac;margin-top:10px;max-width:280px;margin-left:auto;margin-right:auto">镇子不大。山门在山上，日子在山下。<br>你袖里有一枚旧铜铃，铃口缺了一角。</div></div>'+
    '<div class="sectGrid">'+Object.keys(SECTS).map(k=>{
      const s=SECTS[k];
      return '<button class="sectCard '+(sel===k?'on':'')+'" data-s="'+k+'">'+
        '<div class="p" style="background-image:url('+s.art+')"></div>'+
        '<div class="info"><div class="nm">'+s.name+'</div><div class="ds">'+s.desc+'</div></div></button>'
    }).join('')+'</div>'+
    '<div class="cf"><button class="btn gold wide lg" id="startBtn">下 山</button></div>';
    c.querySelectorAll('[data-s]').forEach(el=>el.onclick=()=>{sel=el.dataset.s;build()});
    c.querySelector('#startBtn').onclick=()=>{
      createCharacter(sel);
      c.classList.add('hidden');
      document.body.classList.remove('creating');
      buildPlayer();buildParty();renderHUD();renderWorld();
      setTimeout(renderTutorial,700);
      toast('你从落霞镇走出来');
      setTimeout(()=>{
        modal('第一章 · 旧物','街尾有棵老槐树。树下坐着个下棋的老人。\n\n去和他说句话。',[{t:'过去',gold:1,fn:()=>{const n=sceneById('town').npcs.find(x=>x.id==='master');if(n)moveToPoint(n.x+24,n.y+26)}}]);
      },600);
    };
  };
  build();
  document.body.classList.add('creating');
  c.classList.remove('hidden');
}

export { showCreate };
