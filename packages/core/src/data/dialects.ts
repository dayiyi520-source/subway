import type { BroadcastDialect, ProfessionId, SaveData } from '../types';
import { ZONE_MEDAL_SPECS } from './achievements';

export const DIALECT_ORDER: BroadcastDialect[] = [
  'mandarin',
  'cantonese',
  'sichuan',
  'dongbei',
];

export const DIALECT_LABELS: Record<BroadcastDialect, string> = {
  mandarin: '普通话',
  cantonese: '粤语',
  sichuan: '川渝',
  dongbei: '东北话',
};

export type UncleVoiceCategory =
  | 'board'
  | 'board_couple'
  | 'alight'
  | 'combo'
  | 'evict_hogger'
  | 'shout_cutter'
  | 'reject_full'
  | 'revive';

export const UNCLE_LINES: Record<BroadcastDialect, Record<UncleVoiceCategory, string[]>> = {
  mandarin: {
    board: [
      '后面别挤了！往里走，中间都是空的！',
      '后面别挤了！',
      '中间都是空的！',
      '那位拿豆浆的别上来了！小心撒一身！',
      '先下后上，里面还能站三个瘦的！',
      '门边那位别堵门口，往车厢里蹭一蹭！',
      '拿保温杯的大爷您慢悠悠品茶，别烫着！',
    ],
    board_couple: [
      '门口那对小情侣！上车还牵着手，当自己拍偶像剧呢？',
      '腻腻歪歪的情侣回站台谈去！一口气占俩座真不客气！',
      '两口子抓紧往里走，别堵在车门口腻歪！',
    ],
    alight: [
      '滴——到站！刷卡喷射下车，别磨蹭！',
      '中间都是空的！赶紧往里走！',
      '后面别挤了！前面到站正在喷射下车！',
      '到站清场！麻溜往下窜，下一波赶早班呢！',
      '滴！车门大开，三位请飞速腾地儿！',
    ],
    combo: [
      '早高峰奇迹！车厢瞬间清爽！大叔给你点个赞！',
      '后面别挤了！车厢中间全腾空了！',
      '连消清场！这手速不去开高铁屈才了！',
      '全车透心凉！后面排队的全都看呆了！',
    ],
    evict_hogger: [
      '拿保温杯穿人字拖那大爷！请下车晒太阳去吧！',
      '占着茅坑不拉屎的大爷请下去！早高峰不养闲人！',
    ],
    shout_cutter: [
      '戴墨镜那熊孩子别瞎挤！大喇叭盯上你了，站好！',
      '戴墨镜的熊孩子站住！按秩序排队莫往前乱蹿！',
      '后面插队的熊孩子都老实点！按秩序排队！',
    ],
    reject_full: [
      '满了满了！别硬往里塞了，这趟车门都要挤掉了！',
      '车厢塞不下啦！先凑齐三人喷射清场再上！',
    ],
    revive: [
      '站务大叔紧急疏通！让让道，再加停十五秒！',
      '把堵门的先请出去！大伙抓紧时间翻盘！',
    ],
  },
  cantonese: {
    board: [
      '後面咪再逼啦！行入啲，中間大把位呀！',
      '拎住杯豆漿嗰位咪上住啦！陣間倒瀉就大鑊！',
      '唔好企喺車門度阻住地球轉，行入去啦！',
    ],
    board_couple: [
      '呢對拖手仔女喺度癡纏乜嘢呀！上車都要霸兩個位！',
      '早高峰拍拖返屋企啦，一次過擠兩個位入嚟！',
    ],
    alight: [
      '嘀——到站！拍卡落車，唔好阻住後面！',
      '開門放水！三位靚仔靚女飛快彈落車！',
    ],
    combo: [
      '早高峰奇蹟！成卡車即刻鬆晒，正到痺！',
      '連消清場！阿叔睇到眼都凸埋呀！',
    ],
    evict_hogger: [
      '著人字拖拎保溫杯嗰位阿伯，麻煩你起身落車啦！',
      '咪再霸住個位唔郁啦阿叔，落月台飲茶啦！',
    ],
    shout_cutter: [
      '戴黑超嗰個百厭星咪插隊呀！企定定唔好郁！',
      '前面個細路哥咪亂咁捐，睇住大喇叭鬧你呀！',
    ],
    reject_full: [
      '爆晒棚啦！咪再硬塞呀，度門閂唔到啦！',
      '唔夠位啦老友，清走一組先再上車啦！',
    ],
    revive: ['站務阿叔開路！加停十五秒，即刻執生！'],
  },
  sichuan: {
    board: [
      '莫挤莫挤！往里头走嘛，中间空得很！',
      '端豆浆那个娃儿慢点上，莫把别人衣裳弄脏咯！',
      '不要堵在门口嘛，往里挪两步安逸得很！',
    ],
    board_couple: [
      '这两口子手扯手腻歪啥子嘛！一下占两个板凳！',
      '早高峰还撒狗粮，快点往里头挤一挤！',
    ],
    alight: [
      '滴——到站咯！麻溜往下蹿，莫磨蹭！',
      '车门甩开咯！三位巴适下车，莫挡道！',
    ],
    combo: [
      '巴适得板！车厢一下子清清爽爽，早高峰奇迹！',
      '连消清空！大叔看得心花怒放，太神了！',
    ],
    evict_hogger: [
      '穿拖板鞋端保温杯那个大爷！请你下车散步去咯！',
      '莫占着位置不动弹哈大爷，大家都要赶班车！',
    ],
    shout_cutter: [
      '戴墨镜那个瓜娃子莫插队！给你吼定咯站好！',
      '后面拱啥子拱！大喇叭喊你排队听到没得！',
    ],
    reject_full: [
      '挤爆咯挤爆咯！莫硬塞了，门都关不拢了！',
      '没得空位子啦，先下车三个腾腾地儿！',
    ],
    revive: ['站务大叔紧急疏通！加十五秒，雄起翻盘！'],
  },
  dongbei: {
    board: [
      '后边儿别嘎哈挤了！往里挪挪都是空座儿！',
      '端大杯豆浆那老铁先别往上蹭！撒了算谁的！',
      '别卡门框那旮旯，麻溜往里走两步！',
    ],
    board_couple: [
      '门口处对象那俩小年轻！手黏一块儿整走俩座儿啊！',
      '上班点儿还手拉手呢，抓紧往里凑合一下！',
    ],
    alight: [
      '滴——到站！刷卡直接往下呲溜，利索点！',
      '开闸放人咯！三位麻溜下车腾地方！',
    ],
    combo: [
      '老铁太牛了！这波早高峰奇迹，车厢瞬间透亮！',
      '连消嘎嘎清空！大叔我都给你整服了！',
    ],
    evict_hogger: [
      '趿拉人字拖捧保温杯那大爷！请下车遛弯儿去吧！',
      '大爷别老霸占这疙瘩了，早高峰大伙儿都赶时间！',
    ],
    shout_cutter: [
      '戴墨镜那熊孩子别往前拱了！再挤给你整喇叭里！',
      '都老实站道排队！谁插队我盯谁！',
    ],
    reject_full: [
      '塞冒烟儿了哥们！真没地儿站了别硬挤！',
      '座儿满了老铁，先凑齐三个往下送送！',
    ],
    revive: ['站务大叔出马清道！再给加十五秒，整起来！'],
  },
};

export interface MechanicIntroData {
  badge: string;
  badgeTone: 'helper' | 'hazard';
  title: string;
  previewKind:
    | 'timer_autoclear'
    | 'courier'
    | 'student_backpack'
    | 'vip'
    | 'nurse'
    | 'pupil_pair'
    | 'cutter'
    | 'hogger'
    | 'umbrella'
    | 'detour'
    | 'skip_stop'
    | 'sprint_bonus'
    | 'peak_surge'
    | 'frozen_ticket';
  bullets: string[];
}

export const MECHANIC_INTROS: Record<number, MechanicIntroData> = {
  3: {
    badge: '阶段解锁 · 计时发车',
    badgeTone: 'helper',
    title: '75 秒早高峰计时 & 挤一挤',
    previewKind: 'timer_autoclear',
    bullets: [
      '第 3 关起开启早高峰倒计时，手脚麻利才赶得上准点发车！',
      '车内+站台剩余总人数 ≤6 且可清空时，自动按序喷射上车。',
      '卡队时点底部【挤一挤】，直接把两列候车乘客对调位置！',
    ],
  },
  5: {
    badge: '新阻碍 · 第 5 关解锁',
    badgeTone: 'helper',
    title: '大背包考研党（强占 2 座）',
    previewKind: 'student_backpack',
    bullets: [
      '背着砖头书的【大背包学生】一人强占车厢 2 个座位！',
      '只剩 1 个空座时死活挤不上去，提前留出空间。',
      '凑齐三人到站下车时，仍只算 1 名同站乘客。',
    ],
  },
  6: {
    badge: '早高峰提速 · 第 6 关起',
    badgeTone: 'helper',
    title: '60 秒紧凑节奏 + 连消续命',
    previewKind: 'sprint_bonus',
    bullets: [
      '第 6 关起缩短至 60 秒早高峰发车！',
      '每凑齐三人下车立刻 +2 秒，触发连消再 +3 秒！',
      '越快连消时间越宽裕，一路清空爽翻天！',
    ],
  },
  7: {
    badge: '新阻碍 · 第 7 关解锁',
    badgeTone: 'hazard',
    title: '墨镜熊孩子插队 & 司机喊话',
    previewKind: 'cutter',
    bullets: [
      '戴墨镜乱挤的【插队熊孩子】每隔几步往前拱 1 个身位！',
      '站务大叔拿起蓝色【司机喊话】，直接吼定全员 4 回合！',
      '先定住秩序，再把前面的人顺手塞进车厢。',
    ],
  },
  8: {
    badge: '新乘客 · 第 8 关解锁',
    badgeTone: 'helper',
    title: '金牌快递小哥：同列连送',
    previewKind: 'courier',
    bullets: [
      '连续从同一列安排快递小哥上车，立刻触发同列连送！',
      '每次连送奖励 +5 票根，并顺手延长停靠 +2 秒。',
    ],
  },
  9: {
    badge: '新乘客 · 第 9 关解锁',
    badgeTone: 'helper',
    title: '手拉手小情侣（一次占 2 座）',
    previewKind: 'pupil_pair',
    bullets: [
      '腻腻歪歪的【手拉手小情侣】只要在队首就会一起冲上车！',
      '必须至少留有 2 个连续空座才能接他们上车，注意留神！',
    ],
  },
  12: {
    badge: '新阻碍 · 第 12 关解锁',
    badgeTone: 'hazard',
    title: '霸座者 · 广播轰飞机制',
    previewKind: 'hogger',
    bullets: [
      '【霸座者】没有目的地且不会随普通三人消除离开，上车就占座不动！',
      '点击底部【请下车】道具并选中霸座者，即可触发站务大叔广播轰飞，将其永久请离！',
      '合理规划【请下车】次数，别让霸座者把 6 个宝贵座位全部堵死。',
    ],
  },
  14: {
    badge: '新乘客 · 第 14 关解锁',
    badgeTone: 'helper',
    title: '急诊护士：危机+5秒缓冲',
    previewKind: 'nurse',
    bullets: [
      '车厢占用达 5 座以上却暂未凑齐时，在车护士触发急救缓冲！',
      '每关首次触发自动延停 +5 秒，专治差一点满员翻车。',
    ],
  },
  15: {
    badge: '枢纽挑战 · 第 15 关解锁',
    badgeTone: 'hazard',
    title: '雨天打伞盲盒 & 大人物 VIP',
    previewKind: 'vip',
    bullets: [
      '雨天中段乘客撑伞隐藏站牌（?），走到队首或用提示显形！',
      '随机大人物 VIP 概率池解锁：候车乱改站牌，发车前必须接走！',
    ],
  },
  26: {
    badge: '新事件 · 第 26 关解锁',
    badgeTone: 'hazard',
    title: '早高峰突发改道',
    previewKind: 'detour',
    bullets: [
      '送客达标后前方线路突发改道：旧站甩站不停，新增直达站！',
      '优先送走即将甩站的乘客，避免在车里干等。',
    ],
  },
  35: {
    badge: '新玩法 · 第 35 关解锁',
    badgeTone: 'hazard',
    title: '大站快车跳站运行',
    previewKind: 'skip_stop',
    bullets: [
      '带有【跳站】标记的站点开局暂不停靠，凑齐 3 人也不会下车！',
      '先送走开放站点乘客推进进度，跳站会陆续恢复停靠。',
    ],
  },
  55: {
    badge: '新玩法 · 第 55 关解锁',
    badgeTone: 'hazard',
    title: '早高峰潮汐大客流',
    previewKind: 'peak_surge',
    bullets: [
      '站外候车大军（潮汐+N）会在站台空出时自动补入队尾！',
      '保持车厢座位高速流转，别被新一波人潮堵死门外。',
    ],
  },
  80: {
    badge: '终极挑战 · 第 80 关解锁',
    badgeTone: 'hazard',
    title: '寒霜冻票（破冰上车）',
    previewKind: 'frozen_ticket',
    bullets: [
      '带【冻N】标记的乘客车票冻僵无法直接点，需旁列上车 N 次解冻！',
    ],
  },
};

export type MedalTier = 'locked' | 'silver' | 'gold';

export interface AchievementMedal {
  id: string;
  title: string;
  difficultyLabel: string;
  requirementText: string;
  progressText: string;
  tier: MedalTier;
  accentHex: string;
}

export function computeAchievementMedals(save: SaveData): AchievementMedal[] {
  const zoneMedals: AchievementMedal[] = ZONE_MEDAL_SPECS.map((spec) => {
    let clearedCount = 0;
    let zoneStars = 0;
    const totalInZone = spec.endId - spec.startId + 1;
    const maxStars = totalInZone * 3;

    for (let id = spec.startId; id <= spec.endId; id++) {
      const s = save.stars[id] ?? 0;
      if (s > 0 || id < save.unlockedLevel) {
        clearedCount += 1;
      }
      zoneStars += s;
    }

    const bossCleared =
      (save.stars[spec.endId] ?? 0) > 0 || save.unlockedLevel > spec.endId;
    const tier: MedalTier =
      zoneStars >= maxStars ? 'gold' : bossCleared ? 'silver' : 'locked';

    return {
      id: spec.id,
      title: spec.title,
      difficultyLabel: spec.difficultyLabel,
      requirementText:
        tier === 'gold'
          ? '本片区全 60星 完美调度'
          : tier === 'silver'
            ? `已通关第 ${spec.endId} 关 · 集齐 ${maxStars}星 升金章`
            : `通关第 ${spec.endId} 关解锁银章`,
      progressText: `${clearedCount}/${totalInZone} 关 · ${zoneStars}/${maxStars}星`,
      tier,
      accentHex: spec.accentHex,
    };
  });

  const overallBestCombo = Math.max(
    save.campaignBestCombo ?? 0,
    save.endlessBestCombo ?? 0
  );
  const comboTier: MedalTier =
    overallBestCombo >= 8 ? 'gold' : overallBestCombo >= 5 ? 'silver' : 'locked';

  const endlessTier: MedalTier =
    save.endlessBestStops >= 12
      ? 'gold'
      : save.endlessBestStops >= 5
        ? 'silver'
        : 'locked';

  return [
    ...zoneMedals,
    {
      id: 'combo_master',
      title: '黄金连消章',
      difficultyLabel: '全模式连击挑战',
      requirementText:
        comboTier === 'gold'
          ? '已达成 8 连消调度大师'
          : comboTier === 'silver'
            ? '再冲 8 连消升级金章'
            : '单局达成 5 连消解锁银章',
      progressText: `最高 ${overallBestCombo} / 目标 ${comboTier === 'silver' ? 8 : 5}`,
      tier: comboTier,
      accentHex: '#F59E0B',
    },
    {
      id: 'endless_guardian',
      title: '末班守夜章',
      difficultyLabel: '无尽环线耐力挑战',
      requirementText:
        endlessTier === 'gold'
          ? '无尽环线守护 12 站以上'
          : endlessTier === 'silver'
            ? '完成 12 站即可升级金章'
            : '无尽模式完成 5 站解锁银章',
      progressText: `最佳 ${save.endlessBestStops} / 目标 ${endlessTier === 'silver' ? 12 : 5} 站`,
      tier: endlessTier,
      accentHex: '#60A5FA',
    },
  ];
}

export interface RankDispatcherEntry {
  id: string;
  name: string;
  stationTitle: string;
  avatarProf: ProfessionId;
  stars: number;
  unlockedLevel: number;
  endlessStops: number;
  endlessDelivered: number;
  bestCombo: number;
  isFriend: boolean;
  isSelf?: boolean;
}

export const STATION_RIVAL_ENTRIES: RankDispatcherEntry[] = [
  {
    id: 'r-lin',
    name: '虹桥老张',
    stationTitle: '6号线 · 首席调度',
    avatarProf: 'inspector',
    stars: 342,
    unlockedLevel: 118,
    endlessStops: 18,
    endlessDelivered: 420,
    bestCombo: 11,
    isFriend: true,
  },
  {
    id: 'r-song',
    name: '宋老师',
    stationTitle: '5号线 · 高峰之星',
    avatarProf: 'doctor',
    stars: 288,
    unlockedLevel: 98,
    endlessStops: 14,
    endlessDelivered: 318,
    bestCombo: 9,
    isFriend: true,
  },
  {
    id: 'r-zhou',
    name: '早班小周',
    stationTitle: '4号线 · 快车车长',
    avatarProf: 'courier',
    stars: 215,
    unlockedLevel: 76,
    endlessStops: 10,
    endlessDelivered: 225,
    bestCombo: 7,
    isFriend: true,
  },
  {
    id: 'r-chen',
    name: '陈站长',
    stationTitle: '3号线 · 枢钮值班',
    avatarProf: 'nurse',
    stars: 156,
    unlockedLevel: 54,
    endlessStops: 7,
    endlessDelivered: 144,
    bestCombo: 6,
    isFriend: false,
  },
  {
    id: 'r-linjie',
    name: '林姐',
    stationTitle: '2号线 · 科教调度',
    avatarProf: 'elder',
    stars: 96,
    unlockedLevel: 34,
    endlessStops: 5,
    endlessDelivered: 96,
    bestCombo: 5,
    isFriend: true,
  },
  {
    id: 'r-xiaowang',
    name: '实习小王',
    stationTitle: '1号线 · 见习站务',
    avatarProf: 'student',
    stars: 42,
    unlockedLevel: 16,
    endlessStops: 2,
    endlessDelivered: 39,
    bestCombo: 3,
    isFriend: true,
  },
  {
    id: 'r-azhe',
    name: '夜班阿哲',
    stationTitle: '1号线 · 通勤达人',
    avatarProf: 'coder',
    stars: 18,
    unlockedLevel: 7,
    endlessStops: 1,
    endlessDelivered: 18,
    bestCombo: 2,
    isFriend: false,
  },
];

export const METRO_CITIES = [
  '重庆地铁环线',
  '北京地铁1号线',
  '上海地铁2号线',
  '广州地铁3号线',
  '深圳地铁11号线',
  '成都地铁2号线',
  '杭州地铁1号线',
  '武汉地铁2号线',
  '西安地铁2号线',
  '南京地铁1号线',
  '天津地铁1号线',
  '青岛地铁3号线',
  '长沙地铁2号线',
  '苏州地铁1号线',
  '郑州地铁1号线',
] as const;

export type MetroCityName = (typeof METRO_CITIES)[number];

export const PRESET_NICKNAMES = [
  '站台调度员',
  '大喇叭大叔',
  '早高峰战神',
  '末班守夜人',
  '刷卡飞毛腿',
  '虹桥车神',
];

type ReportMoodQuotes = Record<
  import('../types').MorningRushMoodKey,
  string[]
>;

export const REPORT_DIALECT_QUOTES: Record<BroadcastDialect, ReportMoodQuotes> = {
  mandarin: {
    clutch: [
      '最后一秒把门卡住发车，全车早饭都没撒！',
      '卡点进站门都擦出火星子了，稳得一匹！',
    ],
    revive: [
      '眼看要挤爆站台，站务大叔一嗓子硬生生救回整列车！',
      '绝地反击把霸座全轰下车，这班早高峰我说了算！',
    ],
    evict: [
      '穿人字拖霸座那大爷，已经被我请下车晒太阳去咯！',
      '早高峰讲究先来后到，专治各种赖座不走的！',
    ],
    combo: [
      '咔咔三连喷射清场，后面排队的直呼内行！',
      '手速快过屏蔽门，这波连消直接清空半个站台！',
    ],
    cutter: [
      '大喇叭一开谁敢插队？熊孩子老实站得比军训还直！',
      '早高峰秩序守门员上线，想往前拱门都没有！',
    ],
    zero_prop: [
      '零道具纯靠手速硬挤通关，大叔看了都递茶！',
      '不靠喇叭不借外力，全凭眼神把整列车调度妥帖！',
    ],
    endless: [
      '末班环线跑断腿，站台大爷大妈全被我顺顺当当送回家！',
      '连闯数站不喘气，今夜地铁全线我是最靓的调度员！',
    ],
    smooth: [
      '刷卡进站丝滑如风，早高峰也能准点打卡不迟到！',
      '人人有座人人能下，今日站台和谐指数拉满！',
    ],
    fail: [
      '早高峰挤得鞋都差点掉站台，下班再战必须把霸座清出去！',
      '门外还有一大波人往前拱，差一点就能抢闸发车了！',
    ],
  },
  cantonese: {
    clutch: [
      '最後一秒夾實度門開車，成卡車個個都有得返工！',
      '爭少少就趕唔切啦，好彩手快拍卡過關！',
    ],
    revive: [
      '差啲爆棚炒車，阿叔一開咪即刻絕地翻盤，威水！',
      '踢走晒啲霸位阿伯，成個站台即刻鬆晒！',
    ],
    evict: [
      '拎保溫杯霸住兩個位嗰位，請你落月台飲早茶啦！',
      '我睇住成條線嘅秩序，邊個敢賴死唔郁就請邊個落車！',
    ],
    combo: [
      '連消清場快過閃電，後面排隊個個睇到眼凸！',
      '一車車飛快清晒，早高峰簡直行雲流水！',
    ],
    cutter: [
      '大聲公一響邊個仲敢打尖？乖乖地企返入黃線啦！',
      '戴黑超個細路仔企定定，咪以為我睇唔到你捐位！',
    ],
    zero_prop: [
      '一件道具都唔使，純靠手速執生搞掂成班車！',
      '唔使靠救兵，雙手直接清晒成個早高峰月台！',
    ],
    endless: [
      '尾班車連過幾站都冇甩拖，今晚收工加個雙蛋飯！',
      '夜深人靜仲喺度調度，全港鐵路最捱得係你！',
    ],
    smooth: [
      '準點開門準點落車，今日打工仔個個準時返到公司！',
      '排隊整齊車廂涼爽，阿叔都要畀個讚你！',
    ],
    fail: [
      '早高峰逼到隻拖鞋都甩埋，飲啖凍奶茶再同佢死過！',
      '爭少少就清到三個啦，下轉一於早啲開聲趕人！',
    ],
  },
  sichuan: {
    clutch: [
      '最后两秒卡门发车，巴适得板差点就要喊冤咯！',
      '眼看红灯闪完才挤进去，心头咚咚跳得跟打鼓一样！',
    ],
    revive: [
      '站务大叔一嗓子吼翻全场，霸座全飞出去雄起咯！',
      '本来以为要打摆子，结果硬是拐回来了太安逸！',
    ],
    evict: [
      '那个端保温杯霸座的大爷，麻烦去站台喝盖碗茶哈！',
      '莫在车厢头占起茅坑不拉屎，我今天铁面无私得很！',
    ],
    combo: [
      '连消喷射跟下饺子一样巴适，整节车厢爽翻天！',
      '这波手速快得很，后面排队的全都看憨咯！',
    ],
    cutter: [
      '瓜娃子些莫拱咯！大喇叭定住哪个动哪个请出去！',
      '按规矩排起莫乱蹿，早高峰也要讲点江湖道义嘛！',
    ],
    zero_prop: [
      '啥子道具都没用全凭硬控，站长看了都要拜师！',
      '空手套白狼清完整趟早高峰，安逸得不得了！',
    ],
    endless: [
      '末班环线杀穿几大站，四川老表就是顶得住！',
      '夜车跑得飞起，把站台上的老少爷们儿全送稳当咯！',
    ],
    smooth: [
      '上车顺滑下车麻溜，早班打卡稳稳当当不扣钱！',
      '这趟车调度得撇脱得很，一分钟都没耽搁！',
    ],
    fail: [
      '早高峰挤得脑壳发昏，吃碗小面缓口气再来整！',
      '就差临门一脚把门关拢，下把先把霸座收拾咯！',
    ],
  },
  dongbei: {
    clutch: [
      '最后一秒咔嚓关门走人，全车老铁整得挺刺激啊！',
      '就差一哆嗦赶上末班闸机，手速嘎嘎猛！',
    ],
    revive: [
      '大叔拎大喇叭一来清道，把霸座全干飞直接逆风翻盘！',
      '本来都要凉凉了，硬生生给整活过来太带劲了！',
    ],
    evict: [
      '穿人字拖霸座那大爷，赶紧下车遛弯儿去吧别耽误事儿！',
      '早高峰谁赖着不走我专门拾掇谁，铁面站长没毛病！',
    ],
    combo: [
      '连消清场嘎嘎利索，后面排队老铁眼珠子都看直了！',
      '咔咔一顿刷卡喷射，车厢瞬间透亮真解气！',
    ],
    cutter: [
      '大喇叭一吼都老实站道上，谁敢插队我就盯谁！',
      '戴墨镜那熊孩子别拱了，再拱给你喊到站外去！',
    ],
    zero_prop: [
      '一个道具没动全凭真本事通关，这操作没谁了！',
      '纯纯肉身调度整明白一车人，老铁硬核！',
    ],
    endless: [
      '末班环线一通狂跑没掉链子，全线大站都服气！',
      '熬最晚的班开最猛的车，今晚站台属你最排面！',
    ],
    smooth: [
      '上下车倍儿麻溜，早高峰打卡一秒没耽误！',
      '整车顺顺当当发走，站务大叔给你竖大拇哥！',
    ],
    fail: [
      '早高峰挤得棉袄扣子都崩了，喝口热茶下把直接拿下！',
      '差一点儿就腾出空座了，下把看准先治那个霸座的！',
    ],
  },
};

function extractLineTag(routeName: string, isEndless: boolean): string {
  if (isEndless) return '末班环线';
  const left = routeName.split('·')[0]?.trim() || '1号线';
  return left.length <= 8 ? left : '1号线';
}

export function generateMorningRushBattleReport(
  input: import('../types').MorningRushBattleReportInput
): import('../types').MorningRushBattleReport {
  const lineTag = extractLineTag(input.routeName, input.isEndless);
  const seed = Math.abs(Math.floor(input.seedVariant ?? input.delivered + input.maxCombo * 3 + input.levelId));

  let mood: import('../types').MorningRushMoodKey = 'smooth';
  let achievementBadge = '准点之星';
  let personaTitle = `${lineTag}稳健车长`;
  let summaryLine = `稳稳送达 ${input.delivered} 位乘客，获封「${personaTitle}」`;
  let accentTone: import('../types').MorningRushBattleReport['accentTone'] = 'emerald';

  if (input.outcome === 'fail') {
    mood = input.isEndless && input.stopsCleared >= 2 ? 'endless' : 'fail';
    if (input.hoggersEvicted > 0) {
      achievementBadge = '孤勇站务';
      personaTitle = `${lineTag}硬刚霸座勇士`;
      summaryLine = `临危劝退 ${input.hoggersEvicted} 位霸座仍遇早高峰拥堵，获封「${personaTitle}」`;
      accentTone = 'rose';
    } else if (input.isEndless && input.stopsCleared >= 2) {
      achievementBadge = '夜班劳模';
      personaTitle = `末班环线守夜车神`;
      summaryLine = `末班连闯 ${input.stopsCleared} 站狂送 ${input.delivered} 人，获封「${personaTitle}」`;
      accentTone = 'sky';
    } else if (input.maxCombo >= 3) {
      achievementBadge = '高燃惜败';
      personaTitle = `${lineTag}差一秒冲线侠`;
      summaryLine = `飙出 ${input.maxCombo} 连消仍惜败早高峰，获封「${personaTitle}」`;
      accentTone = 'rose';
    } else {
      achievementBadge = '早高峰抗压';
      personaTitle = `${lineTag}抗压打工人`;
      summaryLine = `顶着人潮拼命疏导 ${input.delivered} 人，获封「${personaTitle}」`;
      accentTone = 'rose';
    }
  } else if (input.endTimeLeft !== null && input.endTimeLeft <= 5) {
    mood = 'clutch';
    achievementBadge = '丝血绝杀';
    personaTitle = `${lineTag}压哨车神`;
    summaryLine = `倒计时仅剩 ${input.endTimeLeft} 秒抢闸通关，获封「${personaTitle}」`;
    accentTone = 'gold';
  } else if (input.reviveUsed) {
    mood = 'revive';
    achievementBadge = '绝地翻盘';
    personaTitle = `${lineTag}逆风指挥官`;
    summaryLine =
      input.hoggersEvicted > 0
        ? `逆风轰飞 ${input.hoggersEvicted} 位霸座翻盘，获封「${personaTitle}」`
        : `濒临爆仓绝地逆转准点抵达，获封「${personaTitle}」`;
    accentTone = 'gold';
  } else if (input.hoggersEvicted >= 1) {
    mood = 'evict';
    achievementBadge = '铁面执法';
    personaTitle = `${lineTag}铁面站长`;
    summaryLine = `今日成功劝退 ${input.hoggersEvicted} 位霸座，获封「${personaTitle}」`;
    accentTone = 'gold';
  } else if (input.maxCombo >= 3) {
    mood = 'combo';
    achievementBadge = input.maxCombo >= 5 ? '连消奇迹' : '丝滑连消';
    personaTitle = input.maxCombo >= 5 ? `${lineTag}喷射清场狂魔` : `${lineTag}甩门飞毛腿`;
    summaryLine = `一气呵成 ${input.maxCombo} 连消清空车厢，获封「${personaTitle}」`;
    accentTone = 'sky';
  } else if (input.cuttersStopped >= 2) {
    mood = 'cutter';
    achievementBadge = '秩序主任';
    personaTitle = `${lineTag}大喇叭教导主任`;
    summaryLine = `大喇叭喝退插队 ${input.cuttersStopped} 回，获封「${personaTitle}」`;
    accentTone = 'sky';
  } else if (input.propsUsedCount === 0 && input.levelId >= 3) {
    mood = 'zero_prop';
    achievementBadge = '零道具大师';
    personaTitle = `${lineTag}肉身调度大师`;
    summaryLine = `零道具纯手速送达 ${input.delivered} 人，获封「${personaTitle}」`;
    accentTone = 'emerald';
  } else if (input.victoryStars === 3 && input.endTimeLeft !== null && input.endTimeLeft >= 15) {
    mood = 'smooth';
    achievementBadge = '早班标兵';
    personaTitle = `${lineTag}三星模范站长`;
    summaryLine = `余裕 ${input.endTimeLeft} 秒满星发车，获封「${personaTitle}」`;
    accentTone = 'emerald';
  }

  const quotePool = REPORT_DIALECT_QUOTES[input.dialect]?.[mood] ?? REPORT_DIALECT_QUOTES.mandarin[mood];
  const dialectQuote = quotePool[seed % quotePool.length];
  const dialectLabel = DIALECT_LABELS[input.dialect] ?? '普通话';

  const thirdStat = input.isEndless
    ? { label: '连闯站数', value: `${input.stopsCleared} 站` }
    : input.hoggersEvicted > 0
      ? { label: '劝退霸座', value: `${input.hoggersEvicted} 位` }
      : input.endTimeLeft !== null
        ? { label: '余停秒数', value: `${input.endTimeLeft}s` }
        : { label: '通关星级', value: `${input.victoryStars} 星` };

  const stats: Array<{ label: string; value: string }> = [
    { label: '最高连消', value: `x${Math.max(1, input.maxCombo)}` },
    { label: '送达乘客', value: `${input.delivered} 人` },
    thirdStat,
  ];

  const shareTitle = `【${achievementBadge}】我在第${input.levelId}关${summaryLine}！`;
  const shareQuery = `from=report&level=${input.levelId}&mood=${mood}&combo=${input.maxCombo}`;
  const copyText = `【今日地铁调度战报 · ${lineTag}】${summaryLine}｜${dialectLabel}金句：「${dialectQuote}」`;

  return {
    mood,
    lineTag,
    achievementBadge,
    personaTitle,
    summaryLine,
    dialect: input.dialect,
    dialectLabel,
    dialectQuote,
    accentTone,
    stats,
    shareTitle,
    shareQuery,
    copyText,
    seedVariant: seed,
  };
}

