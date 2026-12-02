/* 山河九渡 · 帮派面板 */
import { save } from '../../core/save.js';
import { S } from '../../core/state.js';
import { track } from '../../core/track.js';
import { GUILD_MEMBERS, GUILD_SHOP } from '../../data/guild.js';
import { buy as buyGuildItem } from '../../services/guild.js';
import { checkAch } from '../../systems/achievements.js';
import { startGuild } from '../../systems/guild.js';
import { addItem } from '../../systems/progression.js';
import { renderHUD } from '../hud.js';
import { closeSheet, renderSheet } from '../sheet.js';
import { toast } from '../toast.js';

function guildRank(c){
  if(c>=120)return '管事';
  if(c>=60)return '押货';
  if(c>=24)return '伙计';
  return '挂名';
}
function renderGuild(b){
  const lv=Math.min(9,1+Math.floor(S.guild.contrib/12));
  const next=lv>=9?null:lv*12;
  const pct=lv>=9?100:Math.min(100,(S.guild.contrib%12)/12*100);
  const roster=GUILD_MEMBERS.concat([{n:S.name,t:guildRank(S.guild.contrib),c:S.guild.contrib,d:'你。',me:true}])
    .sort((a,b)=>b.c-a.c);
  b.innerHTML='<div class="card pad" style="margin-bottom:12px">'+
    '<div style="display:flex;align-items:center;gap:12px"><div class="ico" style="width:46px;height:46px;border-radius:12px;display:grid;place-items:center;font-family:var(--serif);font-size:20px;color:#f6e2b0;background:rgba(217,180,108,.12);border:1px solid var(--line)">落</div>'+
    '<div><div style="font-family:var(--serif);font-size:17px;letter-spacing:2px;color:#fbf2de">落魄山 · '+guildRank(S.guild.contrib)+'</div>'+
    '<div class="mini" style="margin-top:3px">帮众不问你从哪来，只问你敢不敢走夜路。</div></div></div>'+
    '<div style="display:flex;gap:16px;margin-top:12px"><div><div class="mini">贡献</div><div style="font-family:var(--serif);font-size:21px;color:#f6e2b0">'+S.guild.contrib+'</div></div>'+
    '<div><div class="mini">帮中位次</div><div style="font-family:var(--serif);font-size:21px;color:#f6e2b0">'+lv+' 等</div></div>'+
    '<div style="margin-left:auto;text-align:right;font-size:9px;color:#8b9a95;line-height:1.8">今日差事<br>'+Math.min(S.counts.guild||0,3)+' / 3</div></div>'+
    '<div class="pbar" style="height:5px;margin-top:10px"><i style="width:'+pct+'%"></i></div>'+
    '<div class="mini" style="margin-top:5px">'+(next?'再攒 '+(next-S.guild.contrib)+' 贡献，升一等':'已至帮中最高位次')+'</div>'+
  '</div>'+
  '<div class="h2">今日差事</div>'+
  (S.counts.guild>=3?'<div class="empty">今日的货走完了\n柳三说：回去睡吧</div>':
  '<div class="row"><div class="ico">货</div><div class="main"><div class="nm">走一趟夜货</div><div class="ds">路不长，但有人不想让货到。赢了贡献 +3。</div></div>'+
  '<div class="rt"><button class="btn sm gold" id="guildGo">接</button></div></div>')+
  '<div class="h2">帮中兄弟 <em>'+roster.length+'</em></div>'+
  roster.map(m=>
    '<div class="row"'+(m.me?' style="border-color:rgba(217,180,108,.42)"':'')+'><div class="ico">'+m.n.slice(0,1)+'</div>'+
    '<div class="main"><div class="nm">'+m.n+' <span class="tag '+(m.me?'g':'')+'">'+m.t+'</span></div><div class="ds">'+m.d+'</div></div>'+
    '<div class="rt" style="text-align:right"><div style="font-family:var(--serif);font-size:15px;color:#f6e2b0">'+m.c+'</div><div class="mini">贡献</div></div></div>'
  ).join('')+
  '<div class="h2">帮贡兑换 <em>今日供奉</em></div>'+
  GUILD_SHOP.map((it,i)=>{
    const used=S.guild.bought[it.id]||0,left=Math.max(0,it.lim-used);
    return '<div class="row"><div class="ico">'+it.i+'</div><div class="main"><div class="nm">'+it.n+' ×'+it.q+' <span class="tag">'+it.cost+' 贡献</span></div>'+
    '<div class="ds">'+(left?'今日还可换 '+left+' 份':'今日已换完，明日再来')+'</div></div>'+
    '<div class="rt"><button class="btn sm '+(left?'gold':'dim')+'" data-gs="'+i+'" '+(left?'':'disabled')+'>'+(left?'兑换':'已换')+'</button></div></div>'
  }).join('')+
  '<div class="h2">帮规</div><div class="mini" style="line-height:2;padding:0 4px">不抢同帮的货。不在码头动手。出了事，自己担。\n——柳三说，这三条记不住，就别挂名。</div>';
  const g=b.querySelector('#guildGo');if(g)g.onclick=()=>{closeSheet();startGuild()};
  b.querySelectorAll('[data-gs]').forEach(el=>el.onclick=()=>{
    const it=GUILD_SHOP[+el.dataset.gs];
    const used=S.guild.bought[it.id]||0;
    if(used>=it.lim)return toast('今日已换完');
    if(S.guild.contrib<it.cost)return toast('帮贡不足，先走两趟夜货');
    buyGuildItem(it);
    if(it.jade)S.jade+=it.q;else addItem(it.id,it.q);
    if(it.jade)track('spend',{kind:'guild_jade',currency:'contrib',amount:it.cost,lv:S.lv});
    checkAch(true);save();renderSheet();renderHUD();toast('换了 '+it.n+' ×'+it.q);
  });
}

export { guildRank, renderGuild };
