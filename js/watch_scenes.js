// 「雪の夜の見張り」の会話。北方にいるあいだだけ、何度でも起きる。書き方は events.js の説明と同じ
// 出だしは、いつも黒田の「二人一組だ」。組む相手がわかっても、良い夜か悪い夜かは、最後までわからない
// 良い夜と悪い夜は4つずつ。平田とテイムは、両方に1回ずつ出るので、はじめの3ページを同じにする
const EVERY_NIGHT = { weeks: { from: 1, to: 200 }, place: 'north_night' };
const ORDER = { who: 'kuroda', put: { hero: 'stand', kuroda: 'near' }, text: '今夜の見張りは、<em>二人一組</em>だ。……凍えるなよ。' };

const HIRATA_OPENING = [
  ORDER,
  { who: 'hirata', put: { kuroda: 'off', hirata: 'near' }, face: { hirata: 'smirk' }, move: 'jump', text: '相棒の出番ッスね！ <em>朝まで</em>よろしくッス！' },
  { who: 'hero', put: { hirata: 'meet' }, face: { hirata: 'cry' }, move: 'shiver', text: '見張り小屋の中まで、<em>風</em>が入ってくるな……。' },
];
const TEIM_OPENING = [
  ORDER,
  { who: 'teim', put: { kuroda: 'off', teim: 'stand' }, face: { teim: 'smirk' }, text: 'やあ、<em>いい夜</em>だね。' },
  { who: 'hero', face: { hero: 'cry' }, move: 'shiver', text: '……<em>どこが</em>だ。凍えそうだ。' },
];

const GOOD_NIGHTS = [
  {
    pages: [
      ORDER,
      { who: 'saeki', put: { kuroda: 'off', saeki: 'stand' }, text: 'よろしく。……<em>手袋</em>、穴があいてるぞ。' },
      { who: 'hero', face: { hero: 'cry' }, move: 'shiver', text: '指の<em>感覚</em>が、もうありません……。' },
      { who: 'saeki', put: { saeki: 'near' }, text: 'これを、<em>懐</em>に入れておくといい。' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '<em>温かい</em>！ なんですか、これ？' },
      { who: 'saeki', face: { saeki: 'smirk' }, text: '焼いた石を、布でくるんだんだ。<em>娘</em>の布団にも、よく入れた。' },
      { who: 'hero', face: { hero: 'base' }, text: 'でも、佐伯さんの分は……。' },
      { who: 'saeki', put: { saeki: 'stand' }, text: '俺は、もう温まった。<em>大丈夫</em>だ。' },
    ],
    reward: { stamina: 10, face: { hero: 'smirk', saeki: 'smirk' }, text: '佐伯の<em>焼き石</em>で、朝まで温かかった！ 体力 +10' },
  },
  {
    pages: [
      ORDER,
      { who: 'gaspar', put: { kuroda: 'off', gaspar: 'stand' }, text: 'ワタシ、<em>ウラ</em>、ミテキマス。' },
      { put: { gaspar: 'off' }, text: '一人になると、山のほうから<em>声</em>が聞こえてきた。' },
      { text: '『<em>オオーーー……ン</em>』' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '<em>狼</em>だ！ ……近づいてくる！' },
      { text: '『オオーーン。……<em>ネンネ シナ</em>……』' },
      { who: 'hero', face: { hero: 'base' }, text: '……<em>ねんね</em>？' },
      { who: 'gaspar', put: { gaspar: 'near' }, face: { gaspar: 'smirk' }, move: 'jump', text: 'コレ、フルサトノ <em>コモリウタ</em>。' },
      { who: 'hero', face: { hero: 'smirk' }, text: '寝かせてどうする。……<em>もう一回</em>、頼む。' },
    ],
    reward: { morale: 5, face: { hero: 'smirk', gaspar: 'smirk' }, text: 'ガスパルの<em>子守唄</em>で、温まった！ 士気 +5' },
  },
  {
    pages: [
      ...HIRATA_OPENING,
      { who: 'hirata', face: { hirata: 'kiai' }, text: 'こういう時は、<em>押しくらまんじゅう</em>ッス！' },
      { who: 'hero', face: { hero: 'shock' }, text: '……<em>二人</em>でか？' },
      { who: 'hirata', put: { hero: 'near', hirata: 'near' }, move: 'jump', text: '<em>押されて泣くな</em>ッス！ それっ！' },
      { who: 'hero', face: { hero: 'kiai' }, move: 'jump', text: 'なんの！ 押されて、<em>泣くな</em>！' },
      { put: { hero: 'stand', hirata: 'meet' }, face: { hero: 'shock', hirata: 'shock' }, text: '夢中で押し合ううちに、空が<em>明るく</em>なっていた。' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '汗かいたッス！ ……<em>どっちの勝ち</em>ッスか？' },
    ],
    reward: { stamina: 5, luck: 1, face: { hero: 'smirk', hirata: 'smirk' }, text: '<em>ぽかぽか</em>で朝を迎えた！ 体力 +5 ツキ +1' },
  },
  {
    pages: [
      ...TEIM_OPENING,
      { who: 'teim', put: { teim: 'duel' }, face: { teim: 'base' }, text: '風よけは、こっち。火は、<em>低く小さく</em>。……ほら、できた。' },
      { who: 'hero', face: { hero: 'shock' }, text: 'ずいぶん、<em>手慣れてる</em>な。' },
      { who: 'teim', put: { teim: 'stand' }, face: { teim: 'smirk' }, text: '牛を<em>三百頭</em>、一人で見張ったこともあるからね。' },
      { who: 'teim', face: { hero: 'base' }, text: '熱い<em>コーヒー</em>だ。荒野の夜番は、これがないと始まらない。' },
      { who: 'hero', face: { hero: 'smirk' }, text: '……<em>苦い</em>。でも、温まる。' },
      { who: 'teim', text: 'それに、今夜は<em>君</em>がいる。牛は、返事をしてくれないからね。' },
    ],
    reward: { stamina: 5, morale: 5, face: { hero: 'smirk', teim: 'smirk' }, text: '<em>荒野の夜番</em>の技に助けられた！ 体力 +5 士気 +5' },
  },
];

const BAD_NIGHTS = [
  {
    pages: [
      ...HIRATA_OPENING,
      { who: 'hirata', face: { hirata: 'shock' }, text: 'は……<em>はっ</em>……。' },
      { who: 'hero', face: { hero: 'shock' }, text: '待て、平田。<em>静かに</em>……。' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '<em>はーーっくしょいッス！！</em>' },
      { face: { hirata: 'base' }, text: '<em>ミシッ</em>。……頭の上で、いやな音がした。' },
      { put: { hero: 'back', hirata: 'near' }, face: { hero: 'cry', hirata: 'cry' }, text: '<em>どさどさどさっ！</em> 屋根の雪が、全部落ちてきた。' },
      { who: 'hirata', move: 'shiver', text: 'お、<em>おだいじに</em>ッス……。' },
      { who: 'hero', move: 'shiver', text: 'それは、<em>俺のせりふ</em>だ……。' },
    ],
    reward: { stamina: -5, face: { hero: 'cry', hirata: 'cry' }, text: '朝まで、<em>雪かき</em>をした。体力 -5' },
  },
  {
    pages: [
      ORDER,
      { who: 'unique_pitcher', put: { kuroda: 'off', unique_pitcher: 'stand' }, face: { unique_pitcher: 'smirk' }, text: '二人で立つより、<em>交代</em>で休みましょう。一時間ずつです。' },
      { who: 'hero', text: 'なるほど。じゃあ、<em>先に</em>休んでいいぞ。' },
      { who: 'unique_pitcher', text: 'では、お言葉に甘えて。……<em>必ず</em>、起きますので。' },
      { put: { unique_pitcher: 'off' }, text: '一時間。二時間。……<em>三時間</em>。' },
      { who: 'hero', face: { hero: 'cry' }, move: 'shiver', text: '泉水。……<em>泉水っ</em>。交代だ……！' },
      { text: '返ってくるのは、<em>気持ちよさそうな寝息</em>だけだった。' },
      { who: 'unique_pitcher', put: { unique_pitcher: 'stand' }, face: { unique_pitcher: 'shock' }, text: '……おや。もう、<em>朝</em>ですか。' },
      { who: 'hero', face: { hero: 'kiai' }, move: 'jump', text: '<em>もう朝だ！</em>' },
    ],
    reward: { stamina: -10, face: { hero: 'cry', unique_pitcher: 'smirk' }, text: '一人で、<em>朝まで</em>立っていた。体力 -10' },
  },
  {
    pages: [
      ORDER,
      { who: 'unique_shortstop', put: { kuroda: 'off', unique_shortstop: 'stand' }, face: { unique_shortstop: 'smirk' }, text: '火の番は、<em>任せるっす</em>！' },
      { who: 'hero', text: '少し、<em>火が弱い</em>な。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'kiai' }, move: 'jump', text: 'まとめて、<em>ドーンと</em>足すっすよ！' },
      { text: '湿った薪が、山のように積まれた。……<em>シュウウ</em>。' },
      { who: 'hero', face: { hero: 'shock' }, text: '……<em>消えた</em>な。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'shock' }, text: '何言ってんすか！ これは、火が<em>休んでる</em>だけっすよ！' },
      { who: 'hero', face: { hero: 'cry' }, move: 'shiver', text: '……<em>冷や汗</em>が、凍ってるぞ。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'cry' }, move: 'shiver', text: '……<em>すんません</em>っす。' },
    ],
    reward: { stamina: -5, morale: -3, face: { hero: 'cry', unique_shortstop: 'cry' }, text: '<em>火のない夜</em>を過ごした。体力 -5 士気 -3' },
  },
  {
    pages: [
      ...TEIM_OPENING,
      { who: 'teim', put: { teim: 'duel' }, face: { teim: 'base', hero: 'shock' }, text: 'しっ。……吹雪の向こうに、<em>誰か</em>いる。' },
      { who: 'teim', face: { teim: 'smirk' }, text: '僕に任せて。<em>暴れ牛</em>でも、外したことはないんだ。' },
      { who: 'teim', face: { teim: 'kiai' }, move: 'jump', text: '<em>そらっ！</em>' },
      { text: '投げ縄が、うなりを上げて飛んだ。……<em>手応え</em>あり。' },
      { who: 'kuroda', put: { kuroda: 'stand' }, face: { teim: 'shock' }, text: '……<em>ほどけ</em>。' },
      { who: 'hero', move: 'jump', text: '<em>軍曹！？</em>' },
      { who: 'teim', face: { teim: 'smirk' }, text: 'やあ、軍曹。……<em>いい夜</em>だね。' },
      { who: 'kuroda', face: { kuroda: 'kiai', hero: 'cry' }, text: '見回りだ。……二人とも、<em>朝まで</em>立て。' },
    ],
    reward: { morale: -5, face: { hero: 'cry', teim: 'shock' }, text: '軍曹に、<em>こってり</em>しぼられた。士気 -5' },
  },
];

export const WATCH_SCENES = [...GOOD_NIGHTS, ...BAD_NIGHTS].map((scene) => ({ ...EVERY_NIGHT, ...scene }));
