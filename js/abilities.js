// js/abilities.js
// 特殊能力（異名・特技・弱点/病癖）定義と判定ヘルパー（MVP版）

// 名前は旧日本軍風で、4文字まで。ひらがなは使わず、カタカナで書く（作者の指定）
export const ABILITY_DEFS = {
  // ===== 異名（gold：最高位）=====
  kessenya: {
    id: 'kessenya',
    name: '決戦屋',
    type: 'gold',
    role: 'batter',
    trigger: 'risp',
    desc: '得点圏で巧打・長打力大幅UP',
    warDesc: '重要任務・危険任務の成功率UP',
    bonus: { meet: 15, power: 15 },
    warEffect: { dangerRateAdd: 0.1 },
  },
  taihou: {
    id: 'taihou',
    name: '大砲',
    type: 'gold',
    role: 'batter',
    trigger: 'power_swing',
    desc: '強振時に弾道・長打力大幅UP',
    warDesc: 'なし（試合特化）',
    bonus: { power: 20 },
    warEffect: {},
  },
  hitchu: {
    id: 'hitchu',
    name: '必中打者',
    type: 'gold',
    role: 'batter',
    trigger: 'contact',
    desc: '巧打時の安打率大幅UP',
    warDesc: 'なし（試合特化）',
    bonus: { meet: 20 },
    warEffect: {},
  },
  shinsoku: {
    id: 'shinsoku',
    name: '神速',
    type: 'gold',
    role: 'batter',
    trigger: 'steal',
    desc: '盗塁大幅UP＋相手投手消費増',
    warDesc: '爆撃回避率大幅UP＆偵察・退却任務成功率+15%',
    bonus: { speed: 15 },
    warEffect: { bombAvoidAdd: 0.15, scoutRateAdd: 0.15 },
  },
  kyokugei: {
    id: 'kyokugei',
    name: '曲芸守備',
    type: 'gold',
    role: 'batter',
    trigger: 'defense',
    desc: '守備動作が大幅UP',
    warDesc: 'ゲリラ襲撃・地雷イベント回避率UP',
    bonus: { defense: 18 },
    warEffect: { guerrillaAvoidAdd: 0.15 },
  },
  fujimi: {
    id: 'fujimi',
    name: '不死身',
    type: 'gold',
    role: 'both',
    trigger: 'passive',
    desc: '負傷率が大幅低下',
    warDesc: '負傷ダメージ半減＆病気の悪化を抑制',
    bonus: {},
    warEffect: { injuryRateMul: 0.5, diseasePenaltyMul: 0.5 },
  },
  meisanbo: {
    id: 'meisanbo',
    name: '名参謀',
    type: 'gold',
    role: 'batter',
    trigger: 'catcher',
    desc: '捕手時、投手制球大幅UP・消費減',
    warDesc: '4週間任務中の毎週の体力消費-1軽減',
    bonus: { control: 12 },
    warEffect: { weeklyStaminaSave: 1 },
  },
  goudan: {
    id: 'goudan',
    name: '剛弾',
    type: 'gold',
    role: 'pitcher',
    trigger: 'always',
    desc: '打者の長打力低下・被長打減少',
    warDesc: 'なし（試合特化）',
    bonus: { enemyPower: -12 },
    warEffect: {},
  },
  futoufukutsu: {
    id: 'futoufukutsu',
    name: '不撓不屈',
    type: 'gold',
    role: 'pitcher',
    trigger: 'consecutive_hit',
    desc: '連打されても能力低下しにくい',
    warDesc: '交戦時・任務失敗時のツキ低下半減',
    bonus: { staminaHold: 10 },
    warEffect: { luckLossMul: 0.5 },
  },
  shihei: {
    id: 'shihei',
    name: '九死一生',
    type: 'gold',
    role: 'pitcher',
    trigger: 'fatigue',
    desc: '持久力切れでも能力維持',
    warDesc: '体力15未満での爆撃の即死を1回だけ体力1で耐える',
    bonus: { staminaStat: 15 },
    warEffect: { surviveInstantDeathOnce: true },
  },
  mujinzo: {
    id: 'mujinzo',
    name: '無尽蔵',
    type: 'gold',
    role: 'pitcher',
    trigger: 'recovery',
    desc: '疲労回復が超速い',
    warDesc: '司令本部帰還時の体力回復量+10（+30 → +40）',
    bonus: {},
    warEffect: { returnStaminaAdd: 10 },
  },

  // ===== 特技（blue：上位）=====
  kouki_up: {
    id: 'kouki_up',
    name: '好機強シ',
    type: 'blue',
    role: 'batter',
    trigger: 'risp',
    desc: '得点圏で巧打・長打力UP',
    warDesc: 'なし',
    bonus: { meet: 8, power: 8 },
    warEffect: {},
  },
  haisui: {
    id: 'haisui',
    name: '背水',
    type: 'blue',
    role: 'batter',
    trigger: 'late_trailing',
    desc: '7回以降ビハインドで打力UP',
    warDesc: '体力30以下時、危険任務成功率+8%',
    bonus: { meet: 10, power: 10 },
    warEffect: { lowStaminaDangerRateAdd: 0.08 },
  },
  hayaie: {
    id: 'hayaie',
    name: '早癒',
    type: 'blue',
    role: 'pitcher',
    trigger: 'always',
    desc: '回復力UP',
    warDesc: '司令本部帰還時の体力回復量+4（+30 → +34）',
    bonus: {},
    warEffect: { returnStaminaAdd: 4 },
  },
  nebarigoshi: {
    id: 'nebarigoshi',
    name: '粘リ腰',
    type: 'blue',
    role: 'pitcher',
    trigger: 'fatigue',
    desc: '持久力切れで耐える',
    warDesc: '任務失敗時の体力消費-2軽減',
    bonus: { staminaStat: 8 },
    warEffect: { failStaminaSave: 2 },
  },
  kiki: {
    id: 'kiki',
    name: '鬼気',
    type: 'blue',
    role: 'both',
    trigger: 'always',
    desc: '相手能力を低下（金の勲章で取得）',
    warDesc: 'ゲリラ襲撃・農民銃撃の発生率を半減',
    bonus: { enemyMeet: -6, enemyPower: -6 },
    warEffect: { guerrillaRateMul: 0.5 },
  },
  teppeki: {
    id: 'teppeki',
    name: '鉄壁守備',
    type: 'blue',
    role: 'batter',
    trigger: 'defense',
    desc: '守備の動き出し高速化',
    warDesc: 'なし',
    bonus: { defense: 10 },
    warEffect: {},
  },
  buun: {
    id: 'buun',
    name: '武運長久',
    type: 'blue',
    role: 'pitcher',
    trigger: 'team_buff',
    desc: '登板時、味方打力UP',
    warDesc: '任務成功時のツキ上昇量+1',
    bonus: { meet: 4, power: 4 },
    warEffect: { successLuckAdd: 1 },
  },
  shiki_up: {
    id: 'shiki_up',
    name: '士気高揚',
    type: 'blue',
    role: 'batter',
    trigger: 'team_buff',
    desc: '味方全体の打力UP',
    warDesc: '司令本部帰還時のツキ回復+2（+5 → +7）',
    bonus: { meet: 5 },
    warEffect: { returnLuckAdd: 2 },
  },

  // 泉水・堰口と一服する出来事（events.js）でだけ、主人公が覚える
  shien: {
    id: 'shien',
    name: '紫煙一服',
    type: 'blue',
    role: 'both',
    trigger: 'risp',
    desc: '得点圏で落ち着き、打席では巧打、登板中は制球がUP',
    warDesc: 'なし（試合特化）',
    bonus: { meet: 8, control: 8 },
    warEffect: {},
  },
  // ガスパルに漫才で挑む出来事（events.js）でだけ、主人公が覚える
  imon: {
    id: 'imon',
    name: '慰問ノ華',
    type: 'blue',
    role: 'both',
    trigger: 'team_stamina',
    desc: '芸で励まし、投手が疲れにくい',
    warDesc: 'なし（試合特化）',
    bonus: { staminaStat: 20 },
    warEffect: {},
  },
  // 軍医の孤島で、危険な手術に成功すると（clinic.js）、主人公だけが覚える。軍扇ノ才は成功のたびに確率で、絡繰ノ腕は2回目の成功で
  gunsen: {
    id: 'gunsen',
    name: '軍扇ノ才', // ぐんせんのさい。指揮官の扇（扇子）と「センス」をかけた名前
    type: 'blue',
    role: 'both',
    trigger: 'upgrade', // 試合では働かない
    desc: '能力を上げるのに必要な経験点が2割引き',
    warDesc: '能力を上げるのに必要な経験点が2割引き',
    bonus: {},
    warEffect: { upgradeCostMul: 0.8 },
  },
  karakuri_arm: {
    id: 'karakuri_arm',
    name: '絡繰ノ腕', // からくりのうで。2回に1回、ゼンマイを巻き直す
    type: 'blue',
    role: 'both',
    trigger: 'odd_inning',
    desc: '奇数回だけ、打席では打力UP、登板中は相手の打力DOWN',
    warDesc: 'なし（試合特化）',
    bonus: { meet: 6, power: 8, control: 6, enemyMeet: -8, enemyPower: -8 },
    warEffect: {},
  },
  // 北方で、雪村に待ち方を教わる出来事（snowman_scenes.js）でだけ、主人公が覚える
  secchu: {
    id: 'secchu',
    name: '雪中不動',
    type: 'blue',
    role: 'both',
    trigger: 'always',
    desc: '打席では四球を選びやすく、登板中は四球を与えにくい',
    warDesc: 'なし（試合特化）',
    bonus: { walkDrawn: 0.05, walkGiven: -0.03 }, // 四球の確率に足す。打席では、凡退の分が四球に変わる
    warEffect: {},
  },
  // 隊員が強くなる出来事の3回目でだけ、本人が覚える固有の異名。主人公・補充兵・対戦相手には付けない
  rappa: {
    id: 'rappa',
    name: '進軍喇叭',
    type: 'gold',
    role: 'batter',
    trigger: 'team_rally',
    desc: '終盤の劣勢で、全員の打力UP',
    warDesc: 'なし（試合特化）',
    bonus: { meet: 10, power: 10 },
    warEffect: {},
  },
  hayauchi: {
    id: 'hayauchi',
    name: '早撃チ',
    type: 'gold',
    role: 'both',
    trigger: 'quick_draw',
    desc: '1〜2回の打席と登板直後に強い',
    warDesc: 'なし（試合特化）',
    bonus: { meet: 10, power: 10, enemyMeet: -10, enemyPower: -10 },
    warEffect: {},
  },
  // テイムだけが、黒サソリとの一球勝負で覚える（scorpion_scenes.js）
  ichigeki: {
    id: 'ichigeki',
    name: '一撃必中',
    type: 'gold',
    role: 'pitcher',
    trigger: 'risp',
    desc: '得点圏のピンチで制球力大幅UP',
    warDesc: 'なし（試合特化）',
    bonus: { control: 12, enemyMeet: -10 },
    warEffect: {},
  },
  juuhou: {
    id: 'juuhou',
    name: '暁ノ重砲',
    type: 'gold',
    role: 'pitcher',
    trigger: 'awake',
    desc: '3回から、安打と長打を減らす',
    warDesc: 'なし（試合特化）',
    bonus: { enemyMeet: -8, enemyPower: -12 },
    warEffect: {},
  },
  reikan: {
    id: 'reikan',
    name: '冷汗三斗',
    type: 'gold',
    role: 'batter',
    trigger: 'clutch',
    desc: '好機は打力、危機は守備力UP',
    warDesc: 'なし（試合特化）',
    bonus: { meet: 12, power: 8, defense: 12 },
    warEffect: {},
  },
  toyou: {
    id: 'toyou',
    name: '渡洋弾',
    type: 'gold',
    role: 'batter',
    trigger: 'runners_on',
    desc: '走者がいると長打力大幅UP',
    warDesc: 'なし（試合特化）',
    bonus: { meet: 6, power: 18 },
    warEffect: {},
  },
  idaten: {
    id: 'idaten',
    name: '韋駄天',
    type: 'gold',
    role: 'batter',
    trigger: 'swift',
    desc: '安打が増え、守備範囲も広い',
    warDesc: 'なし（試合特化）',
    bonus: { meet: 6, defense: 12 },
    warEffect: {},
  },
  seikan: { // 娘への返事『かならず かえる』を、軍の文書風に書いたもの
    id: 'seikan',
    name: '必ズ還ル',
    type: 'gold',
    role: 'batter',
    trigger: 'runner_on_third',
    desc: '3塁に走者で打力大幅UP',
    warDesc: 'なし（試合特化）',
    bonus: { meet: 16, power: 10 },
    warEffect: {},
  },
  shingari: {
    id: 'shingari',
    name: '殿軍', // しんがり。退くとき最後尾に残って、味方を守る役
    type: 'gold',
    role: 'batter',
    trigger: 'catcher_late',
    desc: '捕手時、7回から安打と長打減',
    warDesc: 'なし（試合特化）',
    bonus: { enemyMeet: -10, enemyPower: -8 },
    warEffect: {},
  },
  kishi: {
    id: 'kishi',
    name: '起死回生',
    type: 'gold',
    role: 'batter',
    trigger: 'two_outs',
    desc: '2アウトから打力大幅UP',
    warDesc: 'なし（試合特化）',
    bonus: { meet: 12, power: 12 },
    warEffect: {},
  },

  // ===== 弱点・病癖（red：マイナス効果。一服バフ中は一時抑止）=====
  kouki_weak_e: {
    id: 'kouki_weak_e',
    name: '好機弱シ',
    type: 'red',
    role: 'batter',
    trigger: 'risp',
    desc: '得点圏で打撃DOWN',
    warDesc: '重要・危険任務の成功率-3%',
    bonus: { meet: -6, power: -6 },
    warEffect: { dangerRateAdd: -0.03 },
  },
  kaifuku_slow_e: {
    id: 'kaifuku_slow_e',
    name: '恢復遅シ',
    type: 'red',
    role: 'both',
    trigger: 'always',
    desc: '回復量DOWN',
    warDesc: '司令本部帰還時の体力回復量-2',
    bonus: {},
    warEffect: { returnStaminaAdd: -2 },
  },
  shittou: {
    id: 'shittou',
    name: '失投癖',
    type: 'red',
    role: 'pitcher',
    trigger: 'always',
    desc: '失投が真ん中に行きやすい',
    warDesc: '爆撃ミニゲームの被弾率+5%',
    bonus: { control: -8 },
    warEffect: { bombAvoidAdd: -0.05 },
  },
  keidan: {
    id: 'keidan',
    name: '軽弾',
    type: 'red',
    role: 'pitcher',
    trigger: 'always',
    desc: '球質が軽く長打を打たれやすい',
    warDesc: '任務失敗時の体力消費+1',
    bonus: { enemyPower: 6 },
    warEffect: { failStaminaSave: -1 },
  },
  okubyo: {
    id: 'okubyo',
    name: '臆病風',
    type: 'red',
    role: 'pitcher',
    trigger: 'risp',
    desc: 'ピンチ・失点時に弱体化',
    warDesc: '悪夢・病気・強制転属時のツキ低下+2',
    bonus: { control: -10 },
    warEffect: { badEventLuckPenalty: 2 },
  },
  ensen: {
    id: 'ensen',
    name: '厭戦気質',
    type: 'red',
    role: 'batter',
    trigger: 'team_buff',
    desc: '味方全体の能力DOWN',
    warDesc: '司令本部帰還時のツキ回復-2（+5 → +3）',
    bonus: { meet: -5 },
    warEffect: { returnLuckAdd: -2 },
  },
  neoki: {
    id: 'neoki',
    name: '起床難',
    type: 'red',
    role: 'pitcher',
    trigger: 'early_inning',
    desc: '序盤（1〜2回）弱体化',
    warDesc: '戦線到着1週目の任務成功率-10%',
    bonus: { control: -8, enemyMeet: 6 },
    warEffect: { firstWeekRateAdd: -0.1 },
  },
  kyouun: {
    id: 'kyouun',
    name: '凶運',
    type: 'red',
    role: 'pitcher',
    trigger: 'team_buff',
    desc: '味方援護が減りやすい',
    warDesc: '任務成功時のツキ上昇-1',
    bonus: { meet: -4 },
    warEffect: { successLuckAdd: -1 },
  },
  choushi_kyokutan: {
    id: 'choushi_kyokutan',
    name: '調子極端',
    type: 'red',
    role: 'both',
    trigger: 'always',
    desc: '絶好調/絶不調になりやすい',
    warDesc: '任務のツキ変動幅が1.5倍',
    bonus: {},
    warEffect: { luckSwingMul: 1.5 },
  },
};

/**
 * 選手に特殊能力を追加（重複防止）
 */
export function addAbility(member, abilityId) {
  const def = ABILITY_DEFS[abilityId];
  if (!def || !member) return false;
  if (!Array.isArray(member.abilities)) member.abilities = [];
  if (member.abilities.some((a) => (typeof a === 'string' ? a : a.id) === abilityId)) {
    return false;
  }
  member.abilities.push(def);
  return true;
}

/**
 * 選手から特殊能力を削除
 */
export function removeAbility(member, abilityId) {
  if (!member || !Array.isArray(member.abilities)) return false;
  const before = member.abilities.length;
  member.abilities = member.abilities.filter((a) => (typeof a === 'string' ? a : a.id) !== abilityId);
  return member.abilities.length !== before;
}

/**
 * 試合用：指定トリガー（1つ、または配列）での能力補正を合算
 * suppressRed === true（一服バフ中など）のときは赤特を無効化
 */
export function calcAbilityBonus(member, trigger, { suppressRed = false } = {}) {
  const total = {};
  if (!member || !Array.isArray(member.abilities)) return total;
  const triggers = ['always', 'passive', ...[trigger].flat()];

  for (const raw of member.abilities) {
    const def = typeof raw === 'string' ? ABILITY_DEFS[raw] : raw;
    if (!def) continue;
    if (suppressRed && def.type === 'red') continue;
    if (!triggers.includes(def.trigger)) continue;

    for (const [key, val] of Object.entries(def.bonus || {})) {
      total[key] = (total[key] || 0) + val;
    }
  }
  return total;
}

/**
 * 戦争編用：主人公（または指定隊員）の warEffect を合算して返す
 */
export function calcWarEffect(member, { suppressRed = false } = {}) {
  const fx = {
    returnStaminaAdd: 0,
    returnLuckAdd: 0,
    weeklyStaminaSave: 0,
    failStaminaSave: 0,
    dangerRateAdd: 0,
    lowStaminaDangerRateAdd: 0,
    scoutRateAdd: 0,
    firstWeekRateAdd: 0,
    bombAvoidAdd: 0,
    guerrillaAvoidAdd: 0,
    guerrillaRateMul: 1,
    injuryRateMul: 1,
    diseasePenaltyMul: 1,
    luckLossMul: 1,
    luckSwingMul: 1,
    upgradeCostMul: 1,
    successLuckAdd: 0,
    badEventLuckPenalty: 0,
    surviveInstantDeathOnce: false,
  };

  if (!member || !Array.isArray(member.abilities)) return fx;

  for (const raw of member.abilities) {
    const def = typeof raw === 'string' ? ABILITY_DEFS[raw] : raw;
    if (!def || !def.warEffect) continue;
    if (suppressRed && def.type === 'red') continue;

    const w = def.warEffect;
    for (const [k, v] of Object.entries(w)) {
      if (typeof v === 'boolean') {
        fx[k] = fx[k] || v;
      } else if (k.endsWith('Mul')) {
        fx[k] *= v;
      } else {
        fx[k] += v;
      }
    }
  }
  return fx;
}
