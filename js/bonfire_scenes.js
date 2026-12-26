// 「火の番」の会話。北方守備隊長の樺山が、消さずにいる焚き火の話。北方にいるあいだだけ、3回続く。書き方は events.js の説明と同じ
// 口調の決まり: 一人称は「わし」。言葉は少ない
// 「四年前」は、黒田が三人を失った冬（bridge_scenes.js）と同じ。だれを待っているのかは、はっきり言わない
// 焚き火（bonfire）は、face を kiai にすると大きく燃える
const KABAYAMA = 'kabayama';
export const BONFIRE_GUESTS = [KABAYAMA, 'bonfire']; // 部隊の人ではないので、隊にいるかを調べない
const AROUND_FIRE = { hero: 'back', hirata: 'side', kabayama: 'edge', bonfire: 'ground' };

export const BONFIRE_SCENES = [
  { // 薪
    place: 'north_night',
    pages: [
      { put: { bonfire: 'ground', kabayama: 'edge' }, text: '夜の雪原に、<em>焚き火</em>が一つ燃えている。' },
      { who: 'hirata', put: { hero: 'back', hirata: 'side' }, text: 'あのおじいさん、<em>誰</em>ッスか？' },
      { who: 'kuroda', put: { kuroda: 'mid' }, face: { hirata: 'shock' }, text: '樺山隊長だ。……<em>北方を、二十年</em>守っている。' },
      { who: KABAYAMA, face: { hirata: 'base' }, text: '……座れ。<em>薪は、下から</em>くべろ。' },
      { who: 'hero', face: { hero: 'shock' }, text: '隊長が、<em>自分で</em>火の番を？' },
      { who: KABAYAMA, face: { hero: 'base' }, text: '若い者は、<em>寝るのが仕事</em>だ。' },
    ],
    reward: { stamina: 10, face: { hero: 'smirk', hirata: 'smirk', kabayama: 'smirk' }, text: '火のそばで、<em>ぐっすり</em>眠れた！ 体力 +10' },
  },
  { // 消さない火
    place: 'north_night',
    pages: [
      { who: KABAYAMA, put: { ...AROUND_FIRE, kuroda: 'mid' }, text: '……<em>また来たか</em>。座れ。' },
      { who: 'hero', text: 'ここの火は、<em>いつも</em>燃えていますね。' },
      { who: KABAYAMA, text: '四年前の冬から、<em>一度も消しておらん</em>。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '<em>四年も</em>！？ なんでッスか？' },
      { who: KABAYAMA, looks: { kabayama: 'kabayama_calm' }, face: { hirata: 'base' }, text: '吹雪の夜は、<em>火が目印</em>になる。……まだ、<em>戻らん者</em>がおる。' },
      { text: '黒田は、<em>火を見たまま</em>動かなかった。' },
    ],
    reward: { morale: 5, text: '火は、朝まで<em>消えなかった</em>。士気 +5' },
  },
  { // 火の番の交代
    place: 'north_night',
    pages: [
      { who: KABAYAMA, put: { ...AROUND_FIRE, kuroda: 'mid' }, text: '黒田。……<em>今夜は、お前が</em>くべろ。' },
      { who: 'kuroda', face: { hero: 'shock', hirata: 'shock' }, text: '……自分に、その<em>資格</em>は。' },
      { who: KABAYAMA, face: { hero: 'base', hirata: 'base' }, text: '資格などいらん。<em>薪があれば</em>、火は燃える。' },
      { face: { bonfire: 'kiai' }, text: '黒田が、薪を一本くべた。<em>火が、大きくなった</em>。' },
      { who: KABAYAMA, face: { kabayama: 'smirk' }, text: 'わしは寝る。……二十年ぶりに、<em>よく眠れそうだ</em>。' },
      { who: 'hirata', put: { kabayama: 'off', kuroda: 'near' }, face: { hirata: 'kiai' }, move: 'jump', text: '隊長、自分も<em>手伝う</em>ッス！' },
      { who: 'kuroda', face: { kuroda: 'smirk' }, text: '……ああ。<em>下から</em>だぞ。' },
    ],
    reward: { stamina: 15, luck: 1, face: { hero: 'smirk', hirata: 'smirk' }, text: '<em>火を守った</em>！ 体力 +15 ツキ +1' },
  },
];
