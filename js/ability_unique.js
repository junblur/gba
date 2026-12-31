// 固有の特殊能力。決まった出来事だけで覚える。任務や試合のごほうびでは出ない
// 名前と説明の決まりは、ability_ranks.js と同じ

// 主人公だけが覚える
const HERO = {
  // 200週を生き抜いた証。最終戦のあとに必ずもらい、次のプレイの主人公にも引き継ぐ（作者の指定）
  kunshou: { name: '生還勲章', role: 'both', trigger: 'always', desc: '任務に成功しやすく、試合では巧打と制球が少しUP', bonus: { meet: 4, control: 4 }, warEffect: { successRateAdd: 0.05 } },
  // 泉水・堰口と一服する出来事
  shien: { name: '紫煙一服', role: 'both', trigger: 'risp', desc: '得点圏で、打席では巧打、登板中は制球がUP', bonus: { meet: 8, control: 8 } },
  // ガスパルに漫才で挑む出来事
  imon: { name: '慰問ノ華', role: 'both', trigger: 'team_stamina', desc: '味方の投手がとても疲れにくい', bonus: { staminaStat: 20 } },
  // 軍医の孤島で、危険な手術に成功すると覚える（clinic.js）。軍扇ノ才は成功のたびに確率で、絡繰ノ腕は2回目の成功で
  gunsen: { name: '軍扇ノ才', role: 'both', trigger: 'upgrade', desc: '能力を上げるのに必要な経験点が2割引き', warEffect: { upgradeCostMul: 0.8 } }, // ぐんせんのさい。指揮官の扇（扇子）と「センス」をかけた名前
  karakuri_arm: { name: '絡繰ノ腕', role: 'both', trigger: 'odd_inning', desc: '奇数回だけ、打力UP、登板中は相手の打力DOWN', bonus: { meet: 6, power: 8, control: 6, enemyMeet: -8, enemyPower: -8 } }, // からくりのうで。2回に1回、ゼンマイを巻き直す
  // 北方で、雪村に待ち方を教わる出来事（snowman_scenes.js）。数字は四球の確率に足す。打席では、凡退の分が四球に変わる
  secchu: { name: '雪中不動', role: 'both', trigger: 'always', desc: '打席では四球を選びやすく、登板中は四球を与えにくい', bonus: { walkDrawn: 0.05, walkGiven: -0.03 } },
  // 北方で大ケガをし、凍司の血を分けてもらう出来事で、ごくまれに覚える（touji_scenes.js）
  rouketsu: { name: '狼ノ血脈', role: 'both', trigger: 'passive', desc: '任務でのケガと、病気にかかる確率が半分', warEffect: { injuryRateMul: 0.5, illnessRateMul: 0.5 } }, // おおかみのけつみゃく
  // ここから3つは、鬼哭島の賭場でだけ出る（den.js）
  chouhan: { name: '丁半勝負', role: 'both', trigger: 'even_inning', desc: '偶数回だけ、打力UP、登板中は相手の打力DOWN', bonus: { meet: 6, power: 8, enemyMeet: -8, enemyPower: -8 } }, // サイコロの偶数を「丁」と呼ぶ
  itten: { name: '一天地六', role: 'both', trigger: 'first_and_sixth', desc: '1回と6回だけ、打席でも登板中でも大幅に強い', bonus: { meet: 18, power: 18, enemyMeet: -18, enemyPower: -18 } }, // サイコロの面の言い方。天が1、地が6
  kitsunebi: { name: '狐火', role: 'both', trigger: 'passive', desc: '任務に少し成功しやすく、爆撃も少しよけやすい', warEffect: { successRateAdd: 0.02, bombAvoidAdd: 0.03 } },
  // 鬼哭島の棚に、良い道具が8つそろうと覚える（island_scenes.js）。調子は gear.js の liftedConditions で上げる
  kyuuhou: { name: '九棚遺志', role: 'both', trigger: 'passive', desc: '任務でツキ、試合前に隊員の調子が上がりやすい', warEffect: { luckUpAdd: 0.05, moodLiftChance: 0.15 } }, // きゅうほうのいし。島に残った守備隊の志
  // 番外試合で海王団に勝つと、試合後の話で、まれに覚える（pirate_scenes.js）
  omokaji: { name: '面舵一杯', role: 'both', trigger: 'always', desc: '巧打と制球が少しUP、爆撃を少しよけやすい', bonus: { meet: 3, control: 3 }, warEffect: { bombAvoidAdd: 0.05 } }, // おもかじいっぱい。船を右へ大きく曲げる号令
  // 怪異ルートの2つの結末（kaii_end.js）。どちらも、次のプレイの主人公に引き継ぐ（作者の指定）
  futae: { name: '二重人格', role: 'both', trigger: 'not_behind', desc: 'リードか同点なら巧打と制球、負けていると長打力UP', bonus: { meet: 8, control: 8 }, flip: { trigger: 'behind', bonus: { power: 14, enemyMeet: -8, enemyPower: -8 } } }, // 生還。登板中は、負けていると相手の打力が下がる
  ikai: { name: '異界還リ', role: 'both', trigger: 'passive', desc: '味方の助けも、敵の技も、届かない' }, // いかいがえり。ほかの人の能力で、打撃・投球・足が変わらない（match_abilities.js の isCutOff）
};

// 隊員が強くなる出来事の3回目でだけ、本人が覚える。主人公・補充兵・対戦相手には付けない
const MATES = {
  rappa: { name: '進軍喇叭', role: 'batter', trigger: 'team_rally', desc: '7回から、負けていると全員の打力UP', bonus: { meet: 10, power: 10 } },
  juuhou: { name: '暁ノ重砲', role: 'pitcher', trigger: 'awake', desc: '登板中、3回から安打と長打を減らす', bonus: { enemyMeet: -8, enemyPower: -12 } },
  reikan: { name: '冷汗三斗', role: 'batter', trigger: 'clutch', desc: '得点圏の打席で打力UP、ピンチで守備力UP', bonus: { meet: 12, power: 8, defense: 12 } },
  toyou: { name: '渡洋弾', role: 'batter', trigger: 'runners_on', desc: '走者がいる打席で長打力大幅UP', bonus: { meet: 6, power: 18 } },
  idaten: { name: '韋駄天', role: 'batter', trigger: 'swift', desc: 'いつでも巧打と守備力がUP', bonus: { meet: 6, defense: 12 } },
  seikan: { name: '必ズ還ル', role: 'batter', trigger: 'runner_on_third', desc: '3塁に走者がいる打席で打力大幅UP', bonus: { meet: 16, power: 10 } }, // 娘への返事『かならず かえる』を、軍の文書風に書いたもの
  shingari: { name: '殿軍', role: 'batter', trigger: 'catcher_late', desc: '捕手のとき、7回から安打と長打を減らす', bonus: { enemyMeet: -10, enemyPower: -8 } }, // しんがり。退くとき最後尾に残って、味方を守る役
  kishi: { name: '起死回生', role: 'batter', trigger: 'two_outs', desc: '2アウトの打席で打力大幅UP', bonus: { meet: 12, power: 12 } },
  hayauchi: { name: '早撃チ', role: 'both', trigger: 'quick_draw', desc: '1〜2回の打席と、登板直後の3人に強い', bonus: { meet: 10, power: 10, enemyMeet: -10, enemyPower: -10 } }, // テイムが、入隊したときから持つ
  ichigeki: { name: '一撃必中', role: 'pitcher', trigger: 'risp', desc: '得点圏のピンチで、制球大幅UP、安打を減らす', bonus: { control: 12, enemyMeet: -10 } }, // テイム。黒サソリとの一球勝負（scorpion_scenes.js）
  okami: { name: '凍土ノ狼', role: 'pitcher', trigger: 'runners_pitch', desc: '登板中、走者がいると安打を減らす', bonus: { enemyMeet: -10 } }, // とうどのおおかみ。下の人造狼兵と2つとも、凍司が入隊したときから持つ
  jinzou: { name: '人造狼兵', role: 'both', trigger: 'always', desc: 'ケガと病気をせず打力UP、登板中は相手の打力DOWN', bonus: { meet: 6, power: 8, enemyMeet: -6, enemyPower: -8 } }, // じんぞうろうへい。ケガと病気をしない決まりは illness.js
};

// 対戦相手だけが持つ。主人公も隊員も覚えない。warEffect は主人公にしか働かないので、ここには書かない
const FOES = {
  kokuu: { name: '虚空ノ牙', role: 'pitcher', trigger: 'risp', desc: '得点圏のピンチで制球UP、安打を減らす', bonus: { control: 10, enemyMeet: -10 } }, // こくうのきば。海王団のシャーク
  dokubari: { name: '毒針一閃', role: 'batter', trigger: 'two_outs', desc: '2アウトの打席で長打力大幅UP', bonus: { meet: 6, power: 20 } }, // 海王団の客分、黒サソリ
};

const unique = (type, defs) => Object.fromEntries(Object.entries(defs).map(([id, def]) => [id, { ...def, rank: 'unique', type }]));
export const UNIQUE_ABILITIES = { ...unique('blue', HERO), ...unique('gold', MATES), ...unique('gold', FOES) };
