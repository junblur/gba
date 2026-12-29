// 弱点・病癖。マイナスの効果。一服している間は、一時的に抑えられる。isEarned は、任務で付くことがあるもの
const WEAK = {
  kouki_weak_e: { name: '好機弱シ', role: 'batter', trigger: 'risp', desc: '得点圏の打席で打力DOWN、危険な任務にも弱い', bonus: { meet: -6, power: -6 }, warEffect: { dangerRateAdd: -0.05 }, isEarned: true },
  kaifuku_slow_e: { name: '恢復遅シ', role: 'pitcher', trigger: 'stamina', desc: '登板中、少し疲れやすく、帰還時の体力回復もDOWN', bonus: { staminaStat: -6 }, warEffect: { returnStaminaAdd: -5 }, isEarned: true },
  shittou: { name: '失投癖', role: 'pitcher', trigger: 'always', desc: '登板中、制球DOWN。爆撃に当たりやすい', bonus: { control: -8 }, warEffect: { bombAvoidAdd: -0.05 } },
  keidan: { name: '軽弾', role: 'pitcher', trigger: 'always', desc: '登板中、長打を打たれやすい', bonus: { enemyPower: 6 } },
  okubyo: { name: '臆病風', role: 'pitcher', trigger: 'risp', desc: '得点圏のピンチで制球DOWN', bonus: { control: -10 } },
  ensen: { name: '厭戦気質', role: 'batter', trigger: 'team_buff', desc: '味方全員の巧打DOWN、任務の失敗で士気が多く減る', bonus: { meet: -5 }, warEffect: { failMoraleAdd: -3 }, isEarned: true },
  neoki: { name: '起床難', role: 'pitcher', trigger: 'early_inning', desc: '1〜2回は制球DOWN。派遣1週目は失敗しやすい', bonus: { control: -8, enemyMeet: 6 }, warEffect: { firstWeekRateAdd: -0.1 }, isEarned: true },
  kyouun: { name: '凶運', role: 'pitcher', trigger: 'team_buff', desc: '登板中、全員の巧打DOWN。任務でツキが減りやすい', bonus: { meet: -4 }, warEffect: { luckDownAdd: 0.1 }, isEarned: true },
  choushi_kyokutan: { name: '調子極端', role: 'both', trigger: 'always', desc: '試合ごとに、絶好調か絶不調になりやすい' },
  moody: { name: '気紛レ', role: 'batter', trigger: 'even_inning', desc: '偶数回の打席で巧打DOWN', bonus: { meet: -6 }, isEarned: true },
  slow_start: { name: '出足鈍シ', role: 'batter', trigger: 'quick_draw', desc: '1〜2回の打席で巧打DOWN', bonus: { meet: -8 }, isEarned: true },
  error_prone: { name: '落球癖', role: 'batter', trigger: 'fielding', desc: '失策しやすい', bonus: { errorAvoid: -15 }, isEarned: true },
  gopher: { name: '被弾癖', role: 'pitcher', trigger: 'runners_pitch', desc: '登板中、走者がいると長打を打たれやすい', bonus: { enemyPower: 8 }, isEarned: true },
  fragile: { name: '蒲柳ノ質', role: 'both', trigger: 'passive', desc: '任務で負傷しやすい', warEffect: { injuryRateMul: 1.5 }, isEarned: true },
  kitsunetsuki: { name: '狐憑キ', role: 'both', trigger: 'seventh', desc: '7回だけ、打力DOWN、登板中は相手の打力UP', bonus: { meet: -14, power: -14, enemyMeet: 14, enemyPower: 14 } }, // 鬼哭島の賭場でだけ付く（den.js）
};

export const WEAK_ABILITIES = Object.fromEntries(Object.entries(WEAK).map(([id, def]) => [id, { ...def, type: 'red' }]));
