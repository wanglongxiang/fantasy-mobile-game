/* 山河九渡 · 世界频道 */
import { $, ri } from '../core/util.js';

/* ================= 世界频道 ================= */
const CHAT_POOL=[
 {ch:'sys',t:'【系统】暮鼓三声，骊珠洞天要落锁了。'},
 {ch:'sys',t:'【系统】真珠山今夜有雪，走山道的留意脚下。'},
 {ch:'sys',t:'【系统】守境人告示：正阳山封印松动，闲人勿近。'},
 {ch:'sys',t:'【系统】落魄山的货船过了大隋渡口，船头挂白灯。'},
 {ch:'guild',t:'【帮派】李二：落魄山招人。夜里走货，胆子大的来。'},
 {ch:'guild',t:'【帮派】郑大风：大隋驿路那趟，还差两个人。'},
 {ch:'guild',t:'【帮派】崔瀺：读书人也收？会写字就行。'},
 {ch:'world',t:'【世界】卖炭翁：真珠山下的炭，今年贵了三文。'},
 {ch:'world',t:'【世界】背剑少年：真珠山问剑第三场，那个姓宁的真不让。'},
 {ch:'world',t:'【世界】稚圭：大隋渡口的鱼今天不咬钩。'},
 {ch:'world',t:'【世界】朱河：谁在山崖书院那边看见灯了？'},
 {ch:'world',t:'【世界】粉裙女童：桃花开了。来看，别摘。'},
 {ch:'world',t:'【世界】贾晟：正阳山的石头烫脚，别穿薄底鞋。'},
 {ch:'world',t:'【世界】陆沉：收玄铁，价钱好说。'},
 {ch:'world',t:'【世界】赶考书生：请问，去骊珠洞天走哪条路？'},
 {ch:'world',t:'【世界】马苦玄：哪条都行。'},
 {ch:'sys',t:'【系统】县衙贴出告示：妖祸捐，按人头算。'},
 {ch:'sys',t:'【系统】夜里有雾，渡口停船。'},
 {ch:'world',t:'【世界】阿水：船停了。要过河的，明早来。'},
 {ch:'world',t:'【世界】崔瀺：先生在窗下坐了一天，没说话。'},
 {ch:'world',t:'【世界】石叔：剑冢的雪，扫不完的。'},
 {ch:'guild',t:'【帮派】李二：今晚不走货。有人要动手，都别出门。'},
 {ch:'world',t:'【世界】刘羡阳：山上的规矩，山下的活法，哪样都不容易。'},
 {ch:'sys',t:'【系统】远处传来风铃。一声，两声，停了。'}
];
let chatMsgs=[],chatLast=-1,chatOpen=false,chatFilter='all';
function initChat(){
  chatMsgs=[];
  pushChat('sys','【系统】你回到骊珠洞天。街口有人在卖热豆腐。');
  pushChat('world','【世界】宋集薪：酒温好了。人没来。');
  pushChat('guild','【帮派】李二：新来的？先学会闭嘴。');
  for(let k=0;k<10;k++){const m=CHAT_POOL[(k*3+2)%CHAT_POOL.length];pushChat(m.ch,m.t)}
  setInterval(()=>{
    if(document.hidden)return;
    let i=Math.floor(Math.random()*CHAT_POOL.length);
    if(i===chatLast)i=(i+1)%CHAT_POOL.length;
    chatLast=i;
    const m=CHAT_POOL[i];
    pushChat(m.ch,m.t);
  },ri(8000,14000));
}
function pushChat(ch,txt){
  chatMsgs.push({ch,txt});
  if(chatMsgs.length>40)chatMsgs.shift();
  renderChat();
}
function chatSystem(txt){pushChat('sys','【系统】'+txt)}
function renderChat(){
  const box=$('#chatBody');if(!box)return;
  const list=chatMsgs.filter(m=>chatFilter==='all'||m.ch===chatFilter);
  box.innerHTML=list.slice(-16).map(m=>
    '<div class="ln '+(m.ch==='sys'?'sys':m.ch==='guild'?'guild':m.ch==='me'?'me':'')+'">'+m.txt+'</div>'
  ).join('');
  box.scrollTop=box.scrollHeight;
}
function toggleChat(force){
  chatOpen=force===undefined?!chatOpen:force;
  $('#chat').classList.toggle('open',chatOpen);
  document.body.classList.toggle('chatOpen',chatOpen);
  $('#chatTg').textContent=chatOpen?'收起':'展开';
  if(chatOpen)renderChat();
}
function setChatFilter(v){chatFilter=v}

export { CHAT_POOL, chatFilter, chatLast, chatMsgs, chatOpen, chatSystem, initChat, pushChat, renderChat, setChatFilter, toggleChat };
