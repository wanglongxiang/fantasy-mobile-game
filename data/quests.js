/* 山河九渡 · 秘境与支线任务数据 */
import { ART } from '../core/util.js';

const DUNGEONS=[
  {id:'d1',n:'青竹旧道',d:'竹子长得比人快。旧道上还留着前年没扫的叶子。',lv:8,art:ART+'scene_bamboo.jpg',mobs:['wolf','snake','plant'],boss:'plant',rw:{exp:620,gold:800,items:{forge:2,stone:3}}},
  {id:'d2',n:'雪下石室',d:'雪把门埋了。推开门，里头反倒比外头暖。',lv:20,art:ART+'scene_snow.jpg',mobs:['wolfsnow','stone'],boss:'stone',rw:{exp:1500,gold:1700,items:{forge:3,stone:4}}},
  {id:'d3',n:'火脉深处',d:'越往里走，越听得见自己的心跳。',lv:32,art:ART+'scene_demon.jpg',mobs:['fire','ghostking'],boss:'fire',rw:{exp:3200,gold:3600,items:{forge:5,stone:6,wash:1}}}
];
const SIDE_QUESTS=[
  {id:'bridge',n:'断桥',scene:'luoyan',npc:'shishu',need:3,kill:['wolf','stone','snake'],
   intro:'石叔指着断桥：“桥头那几只东西不走，桥就修不成。帮我清三只，要峡里的。”',
   turn:'石叔把一碗热汤推过来：“桥能修了。这个你拿着。”',
   done:'桥修好那天，石叔在桥头坐了一夜。',
   rw:{exp:700,gold:900,items:{forge:2,stone:3}}},
  {id:'pearl',n:'落水的珠子',scene:'shoal',npc:'ating',need:3,kill:['sea','ghost','snake'],
   intro:'阿汀望着河心：“我娘的珠子掉在滩上，三只水里的东西守着。你帮我清开，我自己去捡。”',
   turn:'阿汀把珠子攥在手里，笑了笑：“找到了。这个给你，别说是我给的。”',
   done:'阿汀还在滩上等潮退。珠子挂在她脖子上。',
   rw:{exp:1600,gold:1400,jade:10,items:{wash:1}}}
];

export { DUNGEONS, SIDE_QUESTS };
