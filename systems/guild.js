/* 山河九渡 · 帮派差事 */
import { S } from '../core/state.js';
import { pick } from '../core/util.js';
import { MOBS } from '../data/mobs.js';
import { canClaimWork, contribute, recordWork } from '../services/guild.js';
import { toast } from '../ui/toast.js';
import { startBattle } from './battle.js';

function startGuild(){
  if(!canClaimWork(3))return toast('今日的货走完了');
  const lv=S.lv+2;
  const key=pick(['ghost','stone','wolfred','sea']);
  startBattle({title:'帮派差事',sub:'为落魄山压货 · '+MOBS[key].n,scene:S.scene,waves:[[{key,lv}]],
    rw:{exp:Math.round(70+lv*14),gold:Math.round(110+lv*18)},
    onWin:()=>{recordWork();contribute(3);toast('货到了 · 贡献 +3')}});
}

export { startGuild };
