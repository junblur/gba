// 「春に届いた冬服」の会話。北方への転戦命令（MARCH_SCENES）、第2戦の直前（SNOW_SCENES）、すぐあと（THAW_SCENES）に1回ずつ起きる
// 黒田が最後尾を歩くわけ（kuroda_scenes.js の3回目）の伏線。ここでは「三人」のことは明かさない
// 試合後の、はじめのやりとりだけ、試合の結果（win・lose・draw）で変わる。書き方は events.js の説明と同じ
const KURODA = 'kuroda';
const YUKIMURA = 'yukimura';

// もう北方にいるときにも通じるように、「移る」とは言わせない
export const MARCH_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: { hero: 'back', kuroda: 'mid', saeki: 'edge' }, text: '補給基地で、<em>荷造り</em>をしていた時だ。' },
      { who: 'hirata', put: { hirata: 'side' }, face: { hirata: 'shock' }, move: 'jump', text: '大変ッス！ <em>転戦命令</em>ッス！' },
      { who: 'hirata', face: { hirata: 'base' }, text: '次の任地は<em>北方</em>。四十週に、御前試合ッス！' },
      { who: 'hirata', text: '相手は……<em>北嶺守備隊</em>ッスね。' },
      { face: { saeki: 'shock' }, text: '黒田軍曹の<em>手</em>が、止まった。' },
      { who: 'hero', text: '佐伯、<em>どうした</em>？' },
      { who: 'saeki', face: { saeki: 'base' }, text: '……いや。<em>何でもない</em>。' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '雪ッスよ、雪！ <em>雪合戦</em>もできるッス！' },
      { who: KURODA, face: { kuroda: 'kiai', hirata: 'shock' }, move: 'jump', text: '浮かれるな。<em>一人残らず</em>、冬支度だ。' },
      { who: KURODA, face: { kuroda: 'base' }, text: '手袋も、毛布もだ。<em>数は</em>、俺が見る。' },
      { face: { hirata: 'base' }, text: 'その声は、いつもより<em>低かった</em>。' },
    ],
    reward: { stamina: 30, marchesTo: 'north', face: { hero: 'kiai', hirata: 'kiai' }, text: '<em>冬支度</em>を整え、北方へ！ 体力 +30' },
  },
];

export const SNOW_SCENES = [
  {
    place: 'north',
    pages: [
      { put: { hero: 'back', hirata: 'side', kuroda: 'facing' }, text: '駐屯地対抗戦の朝。雪山を登り、<em>北嶺守備隊</em>の陣地に着いた。' },
      { text: '<em>吐く息</em>が白い。まつ毛まで凍る。' },
      { who: 'hirata', face: { hirata: 'cry' }, move: 'shiver', text: 'さ、<em>寒い</em>ッス！ 鼻水が凍ったッス！' },
      { who: 'hero', move: 'shiver', text: '軍曹、<em>手袋</em>が役に立ちました。' },
      { who: KURODA, face: { hirata: 'base' }, text: '指を<em>動かして</em>おけ。止めると、凍る。' },
      { who: YUKIMURA, put: { yukimura: 'edge' }, text: '……<em>雪村</em>。北嶺守備隊、曹長だ。' },
      { who: KURODA, text: '……<em>黒田</em>。第一補給隊、軍曹です。' },
      { text: '二人とも、<em>それきり</em>黙ってしまった。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'か、会話が、<em>もう終わった</em>ッス！' },
      { who: 'hero', text: '<em>第一補給隊</em>です。今日は、よろしくお願いします。' },
      { who: YUKIMURA, text: '補給隊、か。……一昨年の冬服は、<em>春に</em>届いた。' },
      { face: { hero: 'shock' }, text: 'あたりの空気が、<em>凍りついた</em>。' },
      { who: KURODA, text: '運んだのは、俺です。……<em>言い訳</em>は、しません。' },
      { who: 'hero', text: '<em>軍曹</em>……。' },
      { who: YUKIMURA, text: '……<em>待つこと</em>なら、我々は負けん。' },
      { who: YUKIMURA, face: { yukimura: 'kiai', hero: 'base', hirata: 'base' }, move: 'jump', text: '続きは、<em>野球</em>で聞こう。' },
      { who: KURODA, face: { kuroda: 'kiai', hero: 'kiai' }, text: '……<em>望むところ</em>です。' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: 'この二人、<em>気が合いそう</em>ッスね。' },
    ],
    reward: { morale: 5, face: { hirata: 'kiai' }, text: '<em>負けられない</em>一戦だ！ 士気 +5' },
  },
];

const OPENINGS = {
  win: [
    { who: YUKIMURA, text: '……<em>見事だ</em>。待っても、隙がない。' },
    { who: 'hero', face: { hero: 'smirk' }, text: '守りが堅くて、こちらも<em>必死</em>でした。' },
  ],
  lose: [
    { who: YUKIMURA, text: '<em>待った甲斐</em>があった。いい試合だ。' },
    { who: 'hero', face: { hero: 'cry' }, text: 'あの守りは、<em>崩せません</em>でした。' },
  ],
  draw: [
    { who: YUKIMURA, text: '……決着は、<em>次の冬まで</em>待つか。' },
    { who: 'hero', face: { hero: 'smirk' }, text: '<em>気の長い</em>話ですね。' },
  ],
};

const THANKS = [
  { who: 'saeki', face: { hero: 'base' }, text: '曹長殿。あの冬、軍曹は<em>吹雪の先頭</em>を歩いて……。' },
  { who: KURODA, text: '佐伯。<em>余計なこと</em>を言うな。' },
  { text: '雪村曹長は、黙って荷をほどいた。中には、<em>つぎはぎの冬服</em>。' },
  { who: 'hero', face: { hero: 'shock' }, text: 'それは、<em>あの時</em>の……？' },
  { who: YUKIMURA, text: '春に届いた服だ。<em>次の冬</em>、うちの隊を生かした。' },
  { who: YUKIMURA, text: '一人も、<em>欠けて</em>おらん。' },
  { who: KURODA, face: { kuroda: 'shock' }, text: '……<em>全員</em>、ですか。' },
  { face: { kuroda: 'base', hero: 'base' }, text: '軍曹は、しばらく<em>何も</em>言わなかった。' },
  { who: YUKIMURA, text: '礼が、遅くなった。……<em>待たせた</em>な。' },
  { who: KURODA, face: { kuroda: 'smirk', saeki: 'smirk' }, text: '……<em>待つこと</em>なら、俺も負けません。' },
  { who: YUKIMURA, face: { yukimura: 'smirk' }, text: 'ふ。……次の冬服は、<em>冬に</em>頼む。' },
  { who: KURODA, face: { kuroda: 'kiai' }, move: 'jump', text: '<em>必ず</em>。' },
];

export const THAW_SCENES = [
  {
    place: 'north',
    outcomeFlag: 'secondMatch', // eventFlags に残した第2戦の結果で、会話を選ぶ
    pages: [
      { put: { hero: 'back', saeki: 'side', kuroda: 'facing', yukimura: 'edge' }, text: '試合終了。両隊が、<em>深々と</em>礼をした。' },
      { text: '<em>汗</em>が、もう凍りはじめている。' },
    ],
    outcomes: Object.fromEntries(Object.entries(OPENINGS).map(([result, opening]) => [result, { pages: [...opening, ...THANKS] }])),
    reward: { luck: 1, face: { hero: 'smirk', kuroda: 'smirk' }, text: '<em>冬の約束</em>を交わした！ ツキ +1' },
  },
];
