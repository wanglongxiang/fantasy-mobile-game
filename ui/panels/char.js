/* 山河九渡 · 修行面板 */
import { S } from '../../core/state.js';
import { EQUIP_SLOTS } from '../../data/items.js';
import { MOBS } from '../../data/mobs.js';
import { canonicalSect, SECTS } from '../../data/sects.js';
import { equipScore, equipTotals } from '../../systems/equipment.js';
import { tutorialHelp } from '../../systems/guide.js';
import { activePet, cultRow, realmLabel, stats, upgradeCult } from '../../systems/progression.js';
import { bonusLine, statLine, statTile } from '../format.js';
import { eqIcon } from '../icons.js';
import { openSheet } from '../sheet.js';
import { setEquipFilter } from './equip.js';

function renderChar(b){
  const st=stats(),s=SECTS[canonicalSect(S.sect)]||SECTS.luoposhan,p=activePet(),eq=equipTotals();
  b.innerHTML=
  '<div class="card" style="height:148px;overflow:hidden;margin-bottom:12px;position:relative">'+
    '<div style="position:absolute;inset:0;background:url('+s.art+') center 5%/cover;opacity:.9"></div>'+
    '<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(6,10,15,.92),rgba(6,10,15,.35) 55%,rgba(6,10,15,.75))"></div>'+
    '<div style="position:absolute;left:16px;bottom:14px">'+
      '<div style="font-family:var(--serif);font-size:22px;letter-spacing:3px;color:#fbf2de">'+S.name+'</div>'+
      '<div style="font-size:10px;color:#c9bb9a;margin-top:4px;letter-spacing:1px">'+s.name+' · '+realmLabel(S.lv)+' · Lv.'+S.lv+'</div>'+
      '<div style="font-size:9.5px;color:#8fa39a;margin-top:5px">'+s.desc+'</div>'+
    '</div>'+
    '<div style="position:absolute;right:14px;top:14px;font-family:var(--serif);font-size:11px;letter-spacing:1px;color:#f6e2b0;border:1px solid var(--line);padding:3px 9px;border-radius:8px;background:rgba(0,0,0,.4)">斤两 '+Math.round(st.atk*2+st.def*1.6+st.hp*.22+st.spd*3)+'</div>'+
  '</div>'+
  '<div class="h2">基础属性 <em>已含装备与养成</em></div>'+
  '<div class="statGrid">'+
    statTile('气血',st.hp,'战斗中的生命，归零即败')+
    statTile('法力',st.mp,'施放武学消耗法力')+
    statTile('攻击',st.atk,'招式伤害的基础值')+
    statTile('防御',st.def,'按防御的 55% 折抵伤害')+
    statTile('速度',st.spd,'速度越高，越容易先手')+
    statTile('暴击',(st.crit*100).toFixed(1)+'%','暴击时伤害提高到 185%')+
  '</div>'+
  '<div class="h2">战斗属性 <em>按当前数值换算</em></div>'+
  '<div class="card statList">'+
    statLine('外功伤害',st.atk,'普通攻击与武学招式的基础伤害')+
    statLine('护体抵伤','-'+Math.round(st.def*.55),'每次受击时按防御折抵的伤害点数')+
    statLine('暴击倍率','185%','触发暴击时，本次伤害乘以 1.85')+
    statLine('出手速度',st.spd,'决定战斗中谁先出手，差距越大越明显')+
    statLine('暴击几率',(st.crit*100).toFixed(1)+'%','基础暴击与装备、灵兽加成之和')+
  '</div>'+
  '<div class="h2">养成加成 <em>基础数值之外的来源</em></div>'+
  '<div class="card" style="padding:3px 13px">'+
    bonusLine('修','打坐修炼','攻 +'+Math.round(S.cult*2.2)+'　防 +'+Math.round(S.cult*1.5)+'　血 +'+Math.round(S.cult*10))+
    bonusLine('骑','坐骑喂养','血 +'+Math.round(S.mount*22)+'　速 +'+(S.mount*.5).toFixed(1))+
    bonusLine('宝','法宝淬炼','攻 +'+Math.round(S.art.kunlun*3)+'　防 +'+Math.round(S.art.qiankun*3)+'　血 +'+Math.round(S.art.taixu*26))+
    bonusLine('兽',p?(MOBS[p.mob]?MOBS[p.mob].n:p.name):'灵兽未出战',p?'攻 +'+Math.round(p.lv*2.2*p.qual)+'　血 +'+Math.round(p.lv*8*p.qual)+'　暴 +2.0%':'出战灵兽后生效')+
    bonusLine('装','六合装备','攻 +'+Math.round(eq.atk)+'　防 +'+Math.round(eq.def)+'　血 +'+Math.round(eq.hp)+'　速 +'+Math.round(eq.spd)+'　暴 +'+(eq.crit*100).toFixed(1)+'%')+
  '</div>'+
  '<div class="h2">装备 · 六合 <em>评分 '+equipScore()+'</em></div>'+
  '<div class="eqGrid">'+EQUIP_SLOTS.map(sl=>{
    const it=S.equip[sl.id];
    return '<button class="eqSlotCard'+(it?'':' noq')+'" data-eqnav="'+sl.id+'">'+eqIcon(sl.id,it?it.q:null)+
      '<span class="slotLabel">'+sl.n+'</span><span class="slotItem">'+(it?it.name+' +'+(it.up||0):'未装备')+'</span></button>';
  }).join('')+'</div>'+
  '<div class="h2">随身</div>'+
  '<div class="grid3" style="grid-template-columns:repeat(3,1fr)">'+
    '<button class="btn sm" data-nav="bag">行囊</button>'+
    '<button class="btn sm" data-nav="skill">武学</button>'+
    '<button class="btn sm" data-nav="mount">马厩</button>'+
  '</div>'+
  '<div class="grid2" style="margin-top:8px">'+
    '<button class="btn sm" data-nav="ach">成就</button>'+
    '<button class="btn sm" id="guideAgain">新手引导</button>'+
  '</div>'+
  '<div class="h2">道行淬炼</div>'+
  cultRow('修炼','打坐炼气，永久提升攻防气血',S.cult,'cult',Math.round(300*Math.pow(S.cult+1,1.45)),'gold')+
  cultRow('坐骑','御兽代步，提升气血与速度',S.mount,'mount',600*(S.mount+1),'gold')+
  cultRow('法宝·昆仑镜','攻击 +3 / 级',S.art.kunlun,'kunlun',30*(S.art.kunlun+1),'jade')+
  cultRow('法宝·乾坤袋','防御 +3 / 级',S.art.qiankun,'qiankun',30*(S.art.qiankun+1),'jade')+
  cultRow('法宝·太虚','气血 +26 / 级',S.art.taixu,'taixu',30*(S.art.taixu+1),'jade');
  b.querySelectorAll('[data-eqnav]').forEach(el=>el.onclick=()=>{
    setEquipFilter(el.dataset.eqnav,-1);openSheet('equip');
  });
  b.querySelectorAll('[data-up]').forEach(el=>el.onclick=()=>upgradeCult(el.dataset.up));
  b.querySelectorAll('[data-nav]').forEach(el=>el.onclick=()=>openSheet(el.dataset.nav));
  const ga=b.querySelector('#guideAgain');if(ga)ga.onclick=tutorialHelp;
}

/* ---------------- 装备管理 ---------------- */

export { renderChar };
