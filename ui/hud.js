/* 山河九渡 · 顶部 HUD 渲染 */
import { audioOn } from '../core/audio.js';
import { S } from '../core/state.js';
import { $, fmt } from '../core/util.js';
import { canonicalSect, SECTS } from '../data/sects.js';
import { expNeed, MAX_LV, stats } from '../systems/progression.js';
import { renderEntryBadges } from './home.js';

function renderHUD(){
  const st=stats();
  const s=SECTS[canonicalSect(S.sect)]||SECTS.luoposhan;
  $('#tName').textContent=S.name;
  $('#tSect').textContent=s.name;
  $('#avLv').textContent='Lv.'+S.lv;
  $('#avatar').querySelector('i').style.backgroundImage='url('+s.art+')';
  if(S.hp==null||S.hp>st.hp)S.hp=st.hp;
  if(S.mp==null||S.mp>st.mp)S.mp=st.mp;
  $('#hpFill').style.width=(S.hp/st.hp*100)+'%';
  $('#mpFill').style.width=(S.mp/st.mp*100)+'%';
  $('#hpTxt').textContent=Math.round(S.hp)+' / '+st.hp;
  $('#mpTxt').textContent=Math.round(S.mp)+' / '+st.mp;
  $('#cGold').textContent=fmt(S.gold);
  $('#cJade').textContent=fmt(S.jade);
  $('#expFill').style.width=(S.lv>=MAX_LV?100:S.exp/expNeed(S.lv)*100)+'%';
  const mb=$('#mountBtn');
  if(mb){
    mb.classList.toggle('on',!!S.mountOn);
    mb.innerHTML=S.mountOn?'<b>下</b>下马':'<b>骑</b>召唤';
  }
  const ab=$('#audioBtn');
  if(ab){
    const on=audioOn();
    ab.classList.toggle('on',on);
    ab.innerHTML=on?'<b>音</b>声音':'<b>静</b>静音';
  }
  renderEntryBadges();
}

export { renderHUD };
