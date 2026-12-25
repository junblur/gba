// 「泉水と堰口の稽古」の会話。3回続きで、毎回2人そろって強くなる。書き方は events.js の説明と同じ
// 1・2回目で能力値が上がり、3回目で、弱点が消えて、その人だけの異名を覚える
const PITCHER = 'unique_pitcher';
const SHORTSTOP = 'unique_shortstop';
const TRIO = { hero: 'stand', unique_pitcher: 'stand', unique_shortstop: 'stand' };
const HAPPY = { hero: 'smirk', unique_pitcher: 'smirk', unique_shortstop: 'smirk' };

export const PAIR_SCENES = [
  {
    pages: [
      { put: TRIO, text: '夜明け前。堰口が、<em>寝ぼけた</em>泉水を引っ張ってきた。' },
      { who: SHORTSTOP, face: { unique_shortstop: 'kiai' }, text: '<em>朝練</em>の時間っすよ！ 段取りは、全部組んできたっす！' },
      { who: PITCHER, text: '……<em>おやすみなさい</em>。' },
      { who: SHORTSTOP, face: { unique_shortstop: 'shock' }, move: 'jump', text: '<em>立ったまま</em>寝ないでくださいよ！' },
      { who: 'hero', face: { hero: 'smirk' }, text: '泉水。堰口が、<em>十球勝負</em>に朝飯を賭けるそうだぞ。' },
      { who: PITCHER, face: { unique_pitcher: 'kiai' }, move: 'jump', text: '……<em>起きました</em>。十球ですね。' },
      { who: SHORTSTOP, text: '言ってないっす！ ……この汗は、<em>朝露</em>っすよ！' },
      { face: { unique_shortstop: 'kiai' }, text: '十球投げて、五本打たれて、勝負は<em>引き分け</em>。' },
      { who: PITCHER, face: { unique_pitcher: 'smirk' }, text: 'では、賭けた朝飯は、<em>三人で</em>分けましょう。' },
    ],
    reward: {
      grows: [{ id: PITCHER, stats: { control: 4 } }, { id: SHORTSTOP, stats: { meet: 4 } }],
      face: HAPPY,
      text: '<em>泉水</em>の制球 +4<br><em>堰口</em>の巧打 +4',
    },
  },
  {
    pages: [
      { put: TRIO, text: '荷車を押しながら、泉水と堰口が<em>言い合い</em>をしている。' },
      { who: SHORTSTOP, face: { unique_shortstop: 'smirk' }, text: '泉水さん、七回になると球が<em>へろへろ</em>っすよ！' },
      { who: PITCHER, face: { unique_pitcher: 'smirk' }, text: '堰口さんこそ、当てるだけで<em>飛びません</em>よね。' },
      { who: SHORTSTOP, face: { unique_shortstop: 'shock' }, move: 'jump', text: '何言ってんすか！ ……まあ、<em>その通り</em>っすけど！' },
      { who: 'hero', text: 'なら、その<em>荷車</em>で鍛えたらどうだ。坂の上まで。' },
      { who: PITCHER, text: 'いいですね。自分は<em>持久力</em>、堰口さんは<em>腕力</em>です。' },
      { who: SHORTSTOP, face: { unique_pitcher: 'kiai', unique_shortstop: 'kiai' }, move: 'jump', text: '負けたほうが、<em>水くみ当番</em>っすよ！' },
      { face: { unique_pitcher: 'cry', unique_shortstop: 'cry' }, text: '坂を<em>三往復</em>。二人とも、声も出ない。' },
      { who: 'hero', face: { hero: 'smirk' }, text: '……水くみは、<em>俺が行く</em>よ。' },
    ],
    reward: {
      grows: [{ id: PITCHER, stats: { staminaStat: 6 } }, { id: SHORTSTOP, stats: { power: 4 } }],
      face: HAPPY,
      text: '<em>泉水</em>の持久力 +6<br><em>堰口</em>の長打力 +4',
    },
  },
  {
    pages: [
      { put: TRIO, face: { unique_pitcher: 'kiai', unique_shortstop: 'kiai' }, text: '任務のあと。二人が、めずらしく<em>黙って</em>向かい合っている。' },
      { who: PITCHER, text: '堰口さん。走者が出ると、<em>汗が倍</em>になりますよね。' },
      { who: SHORTSTOP, text: 'そっちこそ、<em>球が軽い</em>んすよ。当たれば飛ぶっす。' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: 'おい、<em>けんか</em>はよせ！' },
      { who: PITCHER, face: { unique_pitcher: 'smirk' }, text: 'けんかじゃありません。<em>直し合う</em>んです。' },
      { who: SHORTSTOP, face: { hero: 'base' }, text: '満塁のつもりで来てください。……<em>逃げない</em>っすよ！' },
      { who: PITCHER, face: { unique_pitcher: 'kiai' }, move: 'jump', text: 'では、<em>目も覚めた</em>ので、重いのを行きます！' },
      { face: { hero: 'shock' }, text: '<em>ズドン！</em> うなる球を、堰口は芯でとらえた。' },
      { who: SHORTSTOP, face: { unique_shortstop: 'shock' }, text: '汗だくっすけど……<em>打てた</em>っすよ！' },
      { who: PITCHER, face: { hero: 'smirk', unique_pitcher: 'smirk' }, text: '冷や汗をかいた堰口さんが、<em>一番強い</em>ですね。' },
      { text: '二人は、長年の<em>弱点</em>を乗り越えた。' },
    ],
    reward: {
      grows: [{ id: PITCHER, ability: 'juuhou', loses: 'keidan' }, { id: SHORTSTOP, ability: 'reikan', loses: 'kouki_weak_e' }],
      face: HAPPY,
      text: '<em>泉水</em>は「<em>暁の重砲</em>」を覚えた！<br><em>堰口</em>は「<em>冷汗三斗</em>」を覚えた！',
    },
  },
];
