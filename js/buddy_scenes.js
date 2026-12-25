// 「平田の稽古」の会話。3回続きで、平田本人が強くなる。書き方は events.js の説明と同じ
// 1・2回目で能力値が上がり、3回目で、平田だけの「進軍喇叭」を覚える
const HIRATA = 'hirata';

export const BUDDY_SCENES = [
  {
    pages: [
      { put: { hero: 'stand' }, text: '夜中。小石が<em>飯ごう</em>に当たる音で、目が覚めた。' },
      { who: HIRATA, put: { hirata: 'meet' }, face: { hirata: 'kiai' }, text: 'えいっ！ ……<em>また空振り</em>ッス。' },
      { who: 'hero', text: '平田。こんな夜中に、<em>一人で稽古</em>か？' },
      { who: HIRATA, face: { hirata: 'shock' }, move: 'jump', text: 'あ、相棒！？ これは、その……<em>寝言</em>ッス！' },
      { who: 'hero', face: { hero: 'smirk' }, text: '<em>起きてる</em>じゃないか。' },
      { who: HIRATA, face: { hero: 'base', hirata: 'base' }, text: '自分、いつも<em>球拾い</em>ッスから。たまには、拾わせたいッス。' },
      { who: 'hero', face: { hero: 'kiai' }, text: 'よし、俺が投げる。<em>小石がなくなるまで</em>な。' },
      { face: { hirata: 'kiai' }, text: '<em>カン！ カン！</em> 小石が、前へ飛びはじめた。' },
      { who: HIRATA, face: { hirata: 'smirk' }, text: '見たッスか！ で、この小石、<em>誰が拾う</em>ッスか？' },
      { who: 'hero', face: { hero: 'smirk' }, text: '……<em>二人で</em>拾おう。' },
    ],
    reward: { grows: { id: HIRATA, stats: { meet: 6 } }, face: { hero: 'smirk', hirata: 'smirk' }, text: '<em>平田</em>が強くなった！ 巧打 +6' },
  },
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '炊事場の裏。平田が、<em>薪割り</em>に苦戦している。' },
      { who: HIRATA, face: { hirata: 'cry' }, text: '斧が<em>はね返される</em>ッス！ この薪、鉄ッスよ！' },
      { who: 'kuroda', put: { kuroda: 'stand' }, text: '……<em>腕だけ</em>で振るからだ。腰で割れ。' },
      { who: HIRATA, face: { hirata: 'kiai' }, move: 'jump', text: '腰ッスね。……これも、<em>飯のため</em>ッス！' },
      { face: { hero: 'shock' }, text: '<em>パカーン！</em> 薪はきれいに、真っ二つになった。' },
      { who: 'hero', face: { hero: 'smirk' }, text: '平田、<em>今の振り</em>だ！ 打席でもそれでいこう。' },
      { who: HIRATA, face: { hirata: 'shock' }, text: '打席に、<em>斧</em>を持って立つッスか！？' },
      { who: 'kuroda', text: '……<em>バットを持て</em>。' },
      { face: { hirata: 'kiai' }, text: '平田は振りつづけ、薪の山は<em>十日分</em>になった。' },
      { who: 'kuroda', face: { hirata: 'shock' }, text: 'いい腰だ。……明日から、<em>薪割り当番</em>はお前だ。' },
    ],
    reward: { grows: { id: HIRATA, stats: { power: 5 } }, face: { hero: 'smirk', hirata: 'smirk', kuroda: 'smirk' }, text: '<em>平田</em>が強くなった！ 長打力 +5' },
  },
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near', kuroda: 'stand' }, text: '任務の帰り道。みんな疲れて、<em>誰も口をきかない</em>。' },
      { who: HIRATA, text: '……相棒。自分、<em>役に立ってる</em>ッスかね。' },
      { who: HIRATA, face: { hirata: 'cry' }, text: '力も足も、みんなに<em>かなわない</em>ッス。大きいのは、声だけッス。' },
      { who: 'hero', text: 'なら、<em>声</em>を出してくれ。静かすぎて、足が重い。' },
      { who: HIRATA, face: { hirata: 'kiai' }, move: 'jump', text: '<em>第一補給隊</em>ーっ！ 飯まで、あと少しッスよーっ！' },
      { who: 'kuroda', text: '……<em>うるさい</em>。' },
      { who: HIRATA, face: { hirata: 'shock' }, text: 'す、<em>すみません</em>ッス！' },
      { who: 'kuroda', text: 'やめろとは言っていない。……<em>進軍喇叭</em>より、よく響く。' },
      { who: HIRATA, face: { hirata: 'cry' }, move: 'jump', text: '軍曹……！ <em>一生</em>続けるッス！' },
      { who: 'kuroda', text: '……<em>一生はよせ</em>。' },
      { face: { hero: 'smirk', hirata: 'smirk', kuroda: 'smirk' }, text: '誰かが笑い、みんなの足取りが<em>そろった</em>。' },
    ],
    reward: {
      grows: { id: HIRATA, ability: 'rappa' },
      face: { hero: 'smirk', hirata: 'smirk', kuroda: 'smirk' },
      text: '<em>平田</em>は「<em>進軍喇叭</em>」を覚えた！<br>終盤の逆転に、全員が燃える',
    },
  },
];
