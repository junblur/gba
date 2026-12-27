// 凍司と出会う3回の会話と、「狼の血」。どれも北方だけで起きる。書き方は events.js の説明と同じ
// 口調の決まり: 一人称は「俺」。静かで、言葉は少ない。異国の言葉はカタカナで書き、すぐあとのカッコに意味を書く。本人は、その言葉のことを何も言わない
// どこの国に捕まっていたのかは、会話では言わない（「向こう」とだけ言う）
const TOUJI = 'touji';
const STRANGER = 'stranger'; // 名前を明かす前の凍司。名前の札は「？」になる
const SHADOW = { [STRANGER]: 'touji_shadow' }; // 闇の中の、黒い影と琥珀色の目
export const TOUJI_GUESTS = [TOUJI, STRANGER, 'kabayama', 'bonfire', 'ball']; // 部隊の人と、数えない人や物

export const TOUJI_SCENES = [
  { // 吹雪の影
    place: 'north_night',
    pages: [
      { put: { hero: 'back', hirata: 'side' }, text: '吹雪で、<em>前が見えない</em>。平田と二人、道をなくした。' },
      { who: 'hirata', face: { hirata: 'cry' }, move: 'shiver', text: 'さ、さむいッス……。<em>こっち</em>ッスかね？' },
      { who: STRANGER, put: { [STRANGER]: 'far' }, looks: SHADOW, text: '……<em>ストイ（止まれ）</em>。' },
      { face: { hero: 'shock', hirata: 'shock' }, text: '闇の中に、<em>琥珀色の目</em>が二つ光っていた。' },
      { who: 'hirata', move: 'jump', text: 'お、<em>狼がしゃべった</em>ッス！？' },
      { who: STRANGER, put: { [STRANGER]: 'stand' }, looks: { [STRANGER]: TOUJI }, text: '……その先は、<em>氷が割れている</em>。' },
      { text: '足元の雪が崩れ、<em>黒い水</em>が見えた。' },
      { who: 'hero', face: { hero: 'base', hirata: 'base' }, text: '助かった……。<em>あなたは？</em>' },
      { who: STRANGER, text: '……<em>ニチェヴォー（どうでもいい）</em>。火のほうへ歩け。' },
    ],
    reward: { luck: 1, put: { [STRANGER]: 'off' }, text: '足跡は、途中で<em>消えていた</em>。 ツキ +1' },
  },
  { // 雪原の一球
    pages: [
      { put: { hero: 'back', hirata: 'side', kuroda: 'mid', ball: 'air' }, text: '雪の上で、投球練習。平田の球が、<em>大きくそれた</em>。' },
      { who: 'hirata', put: { ball: 'passed' }, face: { hirata: 'shock' }, move: 'jump', text: 'あっ！ <em>林の奥</em>まで行ったッス！' },
      { put: { ball: 'mitt' }, face: { kuroda: 'shock', hero: 'shock' }, text: '林の中から、球が返ってきた。黒田の<em>ミットが、鳴った</em>。' },
      { who: 'kuroda', face: { kuroda: 'base' }, text: '……左だ。それも、<em>とんでもない左</em>だ。' },
      { who: 'hero', put: { [STRANGER]: 'edge' }, move: 'jump', text: '<em>あの夜の人</em>だ！' },
      { who: STRANGER, face: { [STRANGER]: 'smirk', hirata: 'base' }, text: '……<em>ハラショー（いいぞ）</em>。いい捕手だ。' },
      { who: 'kuroda', face: { hero: 'base' }, text: 'その軍服、うちのだな。<em>どこの隊</em>だ。' },
      { who: STRANGER, face: { [STRANGER]: 'base' }, text: '……隊は、<em>もうない</em>。' },
      { put: { [STRANGER]: 'off' }, text: '<em>包帯の左手</em>を隠して、男は林へ消えた。' },
    ],
    reward: { points: 10, text: '球に、<em>爪の跡</em>が残っていた。 経験点 +10' },
  },
  { // 戻らん者
    place: 'north_night',
    pages: [
      { put: { hero: 'back', hirata: 'side', kabayama: 'edge', bonfire: 'ground', [TOUJI]: 'far' }, text: '樺山隊長の焚き火から離れて、<em>あの男</em>が立っていた。' },
      { who: 'kabayama', looks: { kabayama: 'kabayama_calm' }, text: '……<em>遅かったな、凍司</em>。座れ。' },
      { who: 'hirata', face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: '隊長の、<em>部下</em>だったんスか！？' },
      { who: TOUJI, text: '……捕まって、<em>体を作り替えられた</em>。' },
      { who: TOUJI, text: '向こうでの名は、<em>ヴォルク（狼）</em>。もう人じゃない。' },
      { who: 'kabayama', face: { hirata: 'base', hero: 'base' }, text: '火は、<em>そんなことは聞かん</em>。' },
      { put: { [TOUJI]: 'mid' }, text: '凍司が、火のそばに座った。<em>白い息</em>は、消えなかった。' },
      { who: TOUJI, text: '……火にあたっても、<em>もう温かくない</em>。' },
      { who: 'hero', text: 'うちの隊、<em>投手が足りない</em>んです。' },
      { who: TOUJI, face: { [TOUJI]: 'smirk' }, text: '……<em>ミャーチ（球）</em>は、あるか。' },
      { who: 'kabayama', face: { kabayama: 'smirk' }, text: '行ってこい。<em>火は、わしが見ておく</em>。' },
    ],
    reward: { joins: TOUJI, face: { hero: 'smirk', hirata: 'smirk' }, text: '<em>凍司</em>（投手・控え外野手）が部隊に加わった！' },
  },
];

// 狼の血。凍司が入ったあと、1回だけ。主人公は必ず助かり、ごくまれに「狼ノ血脈」も覚える（bonus）
export const BLOOD_SCENES = [
  {
    place: 'north_night',
    pages: [
      { put: { hero: 'fallen', hirata: 'side' }, face: { hero: 'cry', hirata: 'shock' }, text: '帰り道、砲弾が落ちた。主人公が、<em>雪の上に倒れた</em>。' },
      { who: 'hirata', face: { hirata: 'cry' }, move: 'shiver', text: '血が……<em>血が止まらない</em>ッス！' },
      { who: 'kuroda', put: { kuroda: 'mid' }, text: '軍医は半日先だ。……<em>もたん</em>。' },
      { who: TOUJI, put: { [TOUJI]: 'edge' }, text: '……<em>俺の血</em>を使え。' },
      { who: 'kuroda', face: { kuroda: 'shock' }, text: 'お前の血は……<em>普通じゃない</em>んだろう。' },
      { who: TOUJI, text: 'だから、<em>死なない</em>。' },
      { face: { kuroda: 'base' }, text: '包帯がほどけた。<em>青黒い腕</em>から、血が分けられた。' },
      { who: TOUJI, text: '……<em>ジヴィー（生きろ）</em>。まだ、九回が残っている。' },
      { place: 'north', put: { hero: 'back' }, face: { hero: 'base' }, text: '夜明け。主人公が、<em>目を開けた</em>。' },
      { who: 'hero', face: { hirata: 'shock' }, text: '……<em>寒く、ない</em>。' },
      { who: TOUJI, face: { [TOUJI]: 'smirk', hirata: 'cry' }, text: '……<em>ハラショー（いいぞ）</em>。' },
    ],
    reward: {
      stamina: -20, points: 15, cures: true, grows: { id: TOUJI, stats: { speedKmh: 2, control: 3 } },
      text: '体力 -20、経験点 +15<br>凍司の球速 +2、制球 +3',
    },
    bonus: [
      { face: { hero: 'shock' }, text: '主人公の目が、一瞬、<em>琥珀色</em>に光った。' },
      { who: 'hero', face: { hero: 'base' }, text: '凍司さん。……<em>遠くの音</em>が、聞こえます。' },
      { ability: 'rouketsu', face: { hero: 'smirk' }, text: '狼の血が、体に<em>なじんだ</em>。<br>「<em>狼ノ血脈</em>」を覚えた！' },
    ],
  },
];
