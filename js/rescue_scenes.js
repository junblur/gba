// 撃墜された鷲尾を助ける話（3回）と、鷲尾が部隊に入ったあとの「九死一生」の会話。書き方は events.js の説明と同じ
const WASHIO = 'washio'; // 部隊に入る人

export const WASHIO_SCENES = [
  {
    pages: [
      { put: { hero: 'stand' }, falls: true, noise: 'dive', loop: true, text: '煙を上げて、<em>戦闘機</em>が落ちてきた。操縦席に人がいる！' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'shock' }, move: 'jump', text: 'まだ動いてるッス！ 引っ張り出すッスよ！' },
      { who: 'washio', put: { washio: 'far', hirata: 'back' }, face: { washio: 'shock', hirata: 'base' }, text: '……生きてる？ おい、俺はまだ<em>生きてる</em>のか！？' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'smirk' }, text: '生きてるさ。立てるか？' },
      { who: 'washio', put: { washio: 'stand', hero: 'stand' }, face: { washio: 'base', hero: 'base' }, text: '海軍の<em>鷲尾</em>だ。礼に、焼け残った糧食を持っていけ。' },
    ],
    reward: { food: 15, face: { washio: 'smirk', hirata: 'smirk', hero: 'smirk' }, text: '<em>鷲尾</em>を助けた！ 食糧 +15' },
  },
  {
    pages: [
      { put: { hero: 'stand', washio: 'far' }, face: { washio: 'smirk' }, noise: 'away', loop: true, text: 'また煙だ。近づくと、見覚えのある顔が手を振っている。' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: 'あの人、<em>また落ちてる</em>ッスよ！？' },
      { who: 'washio', put: { washio: 'stand', hirata: 'back' }, face: { hirata: 'base', hero: 'base' }, text: 'よう、また会ったな。上は『機体を失くすな』とさ。俺の<em>命</em>の話は、出なかったよ。' },
      { who: 'hero', put: { hero: 'near' }, text: 'ひどい話だ。……よく生きてたな。' },
      { who: 'washio', put: { washio: 'near', hero: 'stand' }, face: { washio: 'base' }, text: '二度落ちて、二度助かった。この<em>運</em>、少し分けてやる。' },
    ],
    reward: { luck: 1, put: { washio: 'stand' }, face: { washio: 'smirk', hirata: 'smirk', hero: 'smirk' }, text: '<em>鷲尾</em>を助けた！ ツキ +1' },
  },
  {
    pages: [
      { put: { hero: 'stand' }, noise: 'creak', loop: true, text: '三度目の<em>墜落</em>。煙の上がる方へ、急いで駆けつけた。' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'shock' }, move: 'jump', text: 'あの飛行機、<em>鷲尾</em>さんッスよ！ また落ちたッス！' },
      { who: 'washio', put: { washio: 'far', hirata: 'back' }, face: { washio: 'cry', hero: 'shock', hirata: 'base' }, loop: false, text: '……隊の連中は、誰も帰ってこなかった。書類じゃ、俺ももう<em>戦死</em>だとよ。' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'smirk' }, text: '行く当てがないなら、<em>うちの隊</em>に来い。' },
      { who: 'washio', put: { washio: 'stand', hero: 'stand' }, face: { washio: 'smirk' }, text: '死人に帰る隊はない、か。三度も拾ってくれた所で生きるのも、悪くないな。' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'smirk', hero: 'base' }, text: '人手が増えるのは大歓迎でありますよ！' },
      { who: 'washio', put: { washio: 'near', hirata: 'back', hero: 'back' }, face: { washio: 'kiai', hirata: 'shock', hero: 'shock' }, move: 'jump', text: '<em>海軍航空兵、鷲尾</em>！ 今日から世話になる！' },
    ],
    reward: { joins: WASHIO, put: { washio: 'stand', hero: 'stand' }, face: { washio: 'smirk', hirata: 'smirk', hero: 'smirk' }, text: '<em>鷲尾</em>（外野手）が部隊に加わった！' },
  },
];

// 鷲尾が部隊に入ったあとの話。主人公が「九死一生」を覚える
export const RESOLVE_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', washio: 'far' }, text: '任務の帰り道。<em>鷲尾</em>が立ち止まって、空を見上げている。' },
      { who: 'hero', put: { hero: 'near' }, text: 'どうした。空が恋しいか。' },
      { who: 'washio', put: { washio: 'stand' }, text: 'いや。三度落ちて、なぜ<em>俺だけ</em>生きてるのか、考えてた。' },
      { who: 'hero', text: '……答えは出たか？' },
      { who: 'washio', face: { washio: 'smirk' }, text: 'さあな。ただ、落ちるたびに『<em>まだだ</em>』と思った。それだけだ。' },
      { who: 'washio', put: { washio: 'near', hero: 'stand' }, face: { washio: 'kiai', hero: 'shock' }, move: 'jump', text: '野球も同じだろ。<em>もう動けない</em>と思ってからの、一球だ！' },
      { who: 'hero', put: { hero: 'near', washio: 'stand' }, face: { hero: 'kiai', washio: 'smirk' }, text: '……ああ。まだ、<em>降りる</em>わけにはいかないな。' },
    ],
    reward: { ability: 'shihei', put: { hero: 'stand' }, face: { hero: 'smirk' }, text: '「<em>九死一生</em>」を覚えた！ 力尽きる爆撃を、1度だけ耐える' },
  },
];
