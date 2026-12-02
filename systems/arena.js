/* 山河九渡 · 擂台与旧人重会入口 */
import { save } from '../core/save.js';
import { S } from '../core/state.js';
import { AI_KIND, ARENA_FOES, ECHOES } from '../data/arena.js';
import { SECTS } from '../data/sects.js';
import { recordArena, recordEchoWin } from '../services/rank.js';
import { toast } from '../ui/toast.js';
import { startBattle } from './battle.js';
import { addItem } from './progression.js';
import { mainEvent } from './quest.js';

function duelDef(foe,lv,scale){
  const sec=SECTS[foe.sect]||SECTS.luoposhan;
  const k=1+(lv-1)*.18;
  const mul=foe.ai==='turtle'?1.12:foe.ai==='aggr'?.94:1;
  return {n:foe.n,art:sec.art,lv,ai:foe.ai,
    hp:Math.round(260*k*mul*(scale||1)),
    atk:Math.round(25*k*(scale?1.12:1)),
    def:Math.round(12*k*(scale?1.1:1)),
    spd:20,crit:.11,skills:foe.sk};
}
function arenaDef(name,lv){
  return duelDef({n:name,sect:'jian',ai:'counter',
    sk:[{n:'起手式',pw:1.35,t:'atk'},{n:'压箱底',pw:2.0,t:'atk'},{n:'调息',pw:0,t:'buff'}]},lv);
}
function startArena(id,lv){
  if(S.counts.arena>=5)return toast('今日五场已经打完');
  const foe=ARENA_FOES.find(f=>f.id===id)||ARENA_FOES[0];
  const e=duelDef(foe,lv);
  startBattle({title:'擂台 · '+foe.n,sub:'积分 '+S.arena.pts+' · 套路 '+AI_KIND[foe.ai],scene:'town',waves:[[e]],
    rw:{exp:S.lv*22+80,gold:260,jade:6},
    onWin:()=>{
      recordArena(true);
      mainEvent('arena','arena');toast('赢了 · 积分 +24');
    },
    onLose:()=>{
      recordArena(false);
    }});
}
function startEcho(id){
  const foe=ECHOES.find(f=>f.id===id)||ECHOES[0];
  const lv=Math.max(12,S.lv+foe.lv);
  const e=duelDef(foe,lv,1.35);
  startBattle({title:'旧人重会 · '+foe.n,sub:foe.t+' · '+AI_KIND[foe.ai],scene:'town',waves:[[e]],
    rw:{exp:800+S.lv*45,gold:1200+S.lv*40,jade:6},
    onWin:()=>{
      const wins=recordEchoWin();save();
      if(wins%3===0){addItem('wash',1);toast('三胜 · 洗髓丹 +1')}
      else toast('旧人重会 · 第 '+wins+' 胜');
    }});
}

export { arenaDef, duelDef, startArena, startEcho };
