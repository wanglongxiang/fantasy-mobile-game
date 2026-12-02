/* 山河九渡 · 通用工具常量 */
const ART='assets/art/';
const $=s=>document.querySelector(s);
const rand=(a,b)=>a+Math.random()*(b-a);
const ri=(a,b)=>Math.floor(rand(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmt=n=>n>=10000?(n/10000).toFixed(n>=100000?0:1)+'万':Math.floor(n);

export { $, ART, clamp, fmt, pick, rand, ri };
