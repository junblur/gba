// 「ヒルがついてるよ」の会話。主人公にヒルがつき、たまに平田にもついている。書き方は events.js の説明と同じ
// outcomes の hit は「平田にもついていた」、miss は「主人公だけ」
const LAST_WEEK = 200;
const BOTH_CHANCE = 0.2; // 平田にもついている確率

const BOTH_REWARD = { stamina: 5, luck: 1, face: { hero: 'smirk', hirata: 'smirk' }, text: '二人で<em>大笑い</em>！ 体力 +5 ツキ +1' };
const HERO_REWARD = { stamina: -5, text: '<em>血</em>を吸われた……。体力 -5' };

export const LEECH_SCENES = [
  {
    weeks: { from: 1, to: LAST_WEEK },
    isWarmOnly: true,
    hitChance: BOTH_CHANCE,
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '湿った草むらを抜けて、ひと休み。平田が<em>じっと</em>見てくる。' },
      { who: 'hirata', text: '相棒。……<em>落ち着いて</em>聞いてほしいッス。' },
      { who: 'hero', text: 'なんだ、<em>あらたまって</em>。' },
      { who: 'hirata', text: '首に、<em>ヒル</em>がついてるッス。' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '<em>うわああっ</em>！ 取ってくれ、早く！' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: 'いやいや、<em>慌てすぎ</em>ッスよ！ はい、取れたッス。' },
    ],
    outcomes: {
      hit: {
        pages: [
          { who: 'hero', face: { hero: 'base' }, text: '……平田。お前の<em>ほっぺた</em>にもいるぞ。' },
          { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '<em>ギャーッ</em>！ 取って、早く取ってッス！' },
          { who: 'hero', face: { hero: 'smirk' }, text: 'いやいや、<em>慌てすぎ</em>だぞ。' },
        ],
        reward: BOTH_REWARD,
      },
      miss: {
        pages: [
          { who: 'hero', face: { hero: 'cry' }, text: '……お前、ちょっと<em>楽しんで</em>ないか？' },
        ],
        reward: HERO_REWARD,
      },
    },
  },
  {
    weeks: { from: 1, to: LAST_WEEK },
    isWarmOnly: true,
    hitChance: BOTH_CHANCE,
    pages: [
      { put: { hero: 'stand', hirata: 'near', gaspar: 'stand' }, text: '雨上がりの道で、ガスパルが<em>急に</em>立ち止まった。' },
      { who: 'gaspar', text: 'アナタノ クビニ、<em>トモダチ</em> イマス。' },
      { who: 'hero', text: '友達？ ……なんだ、この<em>ぬるっと</em>したの。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '<em>ヒル</em>ッス！ 三匹もついてるッス！' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: 'ガスパル、<em>先にそう言え</em>！！' },
    ],
    outcomes: {
      hit: {
        pages: [
          { who: 'hirata', face: { hirata: 'smirk' }, text: 'あはは、相棒は<em>ヒルにモテる</em>ッスね！' },
          { who: 'gaspar', face: { gaspar: 'smirk' }, text: 'ヒラタ。アナタニハ、<em>ゴヒキ</em> イマス。' },
          { who: 'hirata', face: { hirata: 'cry' }, move: 'jump', text: '<em>五匹</em>ーッ！？' },
        ],
        reward: BOTH_REWARD,
      },
      miss: {
        pages: [
          { who: 'gaspar', face: { gaspar: 'smirk' }, text: 'ダイジョウブ。ワタシ、<em>トル</em>ノ トクイ。' },
          { who: 'hero', face: { hero: 'cry' }, text: 'その<em>特技</em>、もっと早く使ってくれ……。' },
        ],
        reward: HERO_REWARD,
      },
    },
  },
];
