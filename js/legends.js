// 伝説ノ型。1つ選ぶと、構えから振り抜きまでがそろい、ほかでは作れない動きになる。
// parts は、そろえる部品（player_forms.js の欄）。form は、その型だけの姿で、打者は batting_form.js、投手は pitching_form.js が使う。
// good・bad は画面の言葉、effects は得意・苦手の強さ（when がなければ、いつも効く）
const FAST_KMH = 138;
const isFast = ({ pitch }) => !pitch?.type && pitch?.kmh >= FAST_KMH;
const isBreaking = ({ pitch }) => Boolean(pitch?.type);
const isInside = ({ course }) => course === 'inside';
const isOutside = ({ course }) => course === 'outside';
const BAT = { stance: 'square', hold: 'plain', method: 'normal', swingPath: 'level', follow: 'both' };
const PITCH = { setup: 'windup', kick: 'normal', pitchArm: 'over' };

// 打者の型。set は構え、lean は引きはじめ、lift は引ききったとき、step は踏み込んだとき、の姿（書いた所だけ変わる）。low は振っているあいだの体、end は打ったあとの姿、view は構えているあいだの体の向き
export const BAT_LEGENDS = {
  ippon: {
    name: '一本足', gloss: 'フラミンゴ', text: '一本の足で静かに時を待ち、遠くの柵の向こうへ運ぶ。', good: '本塁打', bad: '変化球',
    parts: { ...BAT, method: 'flamingo', swingPath: 'upper', follow: 'high' }, form: { lift: { frontX: -8, frontY: -27, headY: 1, hipY: 0 } },
    effects: [{ homer: 1.06 }, { when: isBreaking, k: 0.01 }],
  },
  furiko: {
    name: '振り子', gloss: '', text: '足を振り子にして、体ごと流れるように打つ。', good: '安打', bad: '本塁打・変化球',
    parts: { ...BAT, method: 'pendulum', swingPath: 'inside', follow: 'sweep' }, form: { lift: { frontX: -13, frontY: -11, hipX: 5, headX: 1 } }, effects: [{ hit: 0.006 }],
  },
  gani: {
    name: 'がに股', gloss: 'クラウチング', text: '腰を深く落とし、投げる所をせまく見せる。', good: '四球・三振しにくい', bad: '速い直球',
    parts: { ...BAT, stance: 'open', hold: 'crouch' },
    form: {
      set: { frontX: 13, frontY: 5, backX: -14, backY: -4, hipX: 0, hipY: 14, headX: -4, headY: 19, handX: -28, handY: -14, turn: 20, lift: 64, lean: 0.02 },
      lift: { frontX: 11, frontY: 2, backX: -13, backY: -4, hipX: 2, hipY: 13, headX: -1, headY: 18, handX: -27, handY: -17 }, step: { frontX: 11, frontY: 7, backX: -12, hipY: 12, headY: 16, handY: -21 },
      low: { hipY: 11, headY: 15, backX: -11 }, // 振り抜くまで、腰を低くしたまま
    },
    effects: [{ k: -0.012, walk: 0.016, homer: 0.92 }, { when: isFast, hit: -0.018 }],
  },
  kannushi: {
    name: '神主', gloss: '', text: '祈るようにバットを立て、力を抜いて一気に振る。', good: '安打・長打', bad: '速い直球・三振',
    parts: { ...BAT, method: 'kannushi' }, form: { set: { handX: -33, handY: -27, lift: 89, headY: 0 }, end: { 172: { handX: 19, handY: -52, turn: 272, lift: 34 }, 300: { handX: 14, handY: -82, turn: 292, lift: 16 } } }, effects: [{ k: 0.012 }],
  },
  open: {
    name: '大開き', gloss: '超オープン', text: '投手と向き合うほど体を開き、内角をさばく。', good: '内角', bad: '外角',
    parts: { ...BAT, stance: 'open', swingPath: 'inside', follow: 'sweep' },
    form: { view: 'front', set: { frontX: 14, frontY: -1, backX: -9, backY: 1, hipX: 2, headX: 0, handX: -25, handY: -28 }, lift: { frontX: 10, frontY: -8, handX: -26 } },
    effects: [{ when: isInside, hit: 0.022, homer: 1.25 }, { when: isOutside, hit: -0.022, k: 0.015 }],
  },
  closed: {
    name: '大閉じ', gloss: '超クローズド', text: '投手に背中を見せるほどひねり、外角を逆へはじく。', good: '外角・流し打ち', bad: '内角',
    parts: { ...BAT, stance: 'closed', swingPath: 'inside' },
    form: { view: 'back_side', set: { frontX: -16, frontY: 4, backX: 9, backY: -4, hipX: -4, hipY: 3, headX: 3, headY: 4, handX: 14, handY: -33, handZ: -1, turn: 20, lift: 72 }, lift: { frontX: -14, frontY: -4, hipX: -2, handX: -14, handY: -36 }, step: { frontX: -11 }, end: { 122: { handX: -12, handY: -17, turn: 148, lift: 2, lean: 0.02 }, 172: { handX: -21, handY: -21, turn: 128, lift: 10, lean: -0.05 }, 300: { handX: -29, handY: -29, turn: 112, lift: 24, lean: -0.1, headX: -5 } } }, // 右翼のほうへ大きく払う
    effects: [{ when: isOutside, hit: 0.03, homer: 1.2 }, { when: isInside, hit: -0.022, k: 0.015 }],
  },
  tenbin: {
    name: '天秤', gloss: '', text: '頭の上にバットを寝かせてつり合いを取り、変化球をぎりぎりまで待つ。', good: '変化球', bad: '速い直球',
    parts: { ...BAT, follow: 'stop' }, form: { circle: 0.06, set: { handX: 22, handY: -86, handZ: 1, turn: 90, lift: 0, headY: 1, hipY: 0 }, lean: { before: 250, handX: -4, handY: -70, handZ: 1, turn: 60, lift: 34 } },
    effects: [{ when: isBreaking, hit: 0.019, k: -0.01 }, { when: isFast, hit: -0.02, k: 0.015 }],
  },
  level: {
    name: '水平', gloss: '', text: 'バットの先を投手へまっすぐ向け、静かに待つ。', good: '安打・四球', bad: '内角',
    parts: { ...BAT, hold: 'front' }, form: { circle: 0.18, set: { handX: -31, handY: -42, handZ: 1, turn: 158, lift: 8, headX: -2 } },
    effects: [{ hit: 0.008, walk: 0.01 }, { when: isInside, hit: -0.026, k: 0.01 }],
  },
  konnyaku: {
    name: 'コンニャク', gloss: '', text: '体もバットもくねくね揺らし、球が来ると、ぴたりと止まる。', good: '変化球', bad: '速い直球・長打',
    parts: { ...BAT, hold: 'loose', follow: 'whip' }, form: { wave: 1, circle: 0.4, set: { handX: -25, handY: -23, handZ: 1, turn: 84, lift: 62, hipY: 4, headY: 5 } },
    effects: [{ when: isBreaking, hit: 0.022, k: -0.01 }, { when: isFast, hit: -0.022 }, { homer: 0.84 }],
  },
  sori: {
    name: '反り身', gloss: 'のけぞり', text: '背中を大きく反らせ、ばねのように戻して、かち上げる。', good: '本塁打・内角', bad: '外角の変化球・三振',
    parts: { ...BAT, swingPath: 'golf', follow: 'high' },
    form: { circle: 0.3, set: { lean: 0.24, headX: 9, headY: 0, hipX: -5, hipY: 2, handX: -13, handY: -41, turn: 10, lift: 66 }, lift: { lean: 0.34, headX: 14, headY: 2, hipX: -7, handX: -6, handY: -46, turn: -20, lift: 52 }, step: { lean: 0.2, headX: 6, hipX: -4 } },
    effects: [{ when: isInside, hit: 0.016 }, { when: (scene) => isOutside(scene) && isBreaking(scene), hit: -0.03, k: 0.02 }],
  },
};

// 投手の型。keys は、pitching_form.js の運びのその時刻の姿。isForward は、手が画面の下へ出ないよう、少し前に立つもの。extra は、あいだに足す運び。look は、顔を横へ向けている時間。hurryMs は、動き出すまでを縮める時間
export const PITCH_LEGENDS = {
  tornado: { name: '竜巻', gloss: 'トルネード', text: '打者に背を向けるほどひねり、一気にほどいて投げる。', good: '三振・球の力', bad: '四球・疲れ・走者', parts: { ...PITCH, setup: 'tornado' }, form: {}, effects: [] },
  masakari: {
    name: 'まさかり', gloss: '', text: '足を天まで上げ、斧のように腕を振り下ろす。', good: '三振・直球', bad: '疲れ',
    parts: { ...PITCH, kick: 'high' },
    form: { keys: { 520: { frontX: 33, frontY: -50, hipX: -8, headX: -9, gloveX: 27, gloveY: -46, throwX: 19, throwY: -46, lean: -0.16 }, 640: { frontX: 36, frontY: -62, hipX: -10, headX: -12, headY: -1, gloveX: 26, gloveY: -48, throwX: 18, throwY: -48, lean: -0.22 }, 770: { frontX: 33, frontY: -36, gloveY: -44 }, 1230: { throwY: -4, headY: 15, hipY: 7, lean: -0.2 }, 1350: { throwX: -18, throwY: 0, headY: 20, hipY: 10, headX: 9, lean: -0.16 }, 1640: { headY: 9, hipY: 5 } } },
    effects: [{ k: 0.014 }, { when: isFast, k: 0.014, hit: -0.012 }], drain: 0.7,
  },
  submarine: {
    name: '地這イ', gloss: '超低空', text: '地面すれすれから、浮き上がる球を投げる。', good: 'ゴロ・長打を防ぐ', bad: '三振・球速',
    parts: { ...PITCH, setup: 'low', kick: 'quick', pitchArm: 'under' },
    form: { isForward: true, set: { hipY: 6, headY: 9, throwY: 3, gloveY: 3 }, keys: {
      520: { hipY: 6, headY: 9, throwY: -14, gloveY: -14 }, 640: { hipY: 7, headY: 10, throwY: -13, gloveY: -13 }, 1350: { gloveY: -6, hipY: 8, headY: 12 }, 1640: { gloveY: -5, hipY: 6, headY: 9 },
      890: { throwY: -2, hipY: 11, headY: 15, lean: 0.18 }, 990: { throwX: 43, throwY: 3, hipY: 15, headY: 21, lean: 0.36 }, 1055: { throwX: 50, throwY: 4, hipY: 17, headY: 24, lean: 0.46 }, 1100: { throwX: 60, throwY: -1, hipY: 17, headY: 24, lean: 0.48 }, 1150: { throwY: -24, hipY: 14, headY: 20, lean: 0.38 } } },
    effects: [{ hit: 0.012, k: -0.004, dp: 1.06 }], boostKmh: -4,
  },
  nidan: {
    name: '二段', gloss: '二段モーション', text: '上げた足を空中で止め、揺らして、打つ間をくるわせる。', good: '打たれにくい', bad: '四球',
    parts: { ...PITCH, setup: 'relaxed', pitchArm: 'three' }, form: { extra: [[420, -29], [480, -24], [540, -30], [590, -25]].map(([at, frontY]) => ({ at, frontX: 25, frontY, gloveY: -36, throwY: -36 })), keys: { 520: null, 640: { frontX: 25, frontY: -30, gloveY: -37, throwY: -37 } } }, // 空中で止まって、小さく揺れる
    effects: [{ hit: -0.009, walk: 0.016 }],
  },
  nolook: {
    name: 'よそ見', gloss: 'ノールック', text: '顔を横へ向けたまま足を上げ、放す瞬間に真下を向く。', good: '三振', bad: '四球',
    parts: { ...PITCH, setup: 'chest', pitchArm: 'three' }, form: { look: [200, 1030], keys: { 1055: { headY: 9 }, 1100: { headY: 12, headX: 6 }, 1150: { headY: 14, headX: 7 }, 1230: { headY: 15 }, 1350: { headY: 14 } } }, // 音がしてから、顔を上げる effects: [{ k: 0.026, hit: -0.006, walk: 0.022 }],
  },
  quick: {
    name: '早業', gloss: '超速クイック', text: '足を上げず、まばたきの間に投げこむ。', good: '奪塁を防ぐ', bad: '打たれやすい',
    parts: { ...PITCH, setup: 'low', kick: 'quick', pitchArm: 'three' }, form: { hurryMs: 250, keys: { 1350: { throwX: 20, throwY: -19, throwZ: 1, gloveX: -25, wrist: 20, hipY: 2, headX: 5, headY: 3, lean: 0, pivotY: -3 } } }, effects: [{ hit: 0.006 }], runGuard: 0.15,
  },
  ufo: {
    name: '天ヒジ', gloss: 'UFO', text: 'ひじを天へ突き上げてため、むちのように振り下ろす。', good: '三振・打たれにくい', bad: '疲れ',
    parts: { ...PITCH, kick: 'high' },
    form: { keys: { 770: { throwX: 24, throwY: -34, wrist: 150 }, 890: { throwX: 27, throwY: -76, wrist: 176, headX: -2, lean: -0.06 }, 990: { throwX: 33, throwY: -74, wrist: 150, lean: -0.14 }, 1055: { throwX: 36, throwY: -66, wrist: 80 } } },
    effects: [{ k: 0.018, hit: -0.008 }], drain: 0.6,
  },
};
export const legendForm = (legends, id) => legends[id]?.form ?? {};
