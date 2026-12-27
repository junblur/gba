// 任務と試合でもらえる特殊能力。レア度は、低いほうから 丙・乙・甲・特。
// 名前は旧日本軍風で、4文字まで。ひらがなは使わず、カタカナで書く（作者の指定）。desc は画面に出す1行の説明で、本当に働く効果だけを書く
// role は覚えられる人（batter＝野手、pitcher＝投手、both＝両方）、needs は、その守備ができる人だけが覚えるもの
export const RANKS = {
  hei: { label: '丙', type: 'blue' },
  otsu: { label: '乙', type: 'blue' },
  kou: { label: '甲', type: 'gold' },
  toku: { label: '特', type: 'gold' },
};

const HEI = {
  kouki_up: { name: '好機強シ', role: 'batter', trigger: 'risp', desc: '得点圏の打席で打力UP', bonus: { meet: 8, power: 8 } },
  teppeki: { name: '鉄壁守備', role: 'batter', trigger: 'defense', desc: '守備力UP', bonus: { defense: 10 } },
  power_hit: { name: '豪打', role: 'batter', trigger: 'always', desc: 'いつでも長打力が少しUP', bonus: { power: 5 } },
  sekkou: { name: '斥候', role: 'batter', trigger: 'no_runner', desc: '走者がいない打席で巧打UP', bonus: { meet: 6 } },
  juukenjutsu: { name: '銃剣術', role: 'batter', trigger: 'contact', desc: '巧打・流し打ちで巧打UP', bonus: { meet: 8 } },
  houjutsu: { name: '砲術心得', role: 'batter', trigger: 'power_swing', desc: '強振・引っ張りで長打力UP', bonus: { power: 10 } },
  donou: { name: '土嚢積ミ', role: 'batter', trigger: 'defense', desc: '守備力が少しUP', bonus: { defense: 5 } },
  nebarigoshi: { name: '粘リ腰', role: 'pitcher', trigger: 'fatigue', desc: '疲れ切っても力が落ちにくい', bonus: { staminaStat: 8 }, warEffect: { failStaminaSave: 2 } },
  hayaie: { name: '早癒', role: 'pitcher', trigger: 'stamina', desc: '登板中、少し疲れにくい', bonus: { staminaStat: 10 }, warEffect: { returnStaminaAdd: 4 } },
  kishou: { name: '起床喇叭', role: 'pitcher', trigger: 'early_inning', desc: '登板中、1〜2回の制球UP', bonus: { control: 8 } },
  zangou: { name: '塹壕戦', role: 'pitcher', trigger: 'risp', desc: '得点圏のピンチで長打を減らす', bonus: { enemyPower: -10 } },
};

const OTSU = {
  haisui: { name: '背水', role: 'batter', trigger: 'late_trailing', desc: '7回から、負けていると打力UP', bonus: { meet: 10, power: 10 }, warEffect: { lowStaminaDangerRateAdd: 0.08 } },
  shiki_up: { name: '士気高揚', role: 'batter', trigger: 'team_buff', desc: '味方全員の巧打UP', bonus: { meet: 5 }, warEffect: { returnLuckAdd: 2 } },
  clutch: { name: '逆境不屈', role: 'batter', trigger: 'trailing', desc: '負けている間、打力UP', bonus: { meet: 7, power: 7 } },
  steal_pro: { name: '電光石火', role: 'batter', trigger: 'steal', desc: '奪塁が決まりやすい', bonus: { speed: 12 } },
  yashuu: { name: '夜襲', role: 'batter', trigger: 'late', desc: '7回から打力UP', bonus: { meet: 8, power: 8 } },
  engo: { name: '援護射撃', role: 'batter', trigger: 'runners_on', desc: '走者がいる打席で巧打UP', bonus: { meet: 9 } },
  fukuhei: { name: '伏兵', role: 'batter', trigger: 'two_outs', desc: '2アウトの打席で巧打UP', bonus: { meet: 10 } },
  heitan: { name: '兵站', role: 'both', trigger: 'team_stamina', desc: '味方の投手が疲れにくい', bonus: { staminaStat: 12 } },
  buun: { name: '武運長久', role: 'pitcher', trigger: 'team_buff', desc: '登板中、味方全員の打力UP', bonus: { meet: 4, power: 4 }, warEffect: { successLuckAdd: 1 } },
  intimidate: { name: '威圧感', role: 'pitcher', trigger: 'always', desc: '登板中、いつでも安打を減らす', bonus: { enemyMeet: -5 } },
  iron_arm: { name: '鉄腕', role: 'pitcher', trigger: 'stamina', desc: '登板中、疲れにくい', bonus: { staminaStat: 20 } },
  sogekishu: { name: '狙撃手', role: 'pitcher', trigger: 'two_outs_pitch', desc: '登板中、2アウトから制球UP', bonus: { control: 12 } },
  danmaku: { name: '弾幕', role: 'pitcher', trigger: 'no_runner_pitch', desc: '登板中、走者なしで安打を減らす', bonus: { enemyMeet: -8 } },
};

const KOU = {
  kessenya: { name: '決戦屋', role: 'batter', trigger: 'risp', desc: '得点圏の打席で打力大幅UP', bonus: { meet: 15, power: 15 }, warEffect: { dangerRateAdd: 0.1 } },
  taihou: { name: '大砲', role: 'batter', trigger: 'power_swing', desc: '強振・引っ張りで長打力大幅UP', bonus: { power: 20 } },
  hitchu: { name: '必中打者', role: 'batter', trigger: 'contact', desc: '巧打・流し打ちで巧打大幅UP', bonus: { meet: 20 } },
  shinsoku: { name: '神速', role: 'batter', trigger: 'steal', desc: '奪塁がよく決まり、爆撃をよけやすい', bonus: { speed: 25 }, warEffect: { bombAvoidAdd: 0.15, scoutRateAdd: 0.15 } },
  kyokugei: { name: '曲芸守備', role: 'batter', trigger: 'defense', desc: '守備力大幅UP', bonus: { defense: 18 }, warEffect: { guerrillaAvoidAdd: 0.15 } },
  meisanbo: { name: '名参謀', role: 'batter', needs: '捕', trigger: 'catcher', desc: '捕手のとき、投手の制球大幅UP', bonus: { control: 12 }, warEffect: { weeklyStaminaSave: 1 } },
  walkoff: { name: '乾坤一擲', role: 'batter', trigger: 'last_chance', desc: '9回から、勝っていなければ打力大幅UP', bonus: { meet: 16, power: 16 } },
  ikkitousen: { name: '一騎当千', role: 'batter', trigger: 'always', desc: 'いつでも打力UP', bonus: { meet: 8, power: 8 } },
  dengeki: { name: '電撃戦', role: 'batter', trigger: 'quick_draw', desc: '1〜2回の打席で打力大幅UP', bonus: { meet: 15, power: 15 } },
  fujimi: { name: '不死身', role: 'both', trigger: 'passive', desc: '任務で負傷しにくく、病気の害が半分', warEffect: { injuryRateMul: 0.5, diseasePenaltyMul: 0.5 } },
  goudan: { name: '剛弾', role: 'pitcher', trigger: 'always', desc: '登板中、いつでも長打を減らす', bonus: { enemyPower: -12 } },
  futoufukutsu: { name: '不撓不屈', role: 'pitcher', trigger: 'runners_pitch', desc: '登板中、走者がいると制球UP', bonus: { control: 10 }, warEffect: { luckLossMul: 0.5 } },
  shihei: { name: '九死一生', role: 'pitcher', trigger: 'fatigue', desc: '疲れ切っても粘り、爆撃の即死を1回耐える', bonus: { staminaStat: 15 }, warEffect: { surviveInstantDeathOnce: true } },
  mujinzo: { name: '無尽蔵', role: 'pitcher', trigger: 'stamina', desc: '登板中、とても疲れにくい', bonus: { staminaStat: 35 }, warEffect: { returnStaminaAdd: 10 } },
  kiki: { name: '鬼気', role: 'pitcher', trigger: 'always', desc: '登板中、いつでも相手の打力DOWN', bonus: { enemyMeet: -6, enemyPower: -6 }, warEffect: { guerrillaRateMul: 0.5 } },
  nankou: { name: '難攻不落', role: 'pitcher', trigger: 'late_pitch', desc: '登板中、7回から安打を減らす', bonus: { enemyMeet: -14 } },
  hyakusen: { name: '百戦錬磨', role: 'pitcher', trigger: 'always', desc: '登板中、いつでも制球UP', bonus: { control: 9 } },
};

// 最終戦のあとにだけもらえる、超特殊能力
const TOKU = {
  gaishuu: { name: '鎧袖一触', role: 'batter', trigger: 'always', desc: 'いつでも打力大幅UP', bonus: { meet: 15, power: 15 } },
  gouchin: { name: '一発轟沈', role: 'batter', trigger: 'runners_on', desc: '走者がいる打席で長打力特大UP', bonus: { power: 32 } },
  shippuu: { name: '疾風迅雷', role: 'batter', trigger: 'swift', desc: 'いつでも巧打UP、守備力大幅UP', bonus: { meet: 10, defense: 20 } },
  hyappatsu: { name: '百発百中', role: 'pitcher', trigger: 'always', desc: '登板中、いつでも制球特大UP', bonus: { control: 20 } },
  kinjou: { name: '金城鉄壁', role: 'pitcher', trigger: 'always', desc: '登板中、安打と長打を大幅に減らす', bonus: { enemyMeet: -14, enemyPower: -14 } },
  zengun: { name: '全軍突撃', role: 'both', trigger: 'team_buff', desc: '味方全員の打力大幅UP', bonus: { meet: 10, power: 10 } },
};

const ranked = (rank, defs) => Object.fromEntries(Object.entries(defs).map(([id, def]) => [id, { ...def, rank, type: RANKS[rank].type }]));
export const RANKED_ABILITIES = { ...ranked('hei', HEI), ...ranked('otsu', OTSU), ...ranked('kou', KOU), ...ranked('toku', TOKU) };
