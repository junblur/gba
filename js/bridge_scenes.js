// 第5戦（156週）の、黒鉄大隊との会話「三分の橋」。転戦命令（SUMMONS_SCENES）、試合の直前（BRIDGE_SCENES）、すぐあと（MINUTES_SCENES）に1回ずつ起きる
// 大空襲（raid_scenes.js）の「時計が遅れていた」と、黒田が黙りこむ話（snow・tanker・guard の各 _scenes.js）の答え合わせ
// 橋を落としたのは、冬服が春に届いた年の冬。40週で「一昨年」なので、ここでは四年前になる
// 試合後の、はじめのやりとりだけ、試合の結果（win・lose・draw）で変わる。書き方は events.js の説明と同じ
const KURODA = 'kuroda';
const HIMURO = 'himuro';

// もう南方にいるときにも通じるように、「移る」とは言わせない。黒田の「行きたくない」は、必ず入れる（作者の指定）
export const SUMMONS_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: { hero: 'stand', hirata: 'near', kuroda: 'stand' }, text: '飯の支度の最中に、<em>転戦命令</em>が届いた。' },
      { who: 'hirata', face: { hirata: 'smirk' }, move: 'jump', text: '百五十六週に、<em>御前試合</em>ッス！ 会場は南方ッス！' },
      { who: 'hirata', face: { hirata: 'shock' }, text: '相手は……<em>黒鉄大隊</em>。あの、防空壕の隊ッス！' },
      { who: 'hero', text: '隊長は、<em>氷室大尉</em>。……自分で投げるのか。' },
      { face: { hero: 'shock' }, text: 'カラン。軍曹の手から、<em>飯盒</em>が落ちた。' },
      { who: KURODA, face: { kuroda: 'shock' }, text: '……<em>氷室</em>、と言ったか。' },
      { who: 'hirata', text: '軍曹？ 顔が、<em>真っ青</em>ッスよ。' },
      { who: KURODA, face: { kuroda: 'base' }, text: '……<em>行きたくない</em>。' },
      { text: 'どんな命令にも、<em>一度も</em>首を横に振らなかった人だった。' },
      { who: 'hero', face: { hero: 'base', hirata: 'base' }, text: '……わけは、<em>聞きません</em>。' },
      { who: 'hero', text: 'でも、重い荷なら<em>半分</em>持ちます。補給隊ですから。' },
      { who: KURODA, text: '……<em>重い</em>ぞ。' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '三人で持てば、<em>三分の一</em>ッス！' },
      { who: KURODA, face: { hero: 'smirk' }, text: '……荷をまとめろ。<em>行くぞ</em>。' },
    ],
    reward: { stamina: 30, marchesTo: 'south', face: { hero: 'kiai', hirata: 'kiai' }, text: '荷を分けあって、<em>試合の地</em>へ！ 体力 +30' },
  },
];

const RECKONING = [
  { who: HIMURO, text: '三人と、陣地の<em>二百人</em>。……計算は、合っている。' },
  { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: 'そんな計算、<em>間違ってる</em>ッス！' },
  { who: KURODA, face: { kuroda: 'base' }, text: '平田。……<em>よせ</em>。' },
  { who: HIMURO, looks: { himuro: 'himuro' }, face: { himuro: 'kiai' }, text: '試合も同じだ。勝敗は、始まる前に<em>決している</em>。' },
  { who: 'hero', face: { hero: 'kiai' }, text: 'なら、<em>計算の外</em>で勝ちます。' },
];

export const BRIDGE_SCENES = [
  {
    place: 'south',
    // 「黒田軍曹の背中」の3回目で、三人の話をもう聞いているか
    outcomeOf: ({ eventCounts }) => ((eventCounts?.captain ?? 0) >= 3 ? 'told' : 'untold'),
    pages: [
      { put: { hero: 'back', hirata: 'side', kuroda: 'facing' }, text: '試合の朝。黒鉄大隊は、<em>一分の狂い</em>もなく並んでいた。' },
      { who: HIMURO, put: { himuro: 'edge' }, looks: { himuro: 'himuro_note' }, text: '大尉の<em>氷室</em>だ。試合は、定刻に始める。' },
      { who: 'hirata', face: { hirata: 'smirk' }, move: 'jump', text: '防空壕の人ッス！ あの時は、<em>助かった</em>ッス！' },
      { who: HIMURO, text: '礼は不要だ。<em>時計が遅れていた</em>。それだけだ。' },
      { who: KURODA, face: { hirata: 'base' }, text: '……大尉殿。<em>橋</em>を、覚えておられますか。' },
      { text: '大尉の指が、<em>手帳</em>の上で止まった。' },
      { who: KURODA, text: '四年前の冬。吹雪の夜に、<em>落とした橋</em>です。' },
      { who: HIMURO, text: '……敵が迫っていた。<em>定刻</em>に、落とした。' },
      { who: KURODA, face: { kuroda: 'kiai', hero: 'shock', hirata: 'shock' }, text: '向こう岸に、まだ<em>三人</em>いた。……俺の部下だ。' },
    ],
    outcomes: {
      told: { pages: [{ who: 'hero', text: '軍曹が言っていた、<em>足りなかった三人</em>……。' }, ...RECKONING] },
      untold: { pages: [{ who: 'hirata', text: '軍曹……。そんな話、<em>一度も</em>……。' }, ...RECKONING] },
    },
    reward: { morale: 5, face: { hirata: 'kiai', kuroda: 'kiai' }, text: '<em>軍曹の荷</em>を、みんなで背負う！ 士気 +5' },
  },
];

const OPENINGS = {
  win: [
    { who: HIMURO, text: '……<em>計算が、外れた</em>。' },
    { who: 'hero', face: { hero: 'smirk' }, text: '外れることも、<em>ありますよ</em>。' },
  ],
  lose: [
    { who: HIMURO, text: '<em>計算どおり</em>だ。……狂いは、ない。' },
    { who: 'hero', face: { hero: 'cry' }, text: '計算の外まで、<em>届きませんでした</em>。' },
  ],
  draw: [
    { who: HIMURO, text: '引き分け。……<em>答えの出ない式</em>だ。' },
    { who: 'hero', face: { hero: 'smirk' }, text: 'それも、<em>答え</em>ですよ。' },
  ],
};

const REASON = [
  { looks: { himuro: 'himuro' }, face: { hero: 'base' }, text: 'パサッ。背を向けた大尉の足元に、<em>手帳</em>が落ちた。' },
  { who: 'hirata', text: '落とし物ッス！ ……あれ？ <em>数字じゃない</em>ッス。' },
  { who: 'hero', face: { hero: 'shock' }, text: 'これは……<em>名前</em>だ。三人の。' },
  { who: KURODA, face: { kuroda: 'shock' }, text: '……<em>あいつら</em>の、名だ。' },
  { who: KURODA, text: 'なぜ、<em>あなたが</em>持っている。' },
  { who: HIMURO, text: '……命令は、『<em>定刻に落とせ</em>』だった。' },
  { who: HIMURO, text: '<em>三分</em>、待った。それ以上は、待てなかった。' },
  { text: '遠い<em>吹雪の音</em>が、聞こえた気がした。' },
  { who: HIMURO, text: 'あと<em>何分</em>待てばよかったか。その計算だけが、終わらない。' },
  { who: 'hirata', face: { hirata: 'shock' }, text: 'じゃあ、防空壕の<em>三分</em>も……！' },
  { who: HIMURO, text: '……私の時計は、<em>一度も</em>遅れたことがない。' },
  { face: { kuroda: 'cry', hirata: 'base', hero: 'base' }, text: '軍曹の目から、<em>涙</em>がこぼれた。' },
  { who: KURODA, text: '三分……。<em>待ってくれた</em>のか。' },
  { who: HIMURO, text: '……<em>責めない</em>のか、軍曹。' },
  { who: KURODA, face: { kuroda: 'base' }, text: 'その名を、覚えているのは……<em>俺だけ</em>だと思っていた。' },
  { looks: { himuro: 'himuro_note' }, text: '大尉は手帳を開き、<em>三人の名</em>を読み上げた。' },
  { text: '軍曹が、一人ずつ、<em>同じ名</em>を呼んだ。' },
  { who: 'hirata', face: { hirata: 'cry' }, text: '……<em>全員、いる</em>ッス。' },
  { who: HIMURO, looks: { himuro: 'himuro_watch' }, face: { hero: 'smirk' }, text: '……撤収の定刻を、<em>三分</em>過ぎた。' },
  { who: KURODA, looks: { himuro: 'himuro' }, face: { kuroda: 'smirk', himuro: 'smirk', hirata: 'smirk' }, text: '時計が、<em>遅れて</em>いるんでしょう。' },
];

export const MINUTES_SCENES = [
  {
    place: 'south',
    outcomeFlag: 'fifthMatch', // eventFlags に残した第5戦の結果で、会話を選ぶ
    pages: [
      { put: { hero: 'back', hirata: 'side', kuroda: 'facing', himuro: 'edge' }, looks: { himuro: 'himuro_watch' }, text: '試合終了。氷室大尉は、すぐに<em>時計</em>を見た。' },
    ],
    outcomes: Object.fromEntries(Object.entries(OPENINGS).map(([result, opening]) => [result, { pages: [...opening, ...REASON] }])),
    reward: { luck: 1, text: '<em>三分</em>の重さを、分かちあった！ ツキ +1' },
  },
];
