/* 山河九渡 · 面板排版片段 */
import { clamp } from '../core/util.js';

function statBar(n,v,max,c){return '<div style="flex:1"><div class="mini" style="margin-bottom:3px">'+n+'</div><div class="pbar" style="height:4px"><i style="width:'+clamp(v/max*100,4,100)+'%;background:'+c+'"></i></div><div style="font-size:12px;color:#f0e4cc;margin-top:4px;font-weight:600">'+Math.round(v)+'</div></div>'}

function statTile(n,v,d){
  return '<div class="statTile"><div class="sv">'+v+'</div><div class="sn">'+n+'</div><div class="sd">'+d+'</div></div>';
}
function statLine(n,v,d){
  return '<div class="statLine"><div class="sl"><b>'+n+'</b><span>'+d+'</span></div><div class="sv">'+v+'</div></div>';
}
function bonusLine(i,n,v){
  return '<div class="bonusLine"><div class="bi">'+i+'</div><div class="bn">'+n+'</div><div class="bv">'+v+'</div></div>';
}

export { bonusLine, statBar, statLine, statTile };
