/* 山河九渡 · 轻提示与弹窗 */
import { $ } from '../core/util.js';

function toast(txt,big){
  const box=$('#toast');
  const d=document.createElement('div');d.className='t';d.textContent=txt;
  if(big)d.style.color='#ffe6a8';
  box.appendChild(d);box.classList.add('on');
  setTimeout(()=>{d.style.opacity='0';d.style.transform='translateY(-8px)';d.style.transition='.4s';setTimeout(()=>d.remove(),400)},1500);
  setTimeout(()=>{if(!box.children.length)box.classList.remove('on')},2200);
}
function modal(title,text,btns){
  const m=$('#modal');
  m.innerHTML='<div class="mbox"><h3>'+title+'</h3><p>'+text+'</p><div class="mbtns"></div></div>';
  const box=m.querySelector('.mbtns');
  (btns||[{t:'知道了'}]).forEach(b=>{
    const el=document.createElement('button');
    el.className='btn '+(b.gold?'gold':'dim');el.textContent=b.t;
    el.onclick=()=>{m.classList.add('hidden');b.fn&&b.fn()};
    box.appendChild(el);
  });
  m.classList.remove('hidden');
}

export { modal, toast };
