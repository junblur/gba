// 打ったあとの動きの形（使うのは after_swing.js）。形は batting_form.js と同じで、時刻は打った瞬間からのミリ秒。x は、右打ちで本塁のほうが負。
// waitMs は、グラウンドの映像に変わるのを待たせる時間。faces は [時刻, 表情]。tossMs は、バットを手から離す時刻。walk は [歩き始め, 速さ（1秒に何ドット）, 1歩の時間]。
// off は、バットから離した手の場所。shake は、その手や頭をふる動き。isTake は、振らずに見送った姿から始まるもの。views は、体の向き
const STAND = { handX: -20, handY: -14, handZ: 1, hipX: 0, hipY: 0, headX: 0, headY: 0, lean: 0, frontX: 7, frontY: 1, frontTilt: 0, frontZ: 1, backX: -7, backY: -1 }; // まっすぐ立って、投手のほうを向く
const DOWN = { turn: 70, lift: -42 }; // バットを下げて持つ
const SIDE = { handX: 21, handY: -15, turn: 262, lift: -38 }; // 片手で、体の横にさげる
const RUN = { ...STAND, handX: -21, handY: -20, hipX: -3, hipY: 2, headX: -6, headY: 3, lean: -0.12 }; // 一塁へ走る
const DROP = { rise: 5, ms: 260, spins: 0.4, to: 16 }; // バットを足元に置いていく
const LOOSE = { ...STAND, handX: -2, handY: -15, turn: 190, lift: -8, hipX: -2, hipY: 2, headX: -3, headY: 3 }; // バットを離す直前

export const KINDS = {
  // ---- 本塁打 ----
  // 打球を見送ってから、バットを高く放り、ゆっくり歩き出す。捕手にあたらないよう、本塁と反対のほうへ放る
  flip: {
    waitMs: 1150, faces: [[0, 'kiai'], [300, 'smirk']], tossMs: 720, toss: { rise: 62, ms: 760, spins: 2, to: 56 }, walk: [980, 26, 380],
    keys: [{ at: 480, ...STAND, handX: 18, handY: -34, turn: 290, lift: 55, headY: -2 }, { at: 640, ...STAND, handX: 2, handY: -12, turn: 230, lift: 10, headY: 2, hipY: 3 }, { at: 720, ...STAND, handX: -14, handY: -34, turn: 120, lift: 50, headY: -3 }, { at: 900, ...STAND, handX: -19, handY: -12, headY: -3 }],
    off: [[480, 18, -12], [720, 19, -12]],
  },
  // 確信歩き。バットを体の横にさげ、打球を見ながら、一塁へゆっくり歩く
  stroll: {
    waitMs: 1250, faces: [[0, 'kiai'], [300, 'smirk']], walk: [700, 30, 430],
    keys: [{ at: 560, ...STAND, ...SIDE, headY: -3 }, { at: 1000, ...STAND, ...SIDE, headY: -4 }], off: [[560, -19, -12]],
  },
  // 職人。バットを静かに置き、顔色を変えずに歩き出す
  quiet: {
    waitMs: 1150, faces: [[0, 'kiai'], [300, 'base']], tossMs: 820, toss: { rise: 0, ms: 60, spins: 0, to: 12 }, walk: [1080, 40, 300],
    keys: [{ at: 480, ...STAND, ...SIDE }, { at: 760, ...STAND, handX: 14, handY: -5, turn: 268, lift: 0, hipY: 8, headY: 11, headX: 3 }, { at: 830, ...STAND, handX: 14, handY: -5, turn: 268, lift: 0, hipY: 8, headY: 11, headX: 3 }, { at: 1060, ...STAND, handX: -19, handY: -12 }], off: [[480, -19, -12], [1060, 19, -12]],
  },
  // 逆方向。「入ったか？」と首をかしげて走り、入ると拳を上げる
  tilt: {
    waitMs: 1000, faces: [[0, 'kiai'], [260, 'shock'], [1000, 'smirk']], tossMs: 380, toss: DROP, walk: [420, 70, 170],
    keys: [{ at: 380, ...LOOSE }, { at: 560, ...STAND, handX: -19, handY: -18, headX: 6, headY: 1, lean: 0.14 }, { at: 920, ...STAND, handX: -19, handY: -18, headX: 6, headY: 1, lean: 0.14 }, { at: 1060, ...STAND, handX: -20, handY: -16, headY: -4 }], off: [[380, 18, -16], [1000, 18, -52]],
  },
  // ぎりぎり。見上げながら走り、越えた瞬間に拳をにぎる
  edge: {
    waitMs: 1150, faces: [[0, 'kiai'], [300, 'shock'], [1120, 'kiai']], tossMs: 380, toss: DROP, walk: [460, 44, 240],
    keys: [{ at: 380, ...LOOSE }, { at: 600, ...STAND, handX: -18, handY: -16, headY: -5 }, { at: 1080, ...STAND, handX: -18, handY: -16, headY: -5 }, { at: 1180, ...STAND, handX: -19, handY: -30, headY: 4, hipY: 4 }, { at: 1300, ...STAND, handX: -19, handY: -34, headY: -3, hipY: -2 }], off: [[380, 18, -16], [1120, 19, -36]],
  },
  // ---- 安打 ----
  // 二塁打・三塁打。走りながら、小さく拳をにぎる
  pump: {
    waitMs: 520, faces: [[0, 'kiai'], [420, 'smirk']], tossMs: 300, toss: DROP, walk: [320, 62, 150],
    keys: [{ at: 300, ...LOOSE }, { at: 430, ...RUN }], off: [[300, 18, -14], [480, 19, -38], [590, 19, -24], [680, 19, -40], [800, 19, -26]],
  },
  // 勝ち越し。両手を突き上げて走る
  raise: {
    waitMs: 700, faces: [[0, 'kiai'], [620, 'smirk'], [760, 'kiai']], tossMs: 300, toss: DROP, walk: [340, 52, 160],
    keys: [{ at: 300, ...LOOSE }, { at: 470, ...STAND, handX: -25, handY: -84, headY: -3 }, { at: 1200, ...STAND, handX: -25, handY: -88, headY: -4 }], off: [[300, 18, -20], [390, 24, -54], [450, 25, -84]],
  },
  // ふらふらと上がった当たり。手を合わせて、落ちるのを祈る
  pray: {
    waitMs: 780, faces: [[0, 'kiai'], [260, 'shock']], tossMs: 360, toss: DROP, walk: [900, 90, 140],
    keys: [{ at: 360, ...LOOSE }, { at: 520, ...STAND, handX: -4, handY: -25, headY: -4, hipY: 2 }, { at: 860, ...STAND, handX: -4, handY: -25, headY: -4, hipY: 2 }, { at: 980, ...RUN }], off: [[360, 16, -16], [500, 5, -25], [900, 18, -18]],
  },
  // 強烈なライナー。自分でもおどろいて、止まってから走り出す
  stun: {
    waitMs: 560, faces: [[0, 'kiai'], [200, 'shock']], tossMs: 620, toss: DROP, walk: [640, 120, 120],
    keys: [{ at: 560, headY: -2, hipY: -1 }, { at: 620, ...LOOSE }, { at: 740, ...RUN }], off: [[620, 18, -16]],
  },
  // ---- 凡退 ----
  // 打ち上げて、天を仰ぐ。そのあと、がっくりする
  skyward: {
    waitMs: 720, faces: [[0, 'kiai'], [280, 'shock'], [800, 'cry']],
    keys: [{ at: 500, ...STAND, ...DOWN, headY: -5, headX: 2, hipY: -1, lean: 0.07 }, { at: 760, ...STAND, ...DOWN, headY: -5, headX: 2, hipY: -1, lean: 0.07 }, { at: 980, ...STAND, ...DOWN, handY: -9, headY: 9, headX: -2, hipY: 3, lean: -0.03 }],
  },
  // 内角の速い球に詰まり、背中のほうへのけぞる
  arch: {
    waitMs: 260, faces: [[0, 'kiai'], [160, 'shock']], startMs: 60,
    keys: [{ at: 230, ...STAND, handX: 1, handY: -30, turn: 150, lift: 34, hipX: -5, hipY: 3, headX: 9, headY: 2, lean: 0.3, frontX: -4, frontY: -2, frontTilt: -0.3, backX: 5 }, { at: 470, ...STAND, handX: 4, handY: -28, turn: 160, lift: 38, hipX: -3, hipY: 3, headX: 7, headY: 3, lean: 0.24, frontX: -2, frontY: 1, backX: 6 }, { at: 760, ...STAND, ...DOWN }],
  },
  // 振り抜いた勢いのまま、一塁へ走り出す
  dash: {
    waitMs: 300, faces: [[0, 'kiai']], startMs: 130, tossMs: 200, toss: { ...DROP, rise: 7, to: 14 }, walk: [190, 150, 105], stride: 12, dustMs: 210,
    keys: [{ at: 200, ...STAND, handX: -6, handY: -18, turn: 200, lift: 0, hipX: -5, hipY: 4, headX: -9, headY: 7, lean: -0.16 }, { at: 320, ...STAND, handX: -23, handY: -20, hipX: -4, hipY: 2, headX: -8, headY: 4, lean: -0.16 }], off: [[200, 18, -16]],
  },
  // 詰まったゴロ。しびれた手をふりながら走る
  numb: {
    waitMs: 480, faces: [[0, 'kiai'], [200, 'cry']], tossMs: 280, toss: DROP, walk: [320, 75, 140], shake: { hand: 5, ms: 34 },
    keys: [{ at: 280, ...LOOSE }, { at: 420, ...RUN, handX: -19 }], off: [[280, 19, -30]],
  },
  // 併殺打。顔をしかめ、うつむいて走る
  grimace: {
    waitMs: 480, faces: [[0, 'kiai'], [240, 'cry']], tossMs: 340, toss: DROP, walk: [420, 48, 210],
    keys: [{ at: 340, ...LOOSE }, { at: 520, ...STAND, handX: -18, handY: -11, headX: -3, headY: 10, hipY: 3 }], off: [[340, 18, -11]],
  },
  // 軽打（バント）の打ち上げ。バットを持ったまま、頭をかかえる
  hug: {
    waitMs: 620, faces: [[0, 'base'], [200, 'shock'], [760, 'cry']], startMs: 200, isBunt: true,
    keys: [{ at: 420, ...STAND, handX: -18, handY: -18, turn: 82, lift: 58, headY: -3 }, { at: 620, ...STAND, handX: -18, handY: -18, turn: 82, lift: 58, headY: -3 }, { at: 800, ...STAND, handX: -18, handY: -16, turn: 82, lift: 58, headY: 8, hipY: 4 }], off: [[420, 18, -16], [700, 14, -56]],
  },
  // ---- 三振・四球 ----
  // 変化球に泳がされ、片ひざをつく
  knee: {
    waitMs: 0, faces: [[0, 'kiai'], [260, 'shock'], [1000, 'cry']], startMs: 90,
    keys: [{ at: 300, ...STAND, handX: -13, handY: -7, turn: 150, lift: -4, hipX: -4, hipY: 13, headX: -8, headY: 17, lean: -0.1, frontX: -9, frontY: 6, backX: 12, backY: -2 }, { at: 950, ...STAND, handX: -13, handY: -6, turn: 146, lift: -9, hipX: -4, hipY: 13, headX: -8, headY: 18, lean: -0.1, frontX: -9, frontY: 6, backX: 12, backY: -2 }, { at: 1200, ...STAND, handX: -13, handY: -4, turn: 140, lift: -12, hipX: -4, hipY: 13, headX: -9, headY: 24, lean: -0.12, frontX: -9, frontY: 6, backX: 12, backY: -2 }],
    off: [[200, 17, -3]],
  },
  // 悔しくて、バットの先で地面を2回突く
  poke: {
    waitMs: 0, faces: [[0, 'kiai'], [260, 'cry']], dustMs: 1070,
    keys: [{ at: 520, ...STAND, handX: -17, handY: -34, turn: 92, lift: -70, headY: 2 }, ...[680, 960].flatMap((at) => [{ at, ...STAND, handX: -17, handY: -43, turn: 92, lift: -70, headY: -1 }, { at: at + 110, ...STAND, handX: -17, handY: -31, turn: 92, lift: -70, headY: 9, hipY: 4 }]), { at: 1350, ...STAND, handX: -17, handY: -32, turn: 92, lift: -70, headY: 9, hipY: 3 }],
  },
  // 大振り。勢いあまって、その場で一回転する
  spin: {
    waitMs: 0, faces: [[0, 'kiai'], [200, 'shock'], [900, 'cry']], startMs: 110, dustMs: 560, views: [[110, 'open'], [210, 'back'], [380, 'side'], [500, 'front']],
    keys: [
      { at: 210, ...STAND, handX: 20, handY: -20, turn: 270, lift: 4, lean: 0.06 }, { at: 300, ...STAND, handX: 6, handY: -20, turn: 350, lift: 4, hipY: 2, lean: -0.05 }, { at: 400, ...STAND, handX: -18, handY: -20, turn: 440, lift: 4, hipY: 3, lean: -0.12 },
      { at: 520, ...STAND, handX: -6, handY: -14, turn: 520, lift: -8, hipY: 6, headY: 8, headX: -6, lean: -0.16, frontX: 12, backX: -12 }, { at: 700, ...STAND, handX: 8, handY: -12, turn: 560, lift: -20, hipY: 5, headY: 5, headX: 6, lean: 0.12, frontX: 12, backX: -12 }, { at: 880, ...STAND, handX: 14, handY: -12, turn: 600, lift: -36, hipY: 2, headY: 5, frontX: 9, backX: -9 },
    ],
  },
  // 「当たったはず」と、バットを見つめて首をかしげる
  puzzled: {
    waitMs: 0, faces: [[0, 'kiai'], [260, 'shock'], [700, 'base']],
    keys: [{ at: 560, ...STAND, handX: -24, handY: -20, turn: 90, lift: 84, headX: -4, headY: 1 }, { at: 820, ...STAND, handX: -24, handY: -22, turn: 90, lift: 84, headX: -6, headY: 2, lean: -0.13 }, { at: 1150, ...STAND, handX: -24, handY: -22, turn: 90, lift: 84, headX: -6, headY: 2, lean: -0.13 }, { at: 1350, ...STAND, handX: -24, handY: -22, turn: 90, lift: 84, headX: 3, headY: 2, lean: 0.12 }],
  },
  // きわどい見逃し。球審のほうを見て、首を横にふる
  glance: {
    waitMs: 0, faces: [[0, 'base'], [150, 'shock'], [620, 'base']], startMs: 100, isTake: true, shake: { head: 4, ms: 95, fromMs: 420, toMs: 1100 },
    keys: [{ at: 360, ...STAND, ...DOWN, headY: -1 }, { at: 1100, ...STAND, ...DOWN, headY: 1 }, { at: 1300, ...STAND, ...DOWN, headY: 6 }],
  },
  // 手が出ない見逃し。構えたまま、かたまる
  freeze: { waitMs: 0, faces: [[0, 'base'], [120, 'shock'], [1150, 'cry']], startMs: 100, isTake: true, keys: [{ at: 1100 }, { at: 1300, headY: 9, hipY: 4, handY: -20 }] },
  // 四球。バットをくるりと放って、一塁へ小走り
  trot: {
    waitMs: 0, faces: [[0, 'base'], [380, 'smirk']], startMs: 380, isTake: true, tossMs: 700, toss: { rise: 24, ms: 520, spins: 1, to: 52 }, walk: [860, 62, 190],
    keys: [{ at: 560, ...STAND, handX: 2, handY: -12, turn: 200, lift: -20 }, { at: 700, ...STAND, handX: 15, handY: -26, turn: 268, lift: 20 }, { at: 860, ...STAND, handX: -19, handY: -15 }], off: [[560, -19, -12], [860, 19, -15]],
  },
};
