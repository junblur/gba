// 番外試合（180週。extra_matches.js）の、海王団との会話。遭遇（PIRATE_SCENES）、試合の直前（PIRATE_EVE_SCENES）、すぐあと（PIRATE_AFTER_SCENES）に1回ずつ起きる
// シャークは、海賊船を宇宙船と言い張る船長。船に酔いやすい。黒サソリ（scorpion_scenes.js）は、「海賊っぽい」という理由で雇われた客分
// 会話の黒サソリには、バットを持たせない。試合では、左手の鉤を外して打つ（作者の指定）。書き方は events.js の説明と同じ
const SHARK = 'shark';
const SCORPION = 'scorpion';
const TEIM = 'teim';

export const PIRATE_SCENES = [
  {
    place: 'pier', // 南方の桟橋。夕方
    pages: [
      { put: { hero: 'back', hirata: 'side', kuroda: 'facing' }, tank: 'offing', text: '南方の沖に、<em>黒い旗の船</em>が見えた。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', tank: 'dock', text: '<em>海賊船</em>ッス！！　<em>でかい</em>ッス！！' },
      { who: SHARK, put: { shark: 'edge' }, text: '……船ではない。<em>宇宙船</em>だ。' },
      { who: 'hero', text: '帆が、ありますけど。' },
      { who: SHARK, face: { shark: 'smirk' }, text: '……<em>星の風</em>を受ける。' },
      { who: 'hirata', face: { hirata: 'base' }, text: '底に、フジツボが付いてるッス。' },
      { who: SHARK, face: { shark: 'base' }, text: '……<em>隕石</em>だ。' },
      { who: 'kuroda', text: '……どこから来た。' },
      { who: SHARK, face: { shark: 'smirk' }, text: '海王星。海王団の、<em>シャーク</em>だ。' },
      { shakes: true, text: '<em>ざぶん</em>。小さな波で、桟橋が揺れた。' },
      { who: SHARK, face: { shark: 'shock' }, move: 'shiver', text: '…………<em>うっ</em>。' },
      { who: 'hero', face: { hero: 'smirk' }, text: '酔ってますよね？' },
      { who: SHARK, face: { shark: 'base' }, text: '……<em>重力</em>が、あるだけだ。' },
      { who: SHARK, face: { shark: 'smirk', hero: 'base' }, text: '四週、待つ。獲物は逃げん。……<em>野球</em>で来い。' },
    ],
    reward: { stamina: 30, marchesTo: 'south', until: 180, isLanded: true, face: { hero: 'kiai', hirata: 'kiai' }, text: '百八十週に、<em>海王団</em>と番外試合！<br>体力 +30' },
  },
];

const PROMISE = [
  { who: TEIM, put: { hirata: 'off', teim: 'meet', scorpion: 'mid' }, face: { teim: 'smirk' }, text: 'やあ、サソリ。<em>約束の試合</em>だね。' },
  { who: SCORPION, face: { scorpion: 'smirk' }, text: '言っただろ。<em>試合で会おうぜ</em>、ってな。' },
];
const STRANGER = [
  { who: 'hirata', put: { scorpion: 'mid' }, face: { hirata: 'shock' }, move: 'jump', text: 'だ、<em>誰ッスか</em>！？' },
  { who: SCORPION, face: { scorpion: 'smirk' }, text: '<em>黒サソリ</em>。西部の悪党だ。' },
];
// 話を終えたテイムは下がり、平田が戻る。put は、テイムがいるときだけ書く
const crew = (put) => [
  { who: 'hero', put, text: 'なぜ、ここに？' },
  { who: SCORPION, text: '俺、<em>海賊っぽい</em>だろ。' },
  { who: SHARK, text: '……海賊っぽい。<em>採用した</em>。' },
  { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '宇宙船じゃ、なかったんスか！' },
  { who: SHARK, text: '……<em>宇宙</em>海賊だ。' },
  { who: 'hero', text: 'あの綱は、何ですか。' },
  { who: SHARK, text: '……<em>綱</em>だ。' },
  { who: SCORPION, face: { scorpion: 'base' }, text: '<em>静索</em>だ。帆柱を支えてる。昨日、俺が張り直した。' },
  { who: 'hirata', move: 'jump', text: '<em>一番くわしい</em>ッス！！' },
  { who: SCORPION, face: { scorpion: 'smirk' }, text: '船底も磨いた。<em>フジツボ</em>だらけだったぜ。' },
  { who: SHARK, text: '……<em>隕石</em>だ。' },
  { who: 'hirata', face: { hirata: 'base' }, text: 'その鉤で、<em>どうやって打つ</em>んスか？' },
  { who: SCORPION, face: { scorpion: 'base' }, text: 'ああ、これか。……<em>外れる</em>ぜ。' },
  { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '<em>飾り</em>だったんスか！？' },
  // 試合は、船の甲板でする（park_traits.js の「揺レル甲板」）
  { who: SHARK, face: { shark: 'base' }, text: '話は終わりだ。……<em>甲板</em>へ上がれ。' },
  { who: 'hirata', move: 'jump', text: '<em>船の上</em>で、やるんスか！？' },
  { who: SHARK, face: { shark: 'kiai', hero: 'kiai' }, text: '……<em>宇宙船</em>の上だ。背びれが見えたら、<em>もう遅い</em>。' },
];

export const PIRATE_EVE_SCENES = [
  {
    place: 'pier_day', // 同じ桟橋の昼。すぐあとの試合の空に合わせる
    // 「果たし状」の3回目で、「次は、試合で会おうぜ」と言われたか
    outcomeOf: ({ eventCounts, team = [] }) => ((eventCounts?.[SCORPION] ?? 0) >= 3 && team.some(({ id }) => id === TEIM) ? 'promise' : 'stranger'),
    pages: [
      { who: SHARK, put: { hero: 'back', hirata: 'side', shark: 'edge' }, tank: 'ship', text: '……来たか。<em>待つのは、得意だ</em>。' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '今日は、<em>顔色</em>がいいッスね。' },
      { who: SHARK, face: { hirata: 'base' }, text: '……<em>凪</em>だからな。一人、客分がいる。' },
    ],
    outcomes: { promise: { pages: [...PROMISE, ...crew({ teim: 'off', hirata: 'side' })] }, stranger: { pages: [...STRANGER, ...crew({})] } },
    reward: { morale: 5, face: { hero: 'kiai', hirata: 'kiai' }, text: '<em>宇宙海賊</em>に、野球を挑む！ 士気 +5' },
  },
];

const OPENINGS = {
  win: [
    { who: SHARK, text: '……<em>食いつかれた</em>のは、こっちか。' },
    { who: 'hero', face: { hero: 'smirk' }, text: '待ちすぎ、でしたね。' },
  ],
  lose: [
    { who: SHARK, text: '……言ったはずだ。<em>もう、遅い</em>。' },
    { who: 'hero', face: { hero: 'cry' }, text: '背びれも、見えませんでした。' },
  ],
  draw: [
    { who: SHARK, text: '……<em>逃げ足</em>の速い獲物だ。' },
    { who: 'hero', text: '逃げてません。' },
  ],
};
const FAREWELL = [
  { who: SCORPION, face: { scorpion: 'smirk', hero: 'base' }, text: 'おい、船長。<em>顔が青い</em>ぜ。' },
  { who: SHARK, face: { shark: 'base' }, text: '……<em>海王星</em>の色だ。' },
  { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'それ、<em>船酔い</em>ッス！' },
  { who: SHARK, face: { shark: 'smirk', hirata: 'base' }, text: '……次は、<em>星の海</em>で会おう。' },
  { put: { shark: 'off', scorpion: 'off' }, tank: 'leave', text: '船は帆を上げ、ゆっくり<em>空ではなく沖へ</em>出ていった。' },
  { who: 'hirata', tank: 'gone', text: '……<em>飛ばない</em>ッスね。' },
  { who: 'kuroda', put: { kuroda: 'stand' }, text: '……<em>言うな</em>。' },
];

export const PIRATE_AFTER_SCENES = [
  {
    place: 'pier',
    outcomeFlag: 'pirateMatch', // eventFlags に残した番外試合の結果で、会話を選ぶ
    pages: [
      { put: { hero: 'back', hirata: 'side', scorpion: 'mid', shark: 'edge' }, face: { shark: 'shock' }, tank: 'ship', text: '試合が終わった。シャークは、<em>桟橋の杭</em>につかまっていた。' },
    ],
    outcomes: Object.fromEntries(Object.entries(OPENINGS).map(([result, opening]) => [result, { pages: [...opening, ...FAREWELL] }])),
    reward: { luck: 1, face: { hero: 'smirk', hirata: 'smirk' }, text: '<em>海の風</em>が、背中を押した！ ツキ +1' },
    bonusOn: 'win', // bonus は、勝ったときだけ、たまに付く
    bonus: { ability: 'omokaji', face: { hero: 'kiai' }, text: '舵の取り方が、体に染みついた。<br>「<em>面舵一杯</em>」を覚えた！' },
  },
];
