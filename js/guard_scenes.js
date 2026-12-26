// 第4戦（104週）の、近衛独立隊との会話「白手袋のわけ」。招待状（INVITE_SCENES）、試合の直前（GLOVE_SCENES）、すぐあと（BARE_SCENES）に1回ずつ起きる
// 黒田が白い封筒を好かず、少尉に頭を下げるわけは、ここでは明かさない（kuroda_scenes.js の3回目）
// 試合後の、はじめのやりとりだけ、試合の結果（win・lose・draw）で変わる。書き方は events.js の説明と同じ
const KURODA = 'kuroda';
const MIKAGE = 'mikage';

// どの戦線にいても届くので、場所のことは言わせない
export const INVITE_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', kuroda: 'stand' }, text: '任務の合間。<em>真っ白な封筒</em>が一通、届いた。' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'smirk' }, move: 'jump', text: '<em>司令本部</em>からッス！ 紙が、つるつるッス！' },
      { who: 'hirata', text: '『百年記念・御前試合に、<em>貴隊を招く</em>』……お呼ばれッスよ！' },
      { who: 'hero', text: '相手は、<em>近衛独立隊</em>。……儀仗兵か。' },
      { who: 'hirata', face: { hirata: 'base' }, text: 'ギジョウヘイ？ <em>強い</em>んスか？' },
      { who: 'hero', text: '式典で、<em>一糸乱れず</em>並ぶ隊だ。' },
      { who: 'hirata', face: { hirata: 'shock', hero: 'smirk' }, move: 'jump', text: '俺らがそろって並ぶの、<em>飯の時だけ</em>ッス！' },
      { face: { hero: 'base', hirata: 'base' }, text: '黒田軍曹だけが、封筒に<em>手を触れない</em>。' },
      { who: KURODA, text: '……<em>白い封筒</em>は、好かん。' },
      { who: 'hero', face: { hero: 'shock' }, text: '<em>軍曹</em>？' },
      { who: KURODA, face: { hero: 'base' }, text: '……いや。試合までに、<em>靴を磨いておけ</em>。' },
    ],
    reward: { morale: 5, face: { hero: 'kiai', hirata: 'kiai' }, text: '<em>晴れの舞台</em>が決まった！ 士気 +5' },
  },
];

export const GLOVE_SCENES = [
  {
    place: 'hq',
    pages: [
      { put: { hero: 'back', hirata: 'side', kuroda: 'facing' }, text: '百年記念の朝。<em>司令本部</em>の庭には、塵ひとつない。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'じゃ、砂利まで<em>整列</em>してるッス……！' },
      { put: { mikage: 'edge' }, text: '<em>ザッ、ザッ、ザッ</em>。足音をひとつにして、近衛独立隊が現れた。' },
      { who: MIKAGE, face: { hirata: 'base' }, text: '少尉の<em>御影</em>だ。補給隊の諸君、遠路ご苦労であった。' },
      { who: 'hero', face: { hero: 'smirk' }, text: '<em>第一補給隊</em>です。今日は、よろしくお願いします。' },
      { face: { hero: 'shock' }, text: '差し出した手を、少尉は<em>握らなかった</em>。' },
      { who: MIKAGE, text: 'すまぬ。この手袋では、<em>握らぬ</em>ことにしている。' },
      { face: { hero: 'base' }, text: '<em>染みひとつない</em>、真っ白な手袋だった。' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '俺らの手が、<em>汚い</em>って言うんスか！' },
      { who: MIKAGE, text: '……<em>そうではない</em>。' },
      { who: 'hirata', text: '真っ白ッス！ <em>前線を知らない</em>手ッス！' },
      { who: KURODA, face: { kuroda: 'kiai', hirata: 'shock' }, text: '平田。<em>よせ</em>。' },
      { face: { kuroda: 'base', hirata: 'base' }, text: '軍曹は、白い手袋を<em>じっと</em>見ていた。' },
      { who: MIKAGE, face: { mikage: 'kiai' }, text: 'かまわぬ。……ただし、<em>手心は加えぬ</em>。' },
      { who: 'hero', face: { hero: 'kiai' }, text: '望むところです。こちらは、<em>泥だらけ</em>で行きます。' },
    ],
    reward: { morale: 5, face: { hirata: 'kiai' }, text: '<em>泥の意地</em>を見せてやれ！ 士気 +5' },
  },
];

const OPENINGS = {
  win: [
    { who: MIKAGE, text: '……<em>見事</em>だ。補給隊とは、かくも強いか。' },
    { who: 'hero', face: { hero: 'smirk' }, text: '泥は、<em>粘る</em>んです。' },
  ],
  lose: [
    { who: MIKAGE, face: { mikage: 'smirk' }, text: '礼を言う。<em>よい試合</em>であった。' },
    { who: 'hero', face: { hero: 'cry' }, text: '隙が、<em>どこにも</em>ありませんでした。' },
  ],
  draw: [
    { who: MIKAGE, face: { mikage: 'smirk' }, text: '決着は、つかぬか。……<em>それもよい</em>。' },
    { who: 'hero', face: { hero: 'smirk' }, text: '続きは、<em>次の百年</em>で。' },
  ],
};

const REASON = [
  { who: 'hirata', face: { hero: 'base', mikage: 'base', hirata: 'base' }, text: 'でも……<em>握手</em>は、しないんスよね。' },
  { who: MIKAGE, text: '……話しておこう。儀仗兵には、<em>もう一つ</em>役目がある。' },
  { who: MIKAGE, text: '帰れなかった者を、<em>家族の元</em>へ届ける。白木の箱でな。' },
  { face: { hero: 'shock', hirata: 'shock', saeki: 'shock' }, text: 'あたりの音が、<em>消えた</em>。' },
  { who: MIKAGE, face: { hero: 'base', saeki: 'base' }, text: 'この手袋は、<em>そのためのもの</em>だ。汚すわけにはいかぬ。' },
  { who: 'hirata', face: { hirata: 'cry' }, text: '俺……<em>ひどいこと</em>、言ったッス。' },
  { who: MIKAGE, text: '……軽いのだ。どの箱も。<em>軽すぎる</em>。' },
  { text: '佐伯が、胸の<em>写真</em>を押さえた。' },
  { who: 'saeki', text: 'ご家族は、少尉殿に……<em>何と</em>？' },
  { who: MIKAGE, text: '『ご苦労さまでした』と。……<em>私に</em>、頭を下げるのだ。' },
  { put: { saeki: 'off', kuroda: 'side' }, text: '黒田軍曹が進み出て、<em>深く</em>頭を下げた。' },
  { who: KURODA, text: '……<em>お役目</em>、ご苦労さまです。' },
  { who: MIKAGE, face: { mikage: 'shock' }, text: '軍曹。……君も、<em>誰かを</em>？' },
  { face: { mikage: 'base' }, text: '軍曹は、<em>答えなかった</em>。' },
  { put: { kuroda: 'off', hero: 'near', hirata: 'edge', mikage: 'near' }, looks: { mikage: 'mikage_bare' }, text: '少尉は、ゆっくりと<em>手袋を外した</em>。' },
  { who: MIKAGE, face: { mikage: 'smirk' }, text: '生きている者とは、<em>素手</em>で握ろう。' },
  { who: 'hero', face: { hero: 'smirk' }, text: '……<em>温かい</em>手ですね。' },
  { who: MIKAGE, face: { mikage: 'kiai' }, text: '諸君の箱は、<em>運ばぬ</em>。よいな。' },
  { who: 'hero', face: { hero: 'kiai' }, text: 'はい。<em>自分の足</em>で、帰ります。' },
  { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'お、俺も！ 先に<em>手、洗ってくる</em>ッス！' },
  { who: MIKAGE, face: { mikage: 'smirk', hero: 'smirk' }, text: 'ふ。……<em>そのまま</em>でよい。' },
];

export const BARE_SCENES = [
  {
    place: 'hq',
    outcomeFlag: 'fourthMatch', // eventFlags に残した第4戦の結果で、会話を選ぶ
    pages: [
      { put: { hero: 'back', saeki: 'side', hirata: 'mid', mikage: 'edge' }, text: '試合終了。近衛の礼は、<em>寸分の狂い</em>もない。' },
    ],
    outcomes: Object.fromEntries(Object.entries(OPENINGS).map(([result, opening]) => [result, { pages: [...opening, ...REASON] }])),
    reward: { luck: 1, face: { hero: 'smirk', hirata: 'smirk', mikage: 'smirk' }, text: '<em>素手の握手</em>を交わした！ ツキ +1' },
  },
];
