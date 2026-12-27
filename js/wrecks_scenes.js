// 鷲尾と轟の3つの話「壊した数くらべ」「空飛ぶ戦車」「乗る物のない夜」。書き方は events.js の説明と同じ
// 「死なせた部下、零」は第3戦のあとに明かすので、どれもそのあとに起きる。戦車は七台のまま増やさない（八台目は最終戦まで「聞くな」）
const WASHIO = 'washio';
const TODOROKI = 'todoroki';
export const WRECKS_GUESTS = [TODOROKI]; // 隊員ではなく、訪ねてくる人
export const FLYING_CHANCE = 0.5; // 戦車が浮く確率

// 壊した数くらべ
export const COUNT_SCENES = [
  {
    pages: [
      { put: { hero: 'back', hirata: 'side' }, text: '荷をおろしていると、聞きなれた<em>大声</em>がした。' },
      { who: TODOROKI, put: { [TODOROKI]: 'edge' }, face: { [TODOROKI]: 'kiai' }, move: 'jump', text: '<em>戦車隊、参上</em>！' },
      { who: 'hirata', text: '……<em>歩いて</em>来たッス。' },
      { who: WASHIO, put: { [WASHIO]: 'facing' }, text: 'あんたが轟か。<em>戦車</em>は、どうした。' },
      { who: TODOROKI, face: { [TODOROKI]: 'shock' }, text: '<em>聞くな</em>！ ……お前こそ、飛行機は？' },
      { who: WASHIO, text: '林に一機、<em>草むらに一機</em>、畑に一機。' },
      { who: TODOROKI, face: { [TODOROKI]: 'smirk' }, move: 'jump', text: '甘いな！ 俺は<em>七台</em>だ！' },
      { who: WASHIO, face: { [WASHIO]: 'smirk' }, text: '俺のは<em>空から</em>落ちた。一機で二台分だ。' },
      { who: TODOROKI, face: { [TODOROKI]: 'kiai' }, text: 'なら六だ！ まだ<em>俺の勝ち</em>だ！' },
      { who: 'hirata', face: { hirata: 'shock' }, text: 'それ、<em>勝っちゃダメ</em>なやつッス！' },
      { who: 'kuroda', put: { kuroda: 'side', hirata: 'off' }, face: { hero: 'shock', [WASHIO]: 'shock', [TODOROKI]: 'shock' }, text: '……<em>自慢するな</em>。' },
      { who: 'kuroda', text: '二人とも、<em>始末書</em>だ。数だけ書け。' },
      { who: TODOROKI, face: { [TODOROKI]: 'cry' }, text: '七枚……。紙が<em>足りん</em>！' },
    ],
    reward: { morale: 5, face: { hero: 'smirk', [WASHIO]: 'smirk' }, text: '二人は<em>並んで</em>書いた。士気 +5' },
  },
];

// 空飛ぶ戦車
export const FLYING_SCENES = [
  {
    hitChance: FLYING_CHANCE,
    pages: [
      { put: { hero: 'back', hirata: 'side', [TODOROKI]: 'edge' }, face: { [TODOROKI]: 'smirk' }, tank: 'wing', text: '丘の上に、<em>翼の付いた戦車</em>が止まっていた。' },
      { who: 'hirata', face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: '何ッスか、<em>これ</em>！？' },
      { who: TODOROKI, text: '借りてきた、<em>訓練用</em>だ。板で翼を付けた！' },
      { who: TODOROKI, face: { [TODOROKI]: 'kiai' }, text: '飛べば、<em>泥にも沈まん</em>！' },
      { who: WASHIO, put: { [WASHIO]: 'facing' }, text: '……<em>理屈は合う</em>。' },
      { who: 'hirata', move: 'jump', text: '<em>合ってない</em>ッス！！' },
      { who: WASHIO, face: { [WASHIO]: 'smirk' }, text: '坂で勢いをつけろ。<em>落ち方</em>なら教える。' },
      { who: 'hero', text: '<em>飛び方</em>を教えてください！' },
      { who: TODOROKI, move: 'jump', noise: 'start', engine: true, text: '全員、つかまれ！ <em>発進</em>！' },
    ],
    outcomes: {
      hit: {
        pages: [
          { tank: 'fly', noise: 'fly', face: { [WASHIO]: 'shock', [TODOROKI]: 'shock' }, text: 'ゴゴゴゴ……<em>ふわっ</em>。' },
          { who: 'hirata', move: 'jump', text: 'う、<em>浮いた</em>ッス！！' },
          { tank: 'wing', noise: 'land', text: '<em>ドスン！</em> 戦車は、丘の下に着いた。' },
          { who: TODOROKI, face: { [TODOROKI]: 'kiai', hirata: 'base', hero: 'base' }, text: '<em>全員いるか</em>！ 飛んだぞ！' },
          { who: WASHIO, face: { [WASHIO]: 'smirk' }, text: '三秒。……<em>俺の最短記録</em>だ。' },
        ],
        reward: { morale: 10, luck: 1, face: { hero: 'smirk', hirata: 'smirk', [TODOROKI]: 'smirk' }, text: '戦車が<em>飛んだ</em>！ 士気 +10 ツキ +1' },
      },
      miss: {
        pages: [
          { noise: 'crack', text: 'ゴゴゴゴ……<em>バキッ</em>。坂の途中で、板が鳴った。' },
          { tank: 'pond', noise: 'pond', put: { [WASHIO]: 'off' }, face: { [TODOROKI]: 'shock' }, text: '<em>ザブーン！</em> 戦車は、池に落ちた。' },
          { who: TODOROKI, face: { [TODOROKI]: 'kiai' }, text: '<em>全員、いるか</em>！' },
          { who: 'hirata', face: { hirata: 'cry' }, text: 'いるッス……。<em>びしょぬれ</em>ッス。' },
          { who: WASHIO, put: { [WASHIO]: 'facing' }, face: { [WASHIO]: 'smirk' }, text: '<em>いい落ち方</em>だった。' },
          { who: TODOROKI, face: { [TODOROKI]: 'shock' }, text: 'まだ動く！ だから<em>数に入れるな</em>！' },
        ],
        reward: { stamina: -5, morale: 5, face: { hero: 'smirk' }, text: 'みんなで<em>引き上げた</em>。体力 -5 士気 +5' },
      },
    },
  },
];

// 乗る物のない夜
export const NIGHT_SCENES = [
  {
    place: 'depot_night',
    pages: [
      { put: { hero: 'back', [WASHIO]: 'facing', [TODOROKI]: 'edge' }, text: '夜の補給基地。二人が、<em>空の荷車</em>の横にいた。' },
      { who: TODOROKI, text: '……今日は、<em>乗る物</em>がないな。' },
      { who: WASHIO, face: { [WASHIO]: 'smirk' }, text: 'お互い様だ。' },
      { who: TODOROKI, text: '鷲尾。落ちる時、<em>何を考える</em>。' },
      { who: WASHIO, face: { [WASHIO]: 'base' }, text: '……<em>次は何に乗るか</em>、だ。' },
      { who: TODOROKI, face: { [TODOROKI]: 'smirk' }, text: 'はっはっは！ <em>お前らしい</em>。' },
      { who: WASHIO, text: 'あんたは？' },
      { who: TODOROKI, face: { [TODOROKI]: 'base' }, text: '<em>全員、降りたか</em>。……それだけだ。' },
      { text: '鷲尾は、しばらく<em>黙っていた</em>。' },
      { who: WASHIO, text: '……<em>いい隊長</em>だな。' },
      { who: TODOROKI, text: 'お前も、<em>必ず降りろよ</em>。' },
      { who: TODOROKI, face: { [TODOROKI]: 'smirk' }, text: '機体は、<em>また造れる</em>。お前は、造れん。' },
      { who: WASHIO, face: { [WASHIO]: 'smirk', hero: 'smirk' }, text: '……<em>始末書</em>が、増えるぞ。' },
      { who: TODOROKI, face: { [TODOROKI]: 'kiai' }, move: 'jump', text: '<em>俺が書いてやる</em>！' },
    ],
    reward: { morale: 5, grows: { id: WASHIO, stats: { defense: 4 } }, face: { [TODOROKI]: 'smirk' }, text: '<em>鷲尾</em>の守備 +4 士気 +5' },
  },
];
