/* 山河九渡 · 秘境面板 */
import { S } from '../../core/state.js';
import { DUNGEONS } from '../../data/quests.js';
import { startDungeon } from '../../systems/dungeon.js';
import { closeSheet } from '../sheet.js';

function renderDungeon(b){
  b.innerHTML=DUNGEONS.map(d=>{
    const lock=S.lv<d.lv;
    return '<div class="card pad" style="margin-bottom:10px;'+(lock?'opacity:.55':'')+'">'+
      '<div style="display:flex;gap:12px;align-items:center">'+
        '<div style="width:54px;height:54px;border-radius:14px;background:url('+d.art+') center 40%/cover;border:1px solid var(--line);flex:none"></div>'+
        '<div style="flex:1"><div style="font-family:var(--serif);font-size:16px;letter-spacing:2px;color:#fbf2de">'+d.n+'</div>'+
        '<div class="mini" style="margin-top:4px;line-height:1.7">'+d.d+'</div></div>'+
        '<button class="btn sm '+(lock?'dim':'gold')+'" data-dun="'+d.id+'" '+(lock?'disabled':'')+'>'+(lock?'未通':'进去')+'</button>'+
      '</div>'+
      '<div class="mini" style="margin-top:9px;color:#8fa39a">带得出来：修为 '+d.rw.exp+'　银两 '+d.rw.gold+'　'+(S.dun.clears[d.id]?'<span style="color:#8fe0bd">已经走过一遍</span>':'第一回另有一份仙玉')+'</div>'+
    '</div>'
  }).join('');
  b.querySelectorAll('[data-dun]').forEach(el=>el.onclick=()=>{closeSheet();startDungeon(el.dataset.dun)});
}

/* ---------------- 竞技 ---------------- */

export { renderDungeon };
