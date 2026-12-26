// 鬼哭島にいるあいだの話。「島の夜」（何度でも）・「肝試し」（九つの棚の1回目と2回目の間）・「十個目の棚」（九つの棚の3回目のあと）
// 書き方は events.js の説明と同じ。哭き声の正体は「九つの棚」の2回目で明かすので、肝試しでは言わない
const PITCHER = 'unique_pitcher';
const SHORTSTOP = 'unique_shortstop';
const KURODA = 'kuroda';

// 島の夜。出だしはいつも同じで、良い話か悪い話かは最後までわからない
const OPENING = [
  { put: { hero: 'stand', hirata: 'near' }, text: '島の夜。小屋の外で、<em>何かが動いた</em>。' },
  { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'い、今の、<em>見た</em>ッスか……？' },
  { who: 'hero', face: { hero: 'kiai' }, text: '……<em>行ってみよう</em>。' },
];

const NIGHTS = [
  { // ヤシガニ
    pages: [
      { face: { hero: 'shock' }, gift: 'crab', text: '草むらから、<em>大きなハサミ</em>が出てきた。' },
      { who: 'hirata', face: { hirata: 'smirk' }, move: 'jump', text: 'でかい<em>カニ</em>ッス！ 晩飯ッス！' },
      { who: 'hirata', face: { hirata: 'cry' }, move: 'shiver', text: '痛い痛い！ <em>つかまってるのは自分</em>ッス！' },
      { who: 'gaspar', put: { gaspar: 'stand' }, face: { gaspar: 'smirk', hirata: 'shock' }, text: 'ワタシ、<em>ツカマエタ</em>。' },
    ],
    reward: { food: 10, gift: null, face: { hero: 'smirk', hirata: 'smirk' }, text: '<em>ヤシガニ鍋</em>になった！ 食糧 +10' },
  },
  { // 光る浜
    pages: [
      { face: { hero: 'shock', hirata: 'shock' }, text: '浜に出ると、<em>波が青く</em>光っていた。' },
      { who: 'hirata', face: { hirata: 'base' }, text: '海に、<em>星が落ちた</em>みたいッス……。' },
      { who: 'saeki', put: { saeki: 'stand' }, face: { hero: 'base' }, text: '……<em>娘にも</em>、見せたいな。' },
      { who: 'hero', face: { hero: 'smirk', saeki: 'smirk' }, text: '<em>帰ったら</em>、話してあげてください。' },
    ],
    reward: { morale: 5, face: { hirata: 'smirk' }, text: '三人で、<em>波を見ていた</em>。士気 +5' },
  },
  { // わき水
    pages: [
      { face: { hero: 'shock' }, text: '岩かげに、<em>人の影</em>がしゃがんでいた。' },
      { who: 'hirata', move: 'shiver', text: 'で、出たッス……！ <em>水音</em>までするッス……！' },
      { who: PITCHER, put: { [PITCHER]: 'drink' }, text: 'おや。<em>冷たくて、うまい</em>ですよ。' },
      { who: 'hirata', face: { hirata: 'smirk', hero: 'smirk' }, move: 'jump', text: 'わ、<em>わき水</em>ッスか！ 自分にもくださいッス！' },
    ],
    reward: { stamina: 10, face: { [PITCHER]: 'smirk' }, text: '腹いっぱい、<em>水を飲んだ</em>。体力 +10' },
  },
  { // 盗み食い
    pages: [
      { face: { hero: 'shock' }, gift: 'monkey', text: '<em>サル</em>が、握り飯を抱えていた。' },
      { who: SHORTSTOP, put: { [SHORTSTOP]: 'stand' }, face: { [SHORTSTOP]: 'kiai' }, move: 'jump', text: 'こら！ <em>返せっす！</em>' },
      { who: 'hirata', face: { hirata: 'cry' }, text: 'それ、<em>明日の朝飯</em>ッス！' },
      { face: { [SHORTSTOP]: 'shock' }, text: 'サルは木に登り、<em>種を投げてきた</em>。' },
      { who: SHORTSTOP, face: { [SHORTSTOP]: 'cry' }, text: '……<em>いい肩</em>、してるっすね。' },
    ],
    reward: { food: -5, gift: null, face: { hero: 'cry' }, text: '残ったのは、<em>種だけ</em>……。食糧 -5' },
  },
  { // 何もいない
    pages: [
      { text: '木のかげで、<em>黒いもの</em>が、ゆらゆら揺れている。' },
      { who: 'hirata', text: '動いたら、<em>やられる</em>ッス。朝まで、にらむッス……。' },
      { face: { hero: 'shock' }, text: '空が白み、よく見ると、<em>ただの木の影</em>だった。' },
      { who: KURODA, put: { kuroda: 'stand' }, face: { hirata: 'cry', hero: 'cry' }, text: '……<em>寝ろ</em>。' },
    ],
    reward: { stamina: -5, text: '一晩、<em>木とにらみ合った</em>……。体力 -5' },
  },
];

export const ISLE_NIGHT_SCENES = NIGHTS.map(({ pages, ...night }) => ({ weeks: { from: 1, to: 200 }, ...night, pages: [...OPENING, ...pages] }));

// 肝試し
export const DARE_SCENES = [
  {
    pages: [
      { who: 'hirata', put: { hero: 'back', [PITCHER]: 'side', hirata: 'mid', [SHORTSTOP]: 'edge' }, face: { hirata: 'cry' }, text: 'この島、夜になると<em>哭く</em>ッスよ……。' },
      { who: SHORTSTOP, face: { [SHORTSTOP]: 'kiai' }, text: '何言ってんすか！ <em>怖くなんか</em>ないっすよ！' },
      { who: PITCHER, face: { [PITCHER]: 'smirk' }, text: 'では、奥の小屋まで<em>一人ずつ</em>、行きましょうか。' },
      { who: SHORTSTOP, face: { [SHORTSTOP]: 'shock' }, text: '……<em>平田が先</em>っす。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'なんで<em>自分</em>ッスか！？' },
      { put: { [SHORTSTOP]: 'off', [PITCHER]: 'off', hirata: 'side' }, face: { hirata: 'cry' }, text: '結局、二人で行った。暗い小屋から、<em>低いうなり声</em>がする。' },
      { who: 'hirata', face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: '<em>で、出たッスーー！！</em>' },
      { who: 'gaspar', put: { gaspar: 'edge' }, text: '……ウタ、<em>ウルサカッタ</em>カ？' },
      { who: 'hero', face: { hero: 'smirk' }, text: '<em>ガスパルの子守唄</em>か！' },
      { who: SHORTSTOP, put: { [SHORTSTOP]: 'between' }, face: { [SHORTSTOP]: 'smirk', hirata: 'smirk', gaspar: 'smirk' }, text: 'ほら、<em>言ったとおり</em>っすよ！' },
      { face: { hero: 'shock', hirata: 'shock', gaspar: 'base', [SHORTSTOP]: 'shock' }, text: '全員で笑った。その時、遠くで、<em>もう一つの声</em>が哭いた。' },
      { who: 'hirata', move: 'shiver', text: '……ガスパルさん、<em>今の</em>は？' },
      { who: 'gaspar', face: { gaspar: 'shock' }, text: 'ワタシ、<em>ウタッテナイ</em>。' },
    ],
    reward: { morale: 5, stamina: -5, face: { hero: 'cry', hirata: 'cry', [SHORTSTOP]: 'cry' }, text: '全員、<em>固まって寝た</em>。士気 +5 体力 -5' },
  },
];

// 十個目の棚
export const SHELF_SCENES = [
  {
    pages: [
      { who: 'hirata', put: { hero: 'back', hirata: 'side', kuroda: 'mid', saeki: 'edge' }, face: { hirata: 'smirk' }, text: '九つの棚のとなりに、<em>もう一つ</em>作ったッス！' },
      { who: 'hero', text: '名札は……<em>『第一補給隊』</em>か。' },
      { who: KURODA, text: '<em>何を</em>置く。' },
      { who: 'hirata', gift: 'onigiri', move: 'jump', text: '自分は、<em>握り飯</em>ッス！' },
      { who: 'saeki', text: 'それは……<em>腐る</em>ぞ。' },
      { who: 'hirata', face: { hirata: 'shock' }, gift: null, text: 'じゃあ、<em>今食べる</em>ッス！' },
      { face: { hirata: 'base' }, gift: 'kikoku_ball_good', text: '主人公は、使い古した<em>球を一つ</em>、棚に置いた。' },
      { who: 'hero', text: '次に来た人が、<em>寂しくない</em>ように。' },
      { who: 'saeki', face: { saeki: 'smirk' }, text: '……<em>いい棚</em>だ。' },
      { who: KURODA, face: { kuroda: 'base' }, text: '……<em>取りに戻るな</em>よ。' },
      { who: 'hero', face: { hero: 'kiai' }, text: 'はい。……<em>全員で、帰りますから</em>。' },
    ],
    reward: { morale: 10, luck: 1, gift: 'kikoku_ball_good', face: { hero: 'smirk', hirata: 'smirk', kuroda: 'smirk' }, text: '棚に、<em>球</em>が残った。士気 +10 ツキ +1' },
  },
];
