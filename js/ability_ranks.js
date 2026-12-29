// 任務と試合でもらえる特殊能力。レア度は、低いほうから 丙・乙・甲・特。
// 名前は旧日本軍風で、4文字まで。ひらがなは使わず、カタカナで書く（作者の指定）。desc は画面に出す1行の説明で、本当に働く効果だけを書く
// warEffect は主人公が、teamEffect は隊の誰かが持っていれば、任務の側で働く（war_abilities.js）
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
  nebarigoshi: { name: '粘リ腰', role: 'pitcher', trigger: 'fatigue', desc: '疲れても粘り、任務に失敗しても体力が減りにくい', bonus: { staminaStat: 8 }, warEffect: { failStaminaSave: 5 } },
  hayaie: { name: '早癒', role: 'pitcher', trigger: 'stamina', desc: '登板中、少し疲れにくく、帰還時の体力回復も少しUP', bonus: { staminaStat: 10 }, warEffect: { returnStaminaAdd: 4 } },
  kishou: { name: '起床喇叭', role: 'pitcher', trigger: 'early_inning', desc: '登板中、1〜2回の制球UP', bonus: { control: 8 } },
  zangou: { name: '塹壕戦', role: 'pitcher', trigger: 'risp', desc: '得点圏のピンチで長打を減らす', bonus: { enemyPower: -10 } },
  left_hunter: { name: '左腕狩リ', role: 'batter', trigger: 'vs_lefty', desc: '左投手の打席で打力大幅UP', bonus: { meet: 14, power: 14 } },
  frontal: { name: '正面突破', role: 'batter', trigger: 'vs_upper', desc: '上手・斜め投げの投手に打力UP', bonus: { meet: 6, power: 6 } },
  flank: { name: '側面攻撃', role: 'batter', trigger: 'vs_lower', desc: '横手・下手投げの投手に打力UP', bonus: { meet: 10, power: 10 } },
  crawl: { name: '匍匐前進', role: 'batter', trigger: 'card_grounder', desc: '転がせで巧打UP', bonus: { meet: 12 } },
  sapper: { name: '工兵魂', role: 'batter', trigger: 'card_bunt', desc: '送り・決死・奇襲の軽打が決まりやすい', bonus: { meet: 25 } },
  desperate: { name: '捨テ身', role: 'batter', trigger: 'swift', desc: 'いつでも打力UP、守備力はDOWN', bonus: { meet: 7, power: 7, defense: -12 } },
  left_seal: { name: '左封ジ', role: 'pitcher', trigger: 'vs_left_batter', desc: '登板中、左打者の安打を減らす', bonus: { enemyMeet: -9 } },
  indirect_fire: { name: '間接射撃', role: 'pitcher', trigger: 'card_outside', desc: '外角攻めで安打を減らす', bonus: { enemyMeet: -9 } },
  lie_in_wait: { name: '待チ伏セ', role: 'pitcher', trigger: 'card_to_contact', desc: '打たせてとれで安打を減らす', bonus: { enemyMeet: -9 } },
  cook_duty: { name: '炊事当番', role: 'both', trigger: 'passive', desc: '隊にいると、任務の成功で食糧が多く入る', teamEffect: { successFood: 2 } },
  jinx: { name: '験担ギ', role: 'both', trigger: 'passive', desc: '隊にいると、ツキが減るのをまれに防ぐ', teamEffect: { luckGuard: 0.3 } },
  war_song: { name: '軍歌演習', role: 'both', trigger: 'passive', desc: '隊にいると、休養で士気も多く上がる', teamEffect: { restMorale: 5 } },
};

const OTSU = {
  haisui: { name: '背水', role: 'batter', trigger: 'late_trailing', desc: '7回から負けていると打力UP、低体力で危険任務に強い', bonus: { meet: 10, power: 10 }, warEffect: { lowStaminaDangerRateAdd: 0.08 } },
  shiki_up: { name: '士気高揚', role: 'batter', trigger: 'team_buff', desc: '味方全員の巧打UP、任務に成功すると士気も多く上がる', bonus: { meet: 5 }, warEffect: { successMoraleAdd: 2 } },
  clutch: { name: '逆境不屈', role: 'batter', trigger: 'trailing', desc: '負けている間、打力UP', bonus: { meet: 7, power: 7 } },
  steal_pro: { name: '電光石火', role: 'batter', trigger: 'steal', desc: '奪塁が決まりやすい', bonus: { speed: 12 } },
  yashuu: { name: '夜襲', role: 'batter', trigger: 'late', desc: '7回から打力UP', bonus: { meet: 8, power: 8 } },
  engo: { name: '援護射撃', role: 'batter', trigger: 'runners_on', desc: '走者がいる打席で巧打UP', bonus: { meet: 9 } },
  fukuhei: { name: '伏兵', role: 'batter', trigger: 'two_outs', desc: '2アウトの打席で巧打UP', bonus: { meet: 10 } },
  heitan: { name: '兵站', role: 'both', trigger: 'team_stamina', desc: '味方の投手が疲れにくい', bonus: { staminaStat: 12 } },
  buun: { name: '武運長久', role: 'pitcher', trigger: 'team_buff', desc: '登板中、味方全員の打力UP。任務でツキが上がりやすい', bonus: { meet: 4, power: 4 }, warEffect: { luckUpAdd: 0.05 } },
  intimidate: { name: '威圧感', role: 'pitcher', trigger: 'always', desc: '登板中、いつでも安打を減らす', bonus: { enemyMeet: -5 } },
  iron_arm: { name: '鉄腕', role: 'pitcher', trigger: 'stamina', desc: '登板中、疲れにくい', bonus: { staminaStat: 20 } },
  sogekishu: { name: '狙撃手', role: 'pitcher', trigger: 'two_outs_pitch', desc: '登板中、2アウトから制球UP', bonus: { control: 12 } },
  danmaku: { name: '弾幕', role: 'pitcher', trigger: 'no_runner_pitch', desc: '登板中、走者なしで安打を減らす', bonus: { enemyMeet: -8 } },
  detour: { name: '迂回攻撃', role: 'batter', trigger: 'card_opposite', desc: '流し打ちで長打力大幅UP', bonus: { power: 16 } },
  breakthrough: { name: '中央突破', role: 'batter', trigger: 'card_center', desc: '中堅返しで打力UP', bonus: { meet: 10, power: 10 } },
  joint_charge: { name: '呼応突撃', role: 'batter', trigger: 'card_hit_and_run', desc: '走打で空振りしにくく、巧打も大幅UP', bonus: { meet: 25 } },
  bamboo_spear: { name: '竹槍術', role: 'batter', trigger: 'high_ball', desc: '高めの球に打力大幅UP', bonus: { meet: 18, power: 18 } },
  double_edge: { name: '諸刃ノ剣', role: 'batter', trigger: 'always', desc: 'いつでも長打力特大UP、三振も増える', bonus: { power: 24, swingMiss: 0.07 } },
  wave_attack: { name: '波状攻撃', role: 'batter', trigger: 'after_reach', desc: '前の打者が安打か四球なら打力UP', bonus: { meet: 10, power: 10 } },
  lone_wolf: { name: '一匹狼', role: 'batter', trigger: 'lone_wolf', desc: '自分の打力大幅UP、ほかの味方は巧打が少しDOWN', bonus: { meet: 13, power: 13 }, othersBonus: { meet: -3 } },
  form_seal: { name: '奇策封ジ', role: 'pitcher', trigger: 'vs_odd_form', desc: '登板中、変わった打法の打者を抑える', bonus: { enemyMeet: -9, enemyPower: -9 } },
  minefield: { name: '地雷原', role: 'pitcher', trigger: 'card_low_ball', desc: '低め中心で長打を大きく減らす', bonus: { enemyPower: -20 } },
  short_battle: { name: '短期決戦', role: 'pitcher', trigger: 'short_battle', desc: '1〜4回は制球大幅UP、5回からは制球DOWN', bonus: { control: 16 } },
  melee: { name: '白兵戦', role: 'pitcher', trigger: 'card_inside', desc: '内角攻めで制球UP', bonus: { control: 12 } },
  diversion: { name: '陽動作戦', role: 'pitcher', trigger: 'card_changeup', desc: '緩急重視で制球UP', bonus: { control: 12 } },
  victory_prayer: { name: '必勝祈願', role: 'both', trigger: 'passive', desc: '隊にいると、任務の成功でツキが上がりやすい', teamEffect: { luckUpAdd: 0.1 } },
  cheer_lead: { name: '音頭取リ', role: 'both', trigger: 'passive', desc: '隊にいると、毎週の士気が下がりにくい', teamEffect: { weeklyMorale: 2 } },
  resourceful: { name: '機略縦横', role: 'both', trigger: 'extra_cards', desc: '全作戦で選ぶ灰色の札が、少し強くなる', bonus: { extraLevel: 1 } },
};

const KOU = {
  kessenya: { name: '決戦屋', role: 'batter', trigger: 'risp', desc: '得点圏の打席で打力大幅UP、危険な任務にも強い', bonus: { meet: 15, power: 15 }, warEffect: { dangerRateAdd: 0.1 } },
  taihou: { name: '大砲', role: 'batter', trigger: 'power_swing', desc: '強振・引っ張りで長打力大幅UP', bonus: { power: 20 } },
  hitchu: { name: '必中打者', role: 'batter', trigger: 'contact', desc: '巧打・流し打ちで巧打大幅UP', bonus: { meet: 20 } },
  shinsoku: { name: '神速', role: 'batter', trigger: 'steal', desc: '奪塁がよく決まり、爆撃をよけやすい', bonus: { speed: 25 }, warEffect: { bombAvoidAdd: 0.15 } },
  kyokugei: { name: '曲芸守備', role: 'batter', trigger: 'defense', desc: '守備力大幅UP', bonus: { defense: 18 } },
  meisanbo: { name: '名参謀', role: 'batter', needs: '捕', trigger: 'catcher', desc: '捕手のとき、投手の制球大幅UP', bonus: { control: 12 } },
  walkoff: { name: '乾坤一擲', role: 'batter', trigger: 'last_chance', desc: '9回から、勝っていなければ打力大幅UP', bonus: { meet: 16, power: 16 } },
  ikkitousen: { name: '一騎当千', role: 'batter', trigger: 'always', desc: 'いつでも打力UP', bonus: { meet: 8, power: 8 } },
  dengeki: { name: '電撃戦', role: 'batter', trigger: 'quick_draw', desc: '1〜2回の打席で打力大幅UP', bonus: { meet: 15, power: 15 } },
  fujimi: { name: '不死身', role: 'both', trigger: 'passive', desc: '任務で負傷しにくく、病気の害が半分', warEffect: { injuryRateMul: 0.5, diseasePenaltyMul: 0.5 } },
  goudan: { name: '剛弾', role: 'pitcher', trigger: 'always', desc: '登板中、いつでも長打を減らす', bonus: { enemyPower: -12 } },
  futoufukutsu: { name: '不撓不屈', role: 'pitcher', trigger: 'runners_pitch', desc: '走者がいると制球UP。爆撃でツキが減らない', bonus: { control: 10 }, warEffect: { keepLuckInBomb: true } },
  shihei: { name: '九死一生', role: 'pitcher', trigger: 'fatigue', desc: '疲れ切っても粘り、爆撃の即死を1回耐える', bonus: { staminaStat: 15 }, warEffect: { surviveInstantDeathOnce: true } },
  mujinzo: { name: '無尽蔵', role: 'pitcher', trigger: 'stamina', desc: '登板中とても疲れにくく、帰還時の体力回復もUP', bonus: { staminaStat: 35 }, warEffect: { returnStaminaAdd: 10 } },
  kiki: { name: '鬼気', role: 'pitcher', trigger: 'always', desc: '登板中、いつでも相手の打力DOWN', bonus: { enemyMeet: -6, enemyPower: -6 } },
  nankou: { name: '難攻不落', role: 'pitcher', trigger: 'late_pitch', desc: '登板中、7回から安打を減らす', bonus: { enemyMeet: -14 } },
  hyakusen: { name: '百戦錬磨', role: 'pitcher', trigger: 'always', desc: '登板中、いつでも制球UP', bonus: { control: 9 } },
  envelopment: { name: '片翼包囲', role: 'batter', trigger: 'card_pull', desc: '引っ張りで打力大幅UP', bonus: { meet: 16, power: 8 } },
  all_out_attack: { name: '総攻撃', role: 'batter', trigger: 'bases_loaded', desc: '満塁の打席で打力特大UP', bonus: { meet: 25, power: 25 } },
  massed_fire: { name: '集中砲火', role: 'pitcher', trigger: 'card_strikeout', desc: '三振を狙えで制球大幅UP', bonus: { control: 20 } },
  fearless: { name: '大胆不敵', role: 'pitcher', trigger: 'per_runner', desc: '登板中、走者が多いほど三振が増える', bonus: { strikeout: 0.03 } },
  providence: { name: '天佑神助', role: 'both', trigger: 'foe_condition', desc: '相手の調子が良いほど、力が大きく上がる', bonus: { meet: 20, power: 20, control: 20 } },
  triumph: { name: '凱旋', role: 'both', trigger: 'passive', desc: '隊にいると、試合の勝利で士気とツキが上がる', teamEffect: { winMorale: 10, winLuck: 1 } },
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
