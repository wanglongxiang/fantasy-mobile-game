/* 山河九渡 · 轻提示与弹窗 */
import { $ } from '../core/util.js';

let modalOpen=false, modalSerial=0, skipPop=false, histGuard=false;

function clearModalDom(){
  const m=$('#modal');
  if(!m)return;
  m.classList.add('hidden');
  m.innerHTML='';
}
function closeModal(){
  const m=$('#modal');
  if(!m||m.classList.contains('hidden')){modalOpen=false;return}
  clearModalDom();
  modalOpen=false;
  if(histGuard&&!skipPop){
    try{skipPop=true;histGuard=false;history.back()}
    catch(e){skipPop=false}
  }
}
function bindModalRoot(){
  const m=$('#modal');
  if(!m||m.dataset.bound)return;
  m.dataset.bound='1';
  m.addEventListener('click',e=>{if(e.target===m)closeModal()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modalOpen)closeModal()});
  window.addEventListener('popstate',()=>{
    if(skipPop){skipPop=false;return}
    if(modalOpen){clearModalDom();modalOpen=false}
  });
}
function modal(title,body,btns,opts){
  const m=$('#modal');
  bindModalRoot();
  const rich=!!(opts&&opts.html);
  const list=btns&&btns.length?btns:[{t:'知道了'}];
  m.innerHTML='<div class="mbox" role="dialog" aria-modal="true">'+
    '<button class="mclose" type="button" aria-label="关闭">✕</button>'+
    '<h3>'+title+'</h3>'+
    (rich?'<div class="mbody">'+body+'</div>':'<p>'+body+'</p>')+
    '<div class="mbtns'+(list.length>3?' many':'')+'"></div></div>';
  const box=m.querySelector('.mbtns');
  list.forEach(b=>{
    const el=document.createElement('button');
    el.type='button';
    el.className='btn '+(b.gold?'gold':b.dim?'dim':'');
    el.textContent=b.t;
    if(b.disabled){el.disabled=true;el.classList.add('off')}
    el.onclick=()=>{
      if(b.disabled)return;
      clearModalDom();
      const before=modalSerial;
      try{if(b.fn)b.fn()}
      finally{
        if(modalSerial===before){
          modalOpen=false;
          if(histGuard&&!skipPop){
            try{skipPop=true;histGuard=false;history.back()}catch(e){skipPop=false}
          }
        }
      }
    };
    box.appendChild(el);
  });
  m.querySelector('.mclose').onclick=closeModal;
  m.classList.remove('hidden');
  modalSerial++;
  if(!modalOpen){
    modalOpen=true;
    try{history.pushState({shjzModal:1},'');histGuard=true}catch(e){histGuard=false}
  }
}
function toast(txt,big){
  const box=$('#toast');
  const d=document.createElement('div');d.className='t';d.textContent=txt;
  if(big)d.style.color='#ffe6a8';
  box.appendChild(d);box.classList.add('on');
  setTimeout(()=>{d.style.opacity='0';d.style.transform='translateY(-8px)';d.style.transition='.4s';setTimeout(()=>d.remove(),400)},1500);
  setTimeout(()=>{if(!box.children.length)box.classList.remove('on')},2200);
}

export { closeModal, modal, toast };
