/* 山河九渡 · 擂台、旧人与 AI 数据 */
const AI_KIND={aggr:'抢攻',turtle:'守势',hex:'缠斗',burst:'后手',counter:'读招',control:'控场'};
const ARENA_FOES=[
  {id:'luqing',n:'刘羡阳',sect:'luoposhan',ai:'burst',lv:0,d:'先让你三招，第四招才出拳。',
   sk:[{n:'起手',pw:1.1,t:'atk'},{n:'静气',pw:0,t:'buff'},{n:'撼山一拳',pw:2.6,t:'atk'}]},
  {id:'guzhao',n:'石叔',sect:'luoposhan',ai:'turtle',lv:1,d:'守到你先急，再还手。',
   sk:[{n:'横挡',pw:0,t:'buff'},{n:'卸力',pw:1.35,t:'atk'},{n:'还礼',pw:2.1,t:'atk'}]},
  {id:'suwan',n:'稚圭',sect:'fengxuemiao',ai:'hex',lv:1,d:'袖子里的针，比剑先到。',
   sk:[{n:'袖里针',pw:1.1,t:'atk',eff:'poison'},{n:'冷香',pw:1.0,t:'atk',eff:'freeze'},{n:'养神',pw:0,t:'heal'}]},
  {id:'jiangchi',n:'陆沉',sect:'baiyujing',ai:'control',lv:2,d:'不急。他等你先动。',
   sk:[{n:'定身',pw:1.15,t:'atk',eff:'stun'},{n:'霜气',pw:1.1,t:'atk',eff:'freeze'},{n:'慢剑',pw:1.9,t:'atk'}]},
  {id:'yuqi',n:'朱河',sect:'fengxuemiao',ai:'aggr',lv:0,d:'七招之内，解决不了就认输。',
   sk:[{n:'快刺',pw:1.55,t:'atk'},{n:'连斩',pw:1.85,t:'atk'},{n:'拼命',pw:2.25,t:'atk'}]},
  {id:'zhaowu',n:'郑大风',sect:'luoposhan',ai:'counter',lv:2,d:'码头上打出来的，不讲招式。',
   sk:[{n:'抱拳',pw:0,t:'buff'},{n:'借力',pw:2.15,t:'atk'},{n:'码头拳',pw:1.45,t:'atk'}]},
  {id:'jisheng',n:'崔瀺',sect:'guanhushuyuan',ai:'turtle',lv:1,d:'读书人也会记仇。',
   sk:[{n:'定风波',pw:0,t:'buff'},{n:'书声',pw:1.3,t:'atk',eff:'stun'},{n:'落笔',pw:2.0,t:'atk'}]},
  {id:'laoqin',n:'贾晟',sect:'baiyujing',ai:'aggr',lv:3,d:'雷比人先到。',
   sk:[{n:'拖雷',pw:1.5,t:'atk'},{n:'断水',pw:2.0,t:'atk'},{n:'不讲理',pw:2.35,t:'atk'}]},
  {id:'shanyue',n:'阮秀',sect:'fengxuemiao',ai:'counter',lv:2,d:'没人见过她认真。',
   sk:[{n:'让你',pw:0,t:'buff'},{n:'借你的力',pw:2.2,t:'atk'},{n:'月下',pw:1.5,t:'atk',eff:'freeze'}]},
  {id:'wuming',n:'马苦玄',sect:'luoposhan',ai:'hex',lv:3,d:'赢了也不笑。',
   sk:[{n:'烟',pw:1.05,t:'atk',eff:'poison'},{n:'闷棍',pw:1.5,t:'atk',eff:'stun'},{n:'止咳',pw:0,t:'heal'}]}
];
const ECHOES=[
  {id:'xielin',n:'宁姚',t:'故人 · 剑',sect:'fengxuemiao',ai:'counter',lv:3,d:'真珠山的雪还在下。她还在等一个人再过一剑。',
   sk:[{n:'春风',pw:1.55,t:'atk'},{n:'收剑',pw:0,t:'buff'},{n:'剑气十八停',pw:2.35,t:'atk'}]},
  {id:'aruo',n:'陈暖树',t:'故人 · 灯',sect:'guanhushuyuan',ai:'hex',lv:4,d:'她还是那副样子，提着一盏不灭的灯。',
   sk:[{n:'浩然气',pw:1.15,t:'atk'},{n:'读书声',pw:1.35,t:'atk',eff:'stun'},{n:'春风化雨',pw:0,t:'heal'}]},
  {id:'laohuai',n:'齐静春',t:'旧事 · 铃',sect:'luoposhan',ai:'turtle',lv:6,d:'树下的影子没有脸，手里却有一枚铃。',
   sk:[{n:'六步走桩',pw:0,t:'buff'},{n:'撼山拳',pw:1.5,t:'atk'},{n:'一拳剑来',pw:2.5,t:'atk'}]}
];

export { AI_KIND, ARENA_FOES, ECHOES };
