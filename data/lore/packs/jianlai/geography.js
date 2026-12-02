/* 剑来 lore 包 · 地理与场景文案 */
export const geography = {
  town: {
    name: '骊珠洞天·小镇',
    en: 'LIZHU CAVE HEAVEN',
    desc: '一条青石街从泥瓶巷通到廊桥，街尾老槐树下总有人下棋。',
    quote: '小镇没有秘密，只有还没传开的话。',
    ambience: '檐角风铃响了三声。街口有人喊：豆腐，热的。',
    subAreas: ['泥瓶巷', '杏花巷', '福禄街', '学塾', '龙窑', '廊桥']
  },
  bamboo: {
    name: '龙脊山',
    en: 'DRAGON RIDGE',
    desc: '山脊像一条伏着的龙，竹子在石缝里长。',
    quote: '刘羡阳说：山上的石头，比山下的人硬。',
    ambience: '风过竹梢，像有人在很远的地方叹气。'
  },
  luoyan: {
    name: '廊桥',
    en: 'COVERED BRIDGE',
    desc: '廊桥横在龙须河上，桥板被脚步磨得发亮。',
    quote: '石叔说：桥修了三回，水冲了三回。',
    ambience: '桥下流水很急，桥上的风很慢。'
  },
  snow: {
    name: '真珠山',
    en: 'PEARL MOUNTAIN',
    desc: '雪线以上，草木不生。剑冢的碑都朝着山门。',
    quote: '老剑条说：雪盖住的，都是不该再翻出来的。',
    ambience: '雪落在剑鞘上，簌的一声。'
  },
  ferry: {
    name: '大隋渡口',
    en: 'SUI FERRY',
    desc: '渡口只有一条街。白日里船来船往，入夜就只剩水声。',
    quote: '老渡说：河底下的事，岸上的人说不清。',
    ambience: '橹声咿呀。有人在岸边烧纸，火很小。'
  },
  shoal: {
    name: '大隋河滩',
    en: 'SUI RIVERBANK',
    desc: '退潮以后，河心露出一片白石。踩上去，咯吱响。',
    quote: '阿汀说：潮水带走的东西，不一定还回来。',
    ambience: '雨点落在石头上，声音很密。远处有船，没有灯。'
  },
  desert: {
    name: '大隋驿路',
    en: 'SUI POST ROAD',
    desc: '驿站是这条路上唯一的灯。再往东，就是正阳山。',
    quote: '崔六说：这条路上，最不值钱的是命，最值钱的是水。',
    ambience: '风里有沙，打在窗纸上像细小的敲门声。'
  },
  ruins: {
    name: '山崖书院',
    en: 'CLIFF ACADEMY',
    desc: '书院建在山崖上。檐下有风铃，风一吹，整座山都像在读书。',
    quote: '齐静春说：读书不为做官，是为遇事时，心里还有别的声音。',
    ambience: '风铃七声，书声停了。'
  },
  demon: {
    name: '正阳山',
    en: 'ZHENGYANG MOUNTAIN',
    desc: '山是热的。石头缝里冒烟，像大地在喘。',
    quote: '搬山猿说：山是我的，路也是我的。',
    ambience: '远处闷响一声，脚下的碎石跳了跳。'
  },
  peach: {
    name: '彩衣国·桃花渚',
    en: 'PEACH ISLE',
    desc: '桃花渚不通官道。进来的人，大多不是为了赶路。',
    quote: '粉裙女童说：你们山外的人，总爱替山里的事取名。',
    ambience: '花瓣落在水面上，没有声音。'
  }
};

export const portals = {
  'town.east': '东 · 龙脊山',
  'town.south': '南 · 大隋渡口',
  'bamboo.west': '西 · 骊珠洞天',
  'bamboo.east': '东 · 桃花渚',
  'bamboo.north': '北 · 廊桥',
  'luoyan.south': '南 · 龙脊山',
  'luoyan.north': '北 · 真珠山',
  'snow.south': '南 · 龙脊山',
  'snow.west': '西 · 山崖书院',
  'ferry.north': '北 · 骊珠洞天',
  'ferry.east': '东 · 大隋驿路',
  'ferry.south': '南 · 大隋河滩',
  'shoal.north': '北 · 大隋渡口',
  'shoal.east': '东 · 桃花渚',
  'desert.west': '西 · 大隋渡口',
  'desert.east': '东 · 正阳山',
  'ruins.east': '东 · 真珠山',
  'demon.west': '西 · 大隋驿路',
  'peach.west': '西 · 龙脊山',
  'peach.south': '南 · 大隋河滩'
};
