/* 山河九渡 · 门派静态数据 */
import { ART } from '../core/util.js';

const SECTS={
  jian:{name:'雪崖剑宗',color:'#7fb6d8',desc:'剑修先学收剑。山上规矩，出剑要有由头。',art:ART+'char_jian.jpg',
    base:{hp:250,mp:80,atk:36,def:18,spd:23,crit:.13},
    skills:[
      {n:'照雪',i:'雪',mp:8,pw:1.55,t:'atk',d:'平平一剑，快过念头。'},
      {n:'回风',i:'风',mp:14,pw:1.15,t:'atk',eff:'bleed',d:'剑锋回带，伤口不肯合。'},
      {n:'断碑',i:'碑',mp:22,pw:2.35,t:'atk',d:'把力都压在一点上，碑也断得。'},
      {n:'收剑',i:'收',mp:18,t:'buff',buff:'atk',d:'剑归鞘，气反而更长。'}
    ]},
  yin:{name:'听松书院',color:'#7fd8b0',desc:'书院也教剑，只是先生先问：你为什么拔剑。',art:ART+'char_yin.jpg',
    base:{hp:290,mp:130,atk:26,def:21,spd:19,crit:.08},
    skills:[
      {n:'清商',i:'商',mp:10,pw:1.15,t:'atk',d:'一声清商，风也停了。'},
      {n:'松风引',i:'松',mp:16,t:'heal',pw:1.6,d:'引松风入脉，慢慢把气养回来。'},
      {n:'琅琅',i:'琅',mp:24,pw:1.35,t:'atk',eff:'stun',d:'书声琅琅，压得人心神一滞。'},
      {n:'定风波',i:'定',mp:20,t:'buff',buff:'def',d:'先定住自己，再谈别的。'}
    ]},
  fa:{name:'云根道观',color:'#b79ae8',desc:'道观在云根。观主说，雷是天上的公文。',art:ART+'char_fa.jpg',
    base:{hp:235,mp:150,atk:40,def:14,spd:20,crit:.11},
    skills:[
      {n:'掌心雷',i:'雷',mp:9,pw:1.6,t:'atk',d:'掌心一点，响在别人耳边。'},
      {n:'玄冰',i:'冰',mp:16,pw:1.25,t:'atk',eff:'freeze',d:'冷得慢，却钻得深。'},
      {n:'天罡火',i:'火',mp:20,pw:1.15,t:'atk',eff:'burn',d:'火不急着烧，先留在人身上。'},
      {n:'五雷正法',i:'罡',mp:26,pw:2.6,t:'atk',d:'观主不许轻用。用了，就要写进观志。'}
    ]},
  shou:{name:'牧山司',color:'#e8a06a',desc:'牧山司管山里的兽，也管山里的人。',art:ART+'char_shou.jpg',
    base:{hp:305,mp:95,atk:32,def:21,spd:21,crit:.12},
    skills:[
      {n:'虎扑',i:'虎',mp:8,pw:1.5,t:'atk',d:'兽先动，人后到。'},
      {n:'兽血',i:'血',mp:16,t:'buff',buff:'atk',d:'热血上头，伤也顾不上。'},
      {n:'裂地',i:'裂',mp:18,pw:1.9,t:'atk',eff:'armor',d:'一爪下去，甲就不成甲。'},
      {n:'万兽',i:'兽',mp:25,pw:2.5,t:'atk',d:'山里所有的声音，一起应你。'}
    ]}
};

export { SECTS };
