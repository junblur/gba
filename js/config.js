// ゲーム全体のバランス・ルール定数（戦争編サクセス仕様）
export const TOTAL_WEEKS = 200;
export const MATCH_INTERVAL = 10; // 10週ごとに定期試合（将軍視察試合／慰安試合）

export const SAVE_VERSION = 3;
export const STATE_VERSION = 3;

// 初期値
export const INITIAL_STATE = {
  week: 1,
  front: 'south', // north | west | south
  food: 60,       // 0〜100
  rating: 50,     // 将軍評価 0〜100
  stamina: 100,   // 体力 0〜100（ハート1個 = 20）
  luck: 2,        // ツキ 0〜10（星）
  morale: 50,     // 士気 0〜100
};

// 毎週の自動配給（飢え対策）
export const WEEKLY_RATION = 4;

// 3戦線定義
export const FRONTS = {
  north: { id: 'north', name: '北方', desc: '満洲・北支' },
  west:  { id: 'west',  name: '西方', desc: 'ビルマ・インパール' },
  south: { id: 'south', name: '南方', desc: '南洋群島・ニューギニア・フィリピン' },
};

// 行動の消耗・報酬（仮バランス）
export const ACTIONS = {
  rest: {
    label: '休養',
    stamina: 40,
    food: -5,
    morale: 5,
  },
  maintain: {
    label: '陣地整備',
    stamina: -10,
    food: -3,
    morale: 20,
    rating: 2,
  },
};

// 任務（出撃）の危険度定義（出撃＝試合ではない）
export const MISSIONS = {
  safe: {
    id: 'safe',
    label: '安',
    sub: '小リスク',
    stamina: -12,
    food: -3,
    foodGain: [4, 8],
    ratingGain: [0, 2],
    moraleGain: [2, 6],
    statGainChance: 0.45,
    statGainRange: [1, 2],
    injuryChance: 0.03,
    sickChance: 0.03,
    abilityChance: 0.12,
    opponentBase: 44,
  },
  normal: {
    id: 'normal',
    label: '普',
    sub: '標準',
    stamina: -22,
    food: -5,
    foodGain: [8, 14],
    ratingGain: [2, 5],
    moraleGain: [4, 10],
    statGainChance: 0.70,
    statGainRange: [1, 3],
    injuryChance: 0.10,
    sickChance: 0.08,
    abilityChance: 0.22,
    opponentBase: 50,
  },
  danger: {
    id: 'danger',
    label: '危',
    sub: '高リターン',
    stamina: -34,
    food: -8,
    foodGain: [14, 22],
    ratingGain: [5, 10],
    moraleGain: [8, 15],
    statGainChance: 0.90,
    statGainRange: [2, 5],
    injuryChance: 0.25,
    sickChance: 0.15,
    abilityChance: 0.35,
    opponentBase: 58,
  },
};

// 任務でたまに付く、特殊能力（プラス・マイナス特能）の仮リスト。名前は旧日本軍風で、4文字まで。ひらがなは使わず、カタカナで書く（作者の指定）
export const SPECIAL_ABILITIES = {
  positive: [
    { id: 'intimidate', name: '威圧感', kind: 'pos' },
    { id: 'walkoff',    name: '乾坤一擲', kind: 'pos' },
    { id: 'clutch',     name: '逆境不屈', kind: 'pos' },
    { id: 'power_hit',  name: '豪打', kind: 'pos' },
    { id: 'iron_arm',   name: '鉄腕', kind: 'pos' },
    { id: 'steal_pro',  name: '電光石火', kind: 'pos' },
  ],
  negative: [
    { id: 'moody',      name: '気紛レ', kind: 'neg' },
    { id: 'fragile',    name: '蒲柳ノ質', kind: 'neg' },
    { id: 'gopher',     name: '被弾癖', kind: 'neg' },
    { id: 'slow_start', name: '出足鈍シ', kind: 'neg' },
    { id: 'error_prone',name: '落球癖', kind: 'neg' },
  ],
};

// 負傷・病気の回復週数（仮）
export const STATUS_DEFAULT = '元気';
export const STATUS_INJURED = '負傷';
export const STATUS_SICK = '戦病';
export const STATUS_TIRED = '疲労';

// 爆撃。当たる確率は、ツキの星が0なら39%、10なら2%。その間は星の数に合わせて変わる
export const BOMB = { hitAtNoLuck: 0.39, hitAtFullLuck: 0.02, damage: 20, deadlyBelow: 15, luckLoss: 1 };
export const FULL_LUCK = 10; // ツキの星の数
