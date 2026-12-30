// 「ピョーって何だ？」の会話。司令本部へ帰ったときに1回だけ、堰口と平田が軍票「ピョー」と交換所を教える。書き方は events.js の説明と同じ
// 途中のセーブでは堰口ともう親しいので、初対面のようには書かない。主人公の稼ぎが0のときもあるので、札は平田の給料にする
export const PYO_GUIDE_SCENES = [
  {
    place: 'hq',
    pages: [
      { put: { hero: 'back', hirata: 'side' }, face: { hirata: 'smirk' }, text: '司令本部の前。平田が、<em>札の束</em>を数えながら歩いてくる。' },
      { who: 'hero', text: '平田、なんだその<em>紙くず</em>は。焚きつけか？' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'か、紙くず！？ これ、自分の<em>お給料</em>ッスよ！' },
      { who: 'unique_shortstop', put: { unique_shortstop: 'stand' }, face: { unique_shortstop: 'kiai' }, text: '何言ってんすか！ そいつは軍票、その名も<em>「ピョー」</em>っすよ！' },
      { who: 'hero', face: { hero: 'shock' }, text: '……<em>ピョー</em>？ ずいぶん気の抜けた名前だな。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'base' }, text: '任務をやりとげると、もらえるっす。<em>危ない任務ほど多い</em>っすよ。' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '任務の分は、<em>ここへ帰った時</em>にまとめて。試合の分は、<em>その場で</em>もらえるッス！' },
      { who: 'hero', face: { hero: 'base' }, text: 'で、その紙で何ができるんだ。<em>鼻</em>でもかむのか？' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'kiai' }, move: 'jump', text: '使うなら、<em>交換所</em>っす！ 店番は、この俺っすよ！' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'smirk' }, text: '道具に、技を覚える<em>秘伝書</em>。品は、みんなが<em>帰るたび</em>に入れ替わるっす。' },
      { who: 'unique_shortstop', put: { unique_shortstop: 'between' }, gift: 'tobacco_bat', text: 'これは、<em>お近づきのしるし</em>っす。安物っすけど、火をつけりゃ一緒っすよ！' },
    ],
    reward: { item: { id: 'tobacco_bat', count: 1 }, face: { hero: 'smirk' }, text: '<em>「配給煙草・蝙蝠」</em>をもらった！' },
  },
];
