/* AUTO-GENERATED from packages/core/src — do not edit here. */
import type { CodexRarity, CodexRoleKey, Passenger } from '../types';

/**
 * Achievement medal + passenger codex specifications — SINGLE SOURCE OF TRUTH.
 *
 * Extracted verbatim from apps/web/src/components/AchievementsView.tsx so the
 * Web prototype and the Cocos build describe the same medals, the same 20
 * codex entries and the same rarity colours. Copying these by hand previously
 * let the two ends drift (the minigame even rendered the doctor with the
 * pregnant-passenger sprite).
 */

export interface ZoneMedalSpec {
  id: string;
  title: string;
  difficultyLabel: string;
  startId: number;
  endId: number;
  accentHex: string;
}

export const ZONE_MEDAL_SPECS = [
  {
    id: 'zone_1',
    title: '平峰启航章',
    difficultyLabel: '第一片区 · 1–20 关（入门/90s）',
    startId: 1,
    endId: 20,
    accentHex: '#34D399',
  },
  {
    id: 'zone_2',
    title: '医卫秩序章',
    difficultyLabel: '第二片区 · 21–40 关（90s/75s）',
    startId: 21,
    endId: 40,
    accentHex: '#2DD4BF',
  },
  {
    id: 'zone_3',
    title: '商贸突围章',
    difficultyLabel: '第三片区 · 41–60 关（75s/60s）',
    startId: 41,
    endId: 60,
    accentHex: '#FBBF24',
  },
  {
    id: 'zone_4',
    title: '极速快线章',
    difficultyLabel: '第四片区 · 61–80 关（45s/30s）',
    startId: 61,
    endId: 80,
    accentHex: '#38BDF8',
  },
  {
    id: 'zone_5',
    title: '潮汐镇守章',
    difficultyLabel: '第五片区 · 81–100 关（30s潮汐）',
    startId: 81,
    endId: 100,
    accentHex: '#FB7185',
  },
  {
    id: 'zone_6',
    title: '破冰终章勋',
    difficultyLabel: '第六片区 · 101–120 关（30s冻结）',
    startId: 101,
    endId: 120,
    accentHex: '#A78BFA',
  },
] as const;

export interface CodexEntrySpec {
  key: CodexRoleKey;
  rarity: CodexRarity;
  title: string;
  rankLabel: string;
  unlockHint: string;
  mechanicDesc: string;
  samplePassenger: Passenger;
  badgeType: 'profession' | 'umbrella' | 'frozen' | 'cutter' | 'flavor';
  flavorTag?: string;
}

export const CODEX_ENTRIES: CodexEntrySpec[] = [
  // ========== 3 传说 (Legendary) ==========
  {
    key: 'vip',
    rarity: 'legendary',
    title: '重要人物 VIP',
    rankLabel: 'S级 · 核心护送',
    unlockHint: '随机遭遇 · 必须接上车',
    mechanicDesc: '候车时每隔数秒随机变换目的地，上车后锁定站牌；发车前必须接上车，否则失败。',
    samplePassenger: {
      id: 'codex-vip',
      destination: 'park',
      profession: 'commuter',
      role: 'normal',
      isVip: true,
    },
    badgeType: 'profession',
  },
  {
    key: 'inspector',
    rarity: 'legendary',
    title: '地铁调度督察',
    rankLabel: 'S级 · 传奇增时',
    unlockHint: '偶发护送 · 延长停靠',
    mechanicDesc: '金徽大檐帽站务督察，一旦点击安排上车，立刻为本趟列车延长 +4 秒停靠时间。',
    samplePassenger: {
      id: 'codex-inspector',
      destination: 'techpark',
      profession: 'inspector',
      role: 'normal',
    },
    badgeType: 'profession',
  },
  {
    key: 'doctor',
    rarity: 'legendary',
    title: '孕妇乘客',
    rankLabel: 'S级 · 临时加座',
    unlockHint: '临时加座 · +1 席',
    mechanicDesc: '车厢占用达 5 座以上且未凑齐三人时触发：临时加座 +1（不延长停靠时间）。',
    samplePassenger: {
      id: 'codex-doctor',
      destination: 'campus',
      profession: 'doctor',
      role: 'normal',
    },
    badgeType: 'profession',
  },

  // ========== 5 稀有 (Rare) ==========
  {
    key: 'nurse',
    rarity: 'rare',
    title: '应急护士',
    rankLabel: 'A+级 · 时间缓冲',
    unlockHint: '应急缓冲 · +5 秒',
    mechanicDesc: '车厢占用达 5 座以上且未凑齐三人时触发：停靠时间 +5 秒（不增加座席）。',
    samplePassenger: {
      id: 'codex-nurse',
      destination: 'campus',
      profession: 'nurse',
      role: 'normal',
    },
    badgeType: 'profession',
  },
  {
    key: 'courier',
    rarity: 'rare',
    title: '金牌快递员',
    rankLabel: 'A级 · 同列连送',
    unlockHint: '同列连送 · 票根加成',
    mechanicDesc: '连续从同一列安排上车触发快递连送，额外奖励 +5 票根并延长停靠 +2 秒。',
    samplePassenger: {
      id: 'codex-courier',
      destination: 'techpark',
      profession: 'courier',
      role: 'normal',
    },
    badgeType: 'profession',
  },
  {
    key: 'pupil',
    rarity: 'rare',
    title: '手拉手小学生',
    rankLabel: 'A级 · 双人同行',
    unlockHint: '双人同行 · 占用两座',
    mechanicDesc: '戴小黄帽系红领巾的一对同学，点击队首时将手拉手一起上车（需车厢余 >= 2 座）。',
    samplePassenger: {
      id: 'codex-pupil',
      destination: 'campus',
      profession: 'pupil',
      role: 'normal',
      pairId: 'codex-pair',
    },
    badgeType: 'profession',
  },
  {
    key: 'frozen',
    rarity: 'rare',
    title: '极地冻票旅人',
    rankLabel: '寒霜 · 破冰乘车',
    unlockHint: '寒霜线路 · 需先破冰',
    mechanicDesc: '车票被寒霜锁定无法直接点击上车，需从其他队列先安排数名乘客上车完成破冰解冻。',
    samplePassenger: {
      id: 'codex-frozen',
      destination: 'beach',
      profession: 'tourist',
      role: 'normal',
      frozenClicksLeft: 2,
    },
    badgeType: 'frozen',
  },
  {
    key: 'umbrella',
    rarity: 'rare',
    title: '雨天打伞客',
    rankLabel: '遮挡 · 雨夜专有',
    unlockHint: '雨夜线路 · 遮挡站牌',
    mechanicDesc: '在队伍中段撑伞隐藏头顶站牌（显示 ?），走到队首、换位至队首或使用提示后显形。',
    samplePassenger: {
      id: 'codex-umbrella',
      destination: 'beach',
      profession: 'commuter',
      role: 'normal',
      umbrellaHidden: true,
    },
    badgeType: 'umbrella',
  },

  // ========== 12 普通 (Common) ==========
  {
    key: 'student',
    rarity: 'common',
    title: '大背包学生',
    rankLabel: 'B级 · 双座背包',
    unlockHint: '大背包 · 占用两座',
    mechanicDesc: '背着鼓鼓囊囊的双肩大书包，上车后会占用 2 个车厢座位，但下车时仍算作 1 名同站乘客。',
    samplePassenger: {
      id: 'codex-student',
      destination: 'campus',
      profession: 'student',
      role: 'normal',
      seatCost: 2,
    },
    badgeType: 'profession',
  },
  {
    key: 'cutter',
    rarity: 'common',
    title: '秩序插队者',
    rankLabel: '干扰 · 喊话管制',
    unlockHint: '秩序干扰 · 需喊话管制',
    mechanicDesc: '每隔数次上车会向前挤占 1 个身位；使用【司机喊话】可冻结全员插队者 4 回合。',
    samplePassenger: {
      id: 'codex-cutter',
      destination: 'nightmarket',
      profession: 'commuter',
      role: 'cutter',
      cutterMovesLeft: 3,
    },
    badgeType: 'cutter',
  },
  {
    key: 'hogger',
    rarity: 'common',
    title: '墨镜赖座者',
    rankLabel: '!级 · 占座障碍',
    unlockHint: '没有站牌 · 需请下车',
    mechanicDesc: '没有目的地且无法参与三人下车消除，需用【请下车】或看广告加开清出车厢座位。',
    samplePassenger: {
      id: 'codex-hogger',
      destination: null,
      profession: 'commuter',
      role: 'hogger',
    },
    badgeType: 'profession',
  },
  {
    key: 'commuter',
    rarity: 'common',
    title: '早高峰上班族',
    rankLabel: '常规 · 都市通勤',
    unlockHint: '全线常客 · 按站牌候车',
    mechanicDesc: '系领带的标准化通勤乘客，遵守规则有序排队，按头顶目的地凑齐三人下车。',
    samplePassenger: {
      id: 'codex-commuter',
      destination: 'techpark',
      profession: 'commuter',
      role: 'normal',
    },
    badgeType: 'flavor',
    flavorTag: '通勤',
  },
  {
    key: 'delivery',
    rarity: 'common',
    title: '城市外卖骑手',
    rankLabel: '常规 · 准点赠票',
    unlockHint: '准点达人 · 额外票根',
    mechanicDesc: '戴蓝盔穿黄工装的城市骑手，成功凑齐三人下车时每位额外奖励 +2 票根。',
    samplePassenger: {
      id: 'codex-delivery',
      destination: 'nightmarket',
      profession: 'delivery',
      role: 'normal',
    },
    badgeType: 'flavor',
    flavorTag: '+2票根',
  },
  {
    key: 'elder',
    rarity: 'common',
    title: '银发礼让长者',
    rankLabel: '常规 · 文明赠票',
    unlockHint: '文明礼让 · 额外票根',
    mechanicDesc: '拄拐杖的慈祥长者，文明候车礼让出行，成功凑齐三人下车时每位额外奖励 +3 票根。',
    samplePassenger: {
      id: 'codex-elder',
      destination: 'park',
      profession: 'elder',
      role: 'normal',
    },
    badgeType: 'flavor',
    flavorTag: '+3票根',
  },
  {
    key: 'photographer',
    rarity: 'common',
    title: '站台摄影记者',
    rankLabel: '常规 · 采风延秒',
    unlockHint: '站台采风 · 延长停靠',
    mechanicDesc: '挂着单反相机的记录者，成功凑齐三人下车时额外延长 +1 秒停靠时间。',
    samplePassenger: {
      id: 'codex-photographer',
      destination: 'beach',
      profession: 'photographer',
      role: 'normal',
    },
    badgeType: 'flavor',
    flavorTag: '+1秒',
  },
  {
    key: 'runner',
    rarity: 'common',
    title: '晨练活力跑者',
    rankLabel: '常规 · 轻装出行',
    unlockHint: '轻装常客 · 快速入厢',
    mechanicDesc: '戴运动发带的公园常客，轻装单座快速入厢，常见于中央公园与海滨线路。',
    samplePassenger: {
      id: 'codex-runner',
      destination: 'park',
      profession: 'runner',
      role: 'normal',
    },
    badgeType: 'flavor',
    flavorTag: '晨练',
  },
  {
    key: 'musician',
    rarity: 'common',
    title: '街头吉他音乐人',
    rankLabel: '常规 · 文艺旅人',
    unlockHint: '文艺旅人 · 不占额外座',
    mechanicDesc: '背着吉他盒前往星光夜市演出的乐手，琴包紧贴身侧不占额外座位。',
    samplePassenger: {
      id: 'codex-musician',
      destination: 'nightmarket',
      profession: 'musician',
      role: 'normal',
    },
    badgeType: 'flavor',
    flavorTag: '乐手',
  },
  {
    key: 'shopper',
    rarity: 'common',
    title: '拎篮买菜主妇',
    rankLabel: '常规 · 街坊邻里',
    unlockHint: '街坊邻里 · 日常通勤',
    mechanicDesc: '提着编织菜篮的社区居民，按站台指示有序排队乘车往返市集与公园。',
    samplePassenger: {
      id: 'codex-shopper',
      destination: 'park',
      profession: 'shopper',
      role: 'normal',
    },
    badgeType: 'flavor',
    flavorTag: '邻里',
  },
  {
    key: 'coder',
    rarity: 'common',
    title: '夜班格子衫码农',
    rankLabel: '常规 · 科技园常客',
    unlockHint: '科技园常客 · 单座乘客',
    mechanicDesc: '戴黑框眼镜背轻薄电脑包的程序员，科技园与大学城线路的高频单座乘客。',
    samplePassenger: {
      id: 'codex-coder',
      destination: 'techpark',
      profession: 'coder',
      role: 'normal',
    },
    badgeType: 'flavor',
    flavorTag: '科技',
  },
  {
    key: 'tourist',
    rarity: 'common',
    title: '渔夫帽观光游客',
    rankLabel: '常规 · 城市漫游',
    unlockHint: '度假旅人 · 观光打卡',
    mechanicDesc: '头戴浅黄渔夫帽的度假旅人，喜欢打卡海滨广场、中央公园与星光夜市。',
    samplePassenger: {
      id: 'codex-tourist',
      destination: 'beach',
      profession: 'tourist',
      role: 'normal',
    },
    badgeType: 'flavor',
    flavorTag: '观光',
  },
];

export interface RarityMeta {
  label: string;
  /** Chip background + chip text colour. */
  chipHex: string;
  textHex: string;
  /** Card background once the entry has been collected. */
  cardBgHex: string;
  /** Card border accent. Web defines per-rarity accents but never applies
   *  them (dead code) — every card uses #14161C, so both ends do the same. */
  accentHex: string;
}

/**
 * How many times you must actually meet a passenger before the codex entry
 * counts as collected. Legendaries have to be seen several times, so filling
 * the codex is a real goal instead of something that happens by accident.
 */
export const CODEX_REQUIREMENTS: Record<CodexRarity, number> = {
  legendary: 3,
  rare: 2,
  common: 1,
};

/** Meetings needed to collect an entry of the given rarity. */
export function codexRequirement(rarity: CodexRarity): number {
  return CODEX_REQUIREMENTS[rarity];
}

/** True once the player has met the passenger often enough. */
export function isCodexCollected(rarity: CodexRarity, count: number): boolean {
  return count >= CODEX_REQUIREMENTS[rarity];
}

export const RARITY_META: Record<CodexRarity, RarityMeta> = {
  "legendary": {
    "label": "传说",
    "chipHex": "#FCD34D",
    "textHex": "#020617",
    "cardBgHex": "#2E271E",
    "accentHex": "#14161C"
  },
  "rare": {
    "label": "稀有",
    "chipHex": "#A78BFA",
    "textHex": "#FFFFFF",
    "cardBgHex": "#262947",
    "accentHex": "#14161C"
  },
  "common": {
    "label": "普通",
    "chipHex": "#34D399",
    "textHex": "#020617",
    "cardBgHex": "#222B40",
    "accentHex": "#14161C"
  }
};
