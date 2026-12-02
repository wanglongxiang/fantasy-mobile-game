/* 山河九渡 · 本地埋点 */
/* ================= 本地埋点 ================= */
const EV_KEY='jz_events_v1';
function track(name,data){
  try{
    const q=JSON.parse(localStorage.getItem(EV_KEY)||'[]');
    q.push({t:Date.now(),e:name,d:data||{}});
    while(q.length>300)q.shift();
    localStorage.setItem(EV_KEY,JSON.stringify(q));
  }catch(e){}
}
window.jzEvents=function(){try{return JSON.parse(localStorage.getItem(EV_KEY)||'[]')}catch(e){return[]}};
window.jzEventsClear=function(){try{localStorage.removeItem(EV_KEY)}catch(e){}};

export { EV_KEY, track };
