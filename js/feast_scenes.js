// 「同じ釜の飯」の会話。第1戦のすぐあとに1回だけ起き、早瀬の着任（events.js の TRADE_SCENES）へつながる
// はじめのやりとりだけ、試合の結果（win・lose・draw）で変わる。書き方は events.js の説明と同じ
const OPENINGS = {
  win: [
    { who: 'hayase', face: { hayase: 'smirk' }, text: '<em>完敗</em>であります！ でも、清々しい！' },
    { who: 'hirata', face: { hirata: 'smirk' }, text: 'いい勝負だったッス！ 足、<em>本当に速い</em>ッスねえ。' },
  ],
  lose: [
    { who: 'hayase', face: { hayase: 'smirk' }, text: '足では負けないと、<em>申しました</em>！' },
    { who: 'hirata', face: { hirata: 'cry' }, text: 'くやしいッス！ 次は<em>絶対</em>勝つッス！' },
  ],
  draw: [
    { who: 'hayase', face: { hayase: 'smirk' }, text: '<em>決着つかず</em>！ 続きは、いつかまた！' },
    { who: 'hirata', face: { hirata: 'cry' }, text: 'もう走れないッス……。<em>引き分け</em>で助かったッス。' },
  ],
};

const SUPPER = [
  { face: { hayase: 'shock', hirata: 'base' }, text: 'その時、<em>早瀬の腹</em>が、盛大に鳴った。' },
  { who: 'hayase', text: 'し、失礼を！ 米は届いたのに、<em>炊ける者</em>がおらず……。' },
  { who: 'recruit', put: { hirata: 'back', hayase: 'near', recruit: 'edge' }, face: { recruit: 'kiai' }, move: 'jump', text: 'なら、俺が炊きます！ <em>飯炊き</em>だけは自信があります！' },
  { face: { hayase: 'base', recruit: 'base' }, text: '湯気の立つ釜を囲み、<em>両隊みんな</em>で握り飯をほおばった。' },
  { who: 'hayase', face: { hayase: 'cry' }, move: 'jump', text: '<em>うまい</em>！ 同じ米とは、思えません！' },
  { who: 'recruit', face: { recruit: 'smirk' }, text: 'はは。うちじゃ、<em>誰も</em>ほめてくれないのに。' },
  { who: 'hirata', face: { hirata: 'shock' }, text: '毎日うまいから、<em>言い忘れてた</em>ッス！' },
  { who: 'hayase', face: { hayase: 'base', hirata: 'base' }, text: '皆さんは、毎日こうして<em>米を運んで</em>おられるのですか。' },
  { who: 'hero', text: 'ああ。<em>待ってる奴</em>がいるからな。' },
  { text: '早瀬は黙って、手の中の<em>握り飯</em>を見つめていた。' },
  { who: 'hayase', face: { hayase: 'kiai' }, move: 'jump', text: 'この御恩は、必ず<em>足で</em>お返しします！' },
  { who: 'hero', face: { hero: 'smirk', hayase: 'smirk' }, text: '楽しみにしてる。……<em>また会おう</em>。' },
];

export const FEAST_SCENES = [
  {
    place: 'south',
    outcomeFlag: 'firstMatch', // eventFlags に残した第1戦の結果で、会話を選ぶ
    pages: [
      { put: { hero: 'stand', hirata: 'near', hayase: 'stand' }, text: '<em>試合終了！</em> 両隊が、泥だらけで並んで礼をした。' },
    ],
    outcomes: Object.fromEntries(Object.entries(OPENINGS).map(([result, opening]) => [result, { pages: [...opening, ...SUPPER] }])),
    reward: { stamina: 10, face: { hero: 'smirk', hirata: 'smirk', hayase: 'smirk', recruit: 'smirk' }, text: '<em>同じ釜の飯</em>を食った！ 体力 +10' },
  },
];
