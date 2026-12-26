// 「佐伯の約束」の会話。3回続きで、佐伯本人が強くなる。書き方は events.js の説明と同じ
// 1・2回目で能力値が上がり、3回目で、佐伯だけの「必ズ還ル」を覚える
// 娘は、写真を拾った話（5週目）で「この春で三つ」。2年たったので、ここでは五つ
const SAEKI = 'saeki';

export const FAMILY_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near', saeki: 'stand' }, text: '打撃の稽古。佐伯だけが、まだ<em>一球も</em>打っていない。' },
      { who: SAEKI, face: { saeki: 'smirk' }, text: '俺は、いいんだ。みんな<em>先に</em>打ってくれ。' },
      { who: 'hirata', face: { hirata: 'shock' }, text: '佐伯さん、今日だけで<em>十二回</em>ゆずってるッス！' },
      { who: SAEKI, face: { saeki: 'base' }, text: '<em>癖</em>なんだ。娘に、いつも菓子をゆずっていたから。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: 'いい癖ッスけど……<em>打席は菓子じゃない</em>ッス！' },
      { who: 'hero', face: { hero: 'kiai' }, text: 'なら、俺からだ。<em>残りの球</em>、全部もらってくれ。' },
      { who: SAEKI, face: { saeki: 'kiai' }, move: 'jump', text: '……そうか。<em>残さず</em>、いただこう！' },
      { face: { hero: 'smirk', hirata: 'smirk' }, text: '<em>カーン！ カーン！</em> 音は、星が出るまで続いた。' },
      { who: SAEKI, face: { saeki: 'smirk' }, text: 'ごちそうさま。……<em>片付け</em>は、俺がやるよ。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'そこは、<em>ゆずってほしい</em>ッス！' },
    ],
    reward: { grows: { id: SAEKI, stats: { meet: 5 } }, face: { hero: 'smirk', hirata: 'smirk', saeki: 'smirk' }, text: '<em>佐伯</em>が強くなった！ 巧打 +5' },
  },
  {
    pages: [
      { put: { hero: 'stand', saeki: 'edge' }, face: { saeki: 'kiai' }, text: '倉庫で、佐伯が<em>米俵</em>を抱えて、うなっている。' },
      { who: 'hero', face: { hero: 'shock' }, text: '佐伯、無茶するな！ <em>腰</em>をやるぞ！' },
      { who: SAEKI, face: { saeki: 'base' }, text: '帰ったら、娘を<em>高い高い</em>するんだ。' },
      { who: 'hero', face: { hero: 'base' }, text: '娘さん、<em>三つ</em>だったか？' },
      { who: SAEKI, face: { saeki: 'cry' }, text: '……もう<em>五つ</em>だ。重くなっただろう。' },
      { who: 'gaspar', put: { gaspar: 'mid' }, text: 'イツツ。コメダワラ、<em>ハンブン</em>。' },
      { who: SAEKI, face: { saeki: 'smirk' }, text: 'なら、<em>一俵</em>持てれば安心だな。' },
      { who: 'gaspar', face: { gaspar: 'kiai' }, move: 'jump', text: 'コシ、オトス。ソラニ、<em>ナゲル</em>！' },
      { who: SAEKI, face: { saeki: 'shock' }, move: 'jump', text: '<em>娘は投げない</em>ぞ！？' },
      { face: { hero: 'smirk', gaspar: 'smirk' }, text: '笑って力が抜けた時、米俵が<em>ふわり</em>と上がった。' },
      { who: SAEKI, face: { saeki: 'smirk' }, text: '……<em>高い、高い</em>。' },
    ],
    reward: { grows: { id: SAEKI, stats: { power: 5 } }, face: { hero: 'smirk', gaspar: 'smirk', saeki: 'smirk' }, text: '<em>佐伯</em>が強くなった！ 長打力 +5' },
  },
  {
    pages: [
      { put: { hero: 'stand', saeki: 'stand' }, text: '任務のあと。佐伯が、<em>手紙</em>を握りしめていた。' },
      { who: SAEKI, face: { saeki: 'cry' }, text: '……娘が、<em>字を書いた</em>んだ。初めての手紙だ。' },
      { who: 'hero', put: { hero: 'near', saeki: 'near' }, photo: 'saeki', text: 'なんて、<em>書いてある</em>？' },
      { who: SAEKI, text: '『おとうさん、<em>いつ かえるの</em>』' },
      { who: 'hero', text: '……<em>返事</em>は、書いたのか。' },
      { who: SAEKI, face: { saeki: 'base' }, text: '書けない。<em>嘘</em>は、つきたくなくてな。' },
      { who: 'hero', face: { hero: 'kiai' }, text: 'なら、打席に立て。<em>三塁に走者</em>がいると思え。' },
      { who: SAEKI, text: '三塁……。あと一つで、<em>家</em>か。' },
      { who: 'hero', text: 'そうだ。お前が打てば、<em>帰れる</em>。' },
      { who: SAEKI, put: { hero: 'stand', saeki: 'stand' }, photo: null, face: { saeki: 'kiai' }, move: 'jump', text: '……<em>必ず帰す</em>。俺も、みんなもだ！' },
      { face: { hero: 'shock' }, text: '<em>カキーン！</em> その夜、佐伯は返事を一行だけ書いた。' },
      { who: SAEKI, face: { hero: 'smirk', saeki: 'smirk' }, text: '『<em>かならず かえる</em>』。<br>もう、嘘じゃない。' },
    ],
    reward: {
      grows: { id: SAEKI, ability: 'seikan' },
      face: { hero: 'smirk', saeki: 'smirk' },
      text: '<em>佐伯</em>は「<em>必ズ還ル</em>」を覚えた！<br>三塁の走者を、必ず帰す',
    },
  },
];
