// 「黒サソリの果たし状」の会話。3回続きで、テイム本人が強くなる。書き方は events.js の説明と同じ
// 1・2回目で能力値が上がり、3回目で、テイムだけの「一撃必中」を覚える
// 投げ急ぐ早撃ちの男が、「待ってから投げる」ことを覚える話。黒サソリは、3回目に初めて姿を見せ、捕まえずに終わる
const TEIM = 'teim';
const SCORPION = 'scorpion';
export const SCORPION_GUESTS = [SCORPION, 'ball', 'target', 'letter']; // 隊員ではない、宿敵と小物

export const SCORPION_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near', letter: 'ground' }, text: '届いた荷の中に、<em>黒い封筒</em>がまじっていた。' },
      { who: TEIM, put: { teim: 'stand', letter: 'hand' }, face: { teim: 'shock' }, move: 'jump', text: 'この<em>サソリの印</em>……。黒サソリからだ！' },
      { who: TEIM, face: { teim: 'kiai' }, text: '『<em>一球勝負</em>で決着をつけよう。夕日の谷で待つ』' },
      { who: 'hirata', face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: '決闘なのに、<em>野球</em>なんスか！？' },
      { who: TEIM, face: { teim: 'smirk', hero: 'base' }, text: '言っただろう？ あいつは<em>野球</em>に目がないんだ。' },
      { who: TEIM, put: { letter: 'off', ball: 'hand' }, face: { teim: 'kiai', hirata: 'base' }, text: 'さっそく稽古だ。僕の<em>早撃ち</em>を見てくれ！' },
      { put: { ball: 'over' }, face: { hirata: 'shock', hero: 'shock' }, text: '速い。だが、球は<em>あさってのほう</em>へ飛んだ。' },
      { who: 'hirata', move: 'jump', text: '今の、俺の<em>帽子</em>をかすったッス！' },
      { who: 'kuroda', put: { kuroda: 'mid', teim: 'edge', hirata: 'side' }, face: { teim: 'base', hero: 'base', hirata: 'base' }, text: '……<em>抜く</em>のが、早い。' },
      { who: TEIM, face: { teim: 'shock' }, text: '軍曹、それが<em>僕の売り</em>なんですが……。' },
      { who: 'kuroda', text: '速い球と、<em>投げ急ぐ</em>のは、別だ。' },
      { who: TEIM, face: { teim: 'smirk' }, text: '……まいったな。<em>もう一球</em>、見てもらえますか。' },
    ],
    reward: { grows: { id: TEIM, stats: { control: 5 } }, face: { hero: 'smirk', hirata: 'smirk', kuroda: 'smirk' }, text: '<em>テイム</em>が強くなった！ 制球 +5' },
  },
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near', teim: 'stand', ball: 'hand' }, text: 'テイムが、<em>十数えて</em>から投げる稽古を始めた。' },
      { who: TEIM, face: { teim: 'kiai' }, text: '一、二……<em>十</em>！ それっ！' },
      { who: 'hirata', put: { ball: 'over' }, face: { hirata: 'shock' }, move: 'jump', text: '今、<em>七つ</em>も飛ばしたッス！' },
      { who: 'hero', face: { hero: 'smirk' }, text: '平田、<em>的</em>を持ってやれ。' },
      { who: 'hirata', put: { target: 'hirata', ball: 'off' }, face: { hirata: 'cry' }, text: 'なんで俺が、<em>的の係</em>なんスか……。' },
      { who: TEIM, face: { teim: 'base', hero: 'base' }, text: '昔、黒サソリの前で、待てずに<em>先に撃った</em>。' },
      { who: TEIM, face: { teim: 'cry' }, text: '弾は外れて、逃げられた。<em>それっきり</em>さ。' },
      { who: 'hero', put: { ball: 'hand' }, text: 'なら今度は、<em>よく狙って</em>から投げればいい。' },
      { who: TEIM, face: { teim: 'base', hirata: 'base' }, text: '……七、八、<em>九</em>……。' },
      { put: { ball: 'target' }, face: { teim: 'kiai', hirata: 'shock', hero: 'smirk' }, text: '静かな構えから、球が<em>真ん中</em>を射抜いた。' },
      { who: 'hirata', put: { ball: 'fallen' }, face: { hirata: 'cry' }, move: 'shiver', text: '真ん中ッス……！ 手が<em>しびれた</em>ッス……。' },
      { who: TEIM, face: { teim: 'smirk' }, text: 'いい的だ、平田。<em>あと百球</em>、頼むよ。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '<em>百</em>！？' },
    ],
    reward: { grows: { id: TEIM, stats: { staminaStat: 6 } }, face: { hero: 'smirk', hirata: 'cry', teim: 'smirk' }, text: '<em>テイム</em>が強くなった！ 持久力 +6' },
  },
  {
    place: 'west', // 夕日の谷。いまの戦線に関係なく、いつも同じ景色
    pages: [
      { put: { hero: 'back', hirata: 'side', scorpion: 'far' }, looks: { scorpion: 'scorpion_shadow' }, text: '夕日の谷に、<em>黒い影</em>が一つ、立っていた。' },
      { who: TEIM, put: { teim: 'duel' }, face: { teim: 'kiai' }, text: '会いたかったよ、<em>黒サソリ</em>。' },
      { who: SCORPION, put: { scorpion: 'duel' }, looks: { scorpion: 'scorpion' }, face: { scorpion: 'smirk' }, text: '待ちくたびれたぜ、<em>早撃ち坊や</em>。' },
      { who: 'hirata', face: { hirata: 'shock', scorpion: 'base' }, move: 'jump', text: '本当に<em>野球</em>で決闘するんスか！？' },
      { who: SCORPION, put: { ball: 'hand' }, looks: { scorpion: 'scorpion_calm' }, text: 'どうした？ 昔みたいに、<em>先に撃てよ</em>。' },
      { who: 'hero', looks: { scorpion: 'scorpion' }, face: { hero: 'kiai' }, text: 'テイム、<em>急ぐな</em>！' },
      { who: TEIM, face: { teim: 'base' }, text: '……七、八、<em>九</em>……。' },
      { face: { hero: 'base' }, text: '風がやんだ。テイムは、まだ<em>投げない</em>。' },
      { who: TEIM, face: { teim: 'kiai' }, move: 'jump', text: '……<em>十</em>！' },
      { who: SCORPION, put: { ball: 'passed' }, face: { scorpion: 'kiai' }, move: 'jump', text: '<em>もらった</em>ぜ！' },
      { face: { hero: 'shock' }, text: '<em>ブンッ！</em> 大振りが、空を切った。' },
      { who: SCORPION, put: { ball: 'off' }, face: { scorpion: 'shock' }, move: 'jump', text: 'この俺が……<em>空振り</em>だと！？' },
      { who: SCORPION, face: { scorpion: 'smirk', teim: 'base', hero: 'base', hirata: 'base' }, text: 'はっはっは！ <em>待てる男</em>になったな、坊や。' },
      { who: SCORPION, put: { scorpion: 'far' }, looks: { scorpion: 'scorpion_back' }, text: '次は、<em>試合</em>で会おうぜ。' },
      { put: { scorpion: 'off' }, text: '黒い背中は、夕日の中へ<em>消えていった</em>。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '<em>追わなくて</em>いいんスか！？' },
      { who: TEIM, put: { teim: 'stand' }, face: { teim: 'smirk', hirata: 'base', hero: 'smirk' }, text: 'いいさ。……やあ、<em>いい朝だね</em>。' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '<em>夕方</em>ッス！' },
    ],
    reward: {
      grows: { id: TEIM, ability: 'ichigeki' },
      face: { hero: 'smirk', hirata: 'smirk', teim: 'smirk' },
      text: '<em>テイム</em>は「<em>一撃必中</em>」を覚えた！<br>よく狙った一球は、外れない',
    },
  },
];
