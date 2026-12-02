/* 山河九渡 · 坊市面板 */
import { save } from '../../core/save.js';
import { S } from '../../core/state.js';
import { track } from '../../core/track.js';
import { fmt } from '../../core/util.js';
import { EQUIP_SLOTS, ITEMS, QUALITY } from '../../data/items.js';
import { checkAch } from '../../systems/achievements.js';
import { forgeEquip } from '../../systems/equipment.js';
import { addItem } from '../../systems/progression.js';
import { renderHUD } from '../hud.js';
import { eqIcon } from '../icons.js';
import { renderSheet } from '../sheet.js';
import { toast } from '../toast.js';

let shopTab='dan';
function setShopTab(v){shopTab=v}
function renderShop(b){
  const groups={dan:['potion','mana','exp'],cai:['stone','wash','book','forge'],ling:['egg']};
  const tabs=[['dan','丹药'],['cai','材料'],['ling','灵兽'],['eq','装备']];
  let list='';
  if(shopTab==='eq'){
    list=EQUIP_SLOTS.map(sl=>{
      const cur=S.equip[sl.id];
      return '<div class="row">'+eqIcon(sl.id,cur?cur.q:null)+'<div class="main"><div class="nm">'+sl.n+'打造</div>'+
      '<div class="ds">'+(cur?'当前：'+cur.name+' +'+cur.up+'（'+QUALITY[cur.q].n+'）':'尚未装备')+'</div></div>'+
      '<div class="rt"><span class="tag">玄铁×2　500 银两</span><button class="btn sm gold" data-forge="'+sl.id+'">打造</button></div></div>'
    }).join('');
  }else{
    list=groups[shopTab].map(k=>{
      const it=ITEMS[k];
      return '<div class="row"><div class="ico">'+it.i+'</div><div class="main"><div class="nm">'+it.n+'</div><div class="ds">'+it.d+'</div></div>'+
      '<div class="rt"><span class="'+(it.jade?'tag p':'tag')+'">'+(it.jade?it.price+' 仙玉':fmt(it.price)+' 银两')+'</span>'+
      '<button class="btn sm gold" data-buy="'+k+'">买下</button></div></div>'
    }).join('');
  }
  b.innerHTML='<div class="tabs">'+tabs.map(t=>'<button class="tab '+(shopTab===t[0]?'on':'')+'" data-st="'+t[0]+'">'+t[1]+'</button>').join('')+'</div>'+list;
  b.querySelectorAll('[data-st]').forEach(el=>el.onclick=()=>{shopTab=el.dataset.st;renderSheet()});
  b.querySelectorAll('[data-buy]').forEach(el=>el.onclick=()=>{
    const k=el.dataset.buy,it=ITEMS[k];
    if(it.jade){if(S.jade<it.price)return toast('仙玉不足');S.jade-=it.price}
    else{if(S.gold<it.price)return toast('银两不足');S.gold-=it.price}
    addItem(k,1);S.counts.buy=(S.counts.buy||0)+1;
    track('shop_buy',{item:k,currency:it.jade?'jade':'gold',price:it.price,lv:S.lv});
    checkAch(true);save();renderHUD();renderSheet();toast('购得 '+it.n);
  });
  b.querySelectorAll('[data-forge]').forEach(el=>el.onclick=()=>forgeEquip(el.dataset.forge));
}

export { renderShop, setShopTab, shopTab };
