/* 山河九渡 · 世界频道 */
import { $, ri } from '../core/util.js';

/* ================= 世界频道 ================= */
const CHAT_POOL=[
 {ch:'sys',t:'【系统】暮鼓三声，落霞镇要落锁了。'},
 {ch:'sys',t:'【系统】寒山今夜有雪，走山道的留意脚下。'},
 {ch:'sys',t:'【系统】封妖司告示：火云涧封印松动，闲人勿近。'},
 {ch:'sys',t:'【系统】漕河帮的货船过了桃溪渡，船头挂白灯。'},
 {ch:'guild',t:'【帮派】柳三：漕河帮招人。夜里走货，胆子大的来。'},
 {ch:'guild',t:'【帮派】赵五：黄沙驿那趟，还差两个人。'},
 {ch:'guild',t:'【帮派】书院季生：读书人也收？会写字就行。'},
 {ch:'world',t:'【世界】卖炭翁：寒山下的炭，今年贵了三文。'},
 {ch:'world',t:'【世界】背剑少年：山门验才第三关，那个姓谢的真不让。'},
 {ch:'world',t:'【世界】苏晚：桃溪渡的鱼今天不咬钩。'},
 {ch:'world',t:'【世界】余七：谁在古寺那边看见灯了？'},
 {ch:'world',t:'【世界】桃坞客：桃花开了。来看，别摘。'},
 {ch:'world',t:'【世界】老秦：火云涧的石头烫脚，别穿薄底鞋。'},
 {ch:'world',t:'【世界】江迟：收玄铁，价钱好说。'},
 {ch:'world',t:'【世界】赶考书生：请问，去落霞镇走哪条路？'},
 {ch:'world',t:'【世界】没名字的人：哪条都行。'},
 {ch:'sys',t:'【系统】县衙贴出告示：妖祸捐，按人头算。'},
 {ch:'sys',t:'【系统】夜里有雾，渡口停船。'},
 {ch:'world',t:'【世界】阿水：船停了。要过河的，明早来。'},
 {ch:'world',t:'【世界】书院季生：先生在窗下坐了一天，没说话。'},
 {ch:'world',t:'【世界】顾照：剑冢的雪，扫不完的。'},
 {ch:'guild',t:'【帮派】柳三：今晚不走货。有人要动手，都别出门。'},
 {ch:'world',t:'【世界】陆青：山上的规矩，山下的活法，哪样都不容易。'},
 {ch:'sys',t:'【系统】远处传来钟声。一声，两声，停了。'}
];
let chatMsgs=[],chatLast=-1,chatOpen=false,chatFilter='all';
function initChat(){
  chatMsgs=[];
  pushChat('sys','【系统】你回到落霞镇。街口有人在卖热豆腐。');
  pushChat('world','【世界】温三娘：酒温好了。人没来。');
  pushChat('guild','【帮派】柳三：新来的？先学会闭嘴。');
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
