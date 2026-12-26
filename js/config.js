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

// 戦場の厳しさ（作者が選んだ「厳しめ」）。使い方は js/hardship.js。変えたら、模擬プレイで生き残る割合を見直す
export const WEEKLY_MORALE = -3; // 毎週の士気
export const HUNGER = { stamina: -8, morale: -5 }; // 食糧が0の週
export const GLOOM = { at: 25, stamina: -3 }; // 士気がこれ以下の週
export const RETURN_HOME = { stamina: 30, luck: -1, food: 3 }; // 派遣から戻ったとき
export const LUCK_ODDS = { base: 4, step: 0.02 }; // 任務の成功率は、ツキの星4つを基準に、1つごとに2%変わる
export const SUCCESS_LIMITS = { min: 0.1, max: 0.95 };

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
    stamina: 30,
    hungryStamina: 10, // 食糧が0のとき
    food: -8,
    morale: 3,
  },
  maintain: {
    label: '陣地整備',
    stamina: -10,
    food: -3,
    morale: 20,
    rating: 2,
  },
};

// 任務（出撃）の危険度定義（出撃＝試合ではない）。stamina と moraleGain は成功、failStamina と failMorale は失敗したとき。
// 失敗すると食糧と評価は入らず、経験点は半分。food は、成否に関係なく使う分
export const MISSIONS = {
  safe: {
    id: 'safe',
    label: '安',
    sub: '小リスク',
    success: 0.85,
    stamina: -7,
    failStamina: -12,
    luckUp: 0,
    luckDown: 0.4,
    food: -3,
    foodGain: [2, 5],
    ratingGain: [0, 2],
    moraleGain: [2, 4],
    failMorale: -3,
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
    success: 0.75,
    stamina: -12,
    failStamina: -20,
    luckUp: 0.12,
    luckDown: 0.5,
    food: -5,
    foodGain: [5, 9],
    ratingGain: [2, 5],
    moraleGain: [3, 6],
    failMorale: -5,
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
    success: 0.6,
    stamina: -19,
    failStamina: -31,
    luckUp: 0.35,
    luckDown: 0.6,
    food: -8,
    foodGain: [12, 18],
    ratingGain: [5, 10],
    moraleGain: [6, 10],
    failMorale: -8,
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
// 大空襲。爆撃が続けて来る回数と、1回よけるごとの経験点（設計書の筋力15＋技術20）
export const RAID = { waves: 2, points: 35 };
export const FULL_LUCK = 10; // ツキの星の数
