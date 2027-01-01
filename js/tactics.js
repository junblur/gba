export const MAX_TACTIC_LEVEL = 9; // 札のレベルの上限。「おまかせ」だけは6まで（royal_match.js）

// 戦術カードの一覧。数字は、選んだ打席での力と確率の足し引き
export const ATK_TACTICS = [
  { id: 'pull', name: '引っ張り', baseLv: 3, meetMod: -6, powerMod: 14, hrMod: 0.06 },
  { id: 'opposite', name: '流し打ち', baseLv: 3, meetMod: 10, powerMod: -4, hrMod: -0.02 },
  { id: 'center', name: '中堅返し', baseLv: 4, meetMod: 8, powerMod: 4, hrMod: 0.01 },
  { id: 'grounder', name: '転がせ', baseLv: 3, meetMod: 4, powerMod: -6, advanceMod: 0.14 },
  { id: 'contact', name: '巧打多用', baseLv: 4, meetMod: 14, powerMod: -8, kMod: -0.06 },
  { id: 'swing', name: '強振多用', baseLv: 3, meetMod: -10, powerMod: 18, hrMod: 0.08 },
  { id: 'bunt', name: '送り軽打', baseLv: 4, meetMod: 12, powerMod: -20 },
  { id: 'squeeze', name: '決死軽打', baseLv: 2, meetMod: 6, powerMod: -20 },
  { id: 'steal', name: '奪塁', baseLv: 3 },
  { id: 'hit_and_run', name: '走打', baseLv: 3 },
  { id: 'safety', name: '奇襲軽打', baseLv: 3 },
  { id: 'slash', name: '偽装軽打', baseLv: 3, meetMod: 2, powerMod: -10 },
  { id: 'wait', name: '消耗戦', baseLv: 3 },
  { id: 'auto_atk', name: 'おまかせ', baseLv: 4, meetMod: 4, powerMod: 4 },
];

export const DEF_TACTICS = [
  { id: 'pitch_to_contact', name: '打たせてとれ', baseLv: 4, kMod: -0.05, contactMod: -6 },
  { id: 'strikeout', name: '三振を狙え', baseLv: 3, kMod: 0.08, powerMod: 8 },
  { id: 'changeup', name: '緩急重視', baseLv: 4, controlMod: 8, powerMod: -8 },
  { id: 'low_ball', name: '低め中心', baseLv: 4, controlMod: 6, hrMod: -0.05 },
  { id: 'inside', name: '内角攻め', baseLv: 3, controlMod: -4, powerMod: -6, kMod: 0.04 },
  { id: 'outside', name: '外角攻め', baseLv: 4, controlMod: 8, contactMod: -4 },
  { id: 'auto_def', name: 'おまかせ', baseLv: 4, controlMod: 4, contactMod: -3 },
];
