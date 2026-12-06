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
    title: '霸座者 & 广播驱逐技能',
    previewKind: 'hogger',
    bullets: [
      '【霸座者】没有目的地且不会随普通三人消除离开，上车就占座不动！',
      '普通【请下车】对霸座者无效，必须点击【广播驱逐】技能才会乖乖下车！',
      '合理规划驱逐次数，别让霸座者把 6 个宝贵座位全部堵死。',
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

export const PRESET_NICKNAMES = [
  '站台调度员',
  '大喇叭大叔',
  '早高峰战神',
  '末班守夜人',
  '刷卡飞毛腿',
  '虹桥车神',
];
