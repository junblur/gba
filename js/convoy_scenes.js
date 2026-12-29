// 轟が5〜7台目の戦車を失う会話。49週（MUD_SCENES）・65週（SHIELD_SCENES）・72週の西方への転戦命令（RIDE_SCENES）に1回ずつ起きる
// 1〜3台目は tank_scenes.js。4台目は見せず、「聞くな！」とだけ言わせる。書き方は events.js の説明と同じ
// どの回も「全員いるか」と叫ぶのは、第3戦のあとに明かす「死なせた部下、零」の伏線。黒田が三人を失ったことは、ここでは明かさない
const TODOROKI = 'todoroki';

// 1〜3台目のどれかを見ていれば met、見ていなければ first
const MUD_OPENINGS = {
  met: [
    { who: TODOROKI, put: { todoroki: 'edge' }, face: { todoroki: 'kiai' }, tank: 'whole', noise: 'come', move: 'jump', text: '<em>戦車隊、参上</em>！ おう、また会ったな！' },
    { who: 'hirata', face: { hirata: 'smirk' }, text: '轟さん！ また<em>新しいの</em>ッスね！' },
    { who: TODOROKI, face: { todoroki: 'smirk' }, text: 'おう。<em>五台目</em>だ！' },
  ],
  first: [
    { who: TODOROKI, put: { todoroki: 'edge' }, face: { todoroki: 'kiai' }, tank: 'whole', noise: 'come', move: 'jump', text: '<em>戦車隊、参上</em>！ 初めまして、だな！' },
    { who: TODOROKI, face: { todoroki: 'smirk' }, text: '鉄甲連隊、伍長の<em>轟</em>だ。どうだ、俺の五台目は！' },
    { who: 'hero', text: '第一補給隊です。……<em>五台目</em>？' },
  ],
};

const MUD_REST = [
  { who: 'hirata', face: { hirata: 'base' }, text: '……<em>四台目</em>は、どうしたッスか？' },
  { who: TODOROKI, face: { todoroki: 'kiai' }, move: 'jump', text: '四台目？ <em>聞くな</em>！' },
  { text: '道は一本。荷車と戦車は、<em>すれ違えない</em>。' },
  { who: TODOROKI, face: { todoroki: 'base' }, text: '荷が先だ。俺が<em>わき</em>へよける。' },
  { who: 'hero', text: 'そっちは、<em>泥が深い</em>ですよ！' },
  { who: TODOROKI, face: { todoroki: 'smirk' }, text: '心配するな。戦車は、<em>泥に強い</em>！' },
  { face: { hero: 'shock', hirata: 'shock', todoroki: 'shock' }, tank: 'mud', noise: 'mud', text: 'ズブズブズブ……。<em>沈んだ</em>。' },
  { who: TODOROKI, face: { todoroki: 'kiai' }, move: 'jump', text: '<em>全員いるか</em>！ 泥を飲んだ者は！' },
  { face: { hero: 'base', hirata: 'base' }, text: '<em>三人分</em>の返事。みんな、顔まで泥だらけだ。' },
  { who: 'gaspar', put: { gaspar: 'side', hirata: 'off' }, face: { gaspar: 'kiai' }, text: 'ワタシ、<em>ヒッパリマス</em>。……アレ。' },
  { face: { gaspar: 'shock' }, text: '太い綱が、<em>ぷつん</em>と切れた。' },
  { who: TODOROKI, face: { todoroki: 'cry' }, move: 'jump', text: '<em>五台目</em>ーっ！' },
  { who: 'hero', face: { gaspar: 'base' }, text: '轟さんが<em>よけて</em>くれたので、米は無事です。' },
  { who: TODOROKI, face: { todoroki: 'base' }, text: '……なら、よし。<em>米は大事</em>だ。' },
];

export const MUD_SCENES = [
  {
    place: 'depot',
    outcomeOf: ({ eventCounts }) => (eventCounts?.tank ? 'met' : 'first'),
    pages: [
      { put: { hero: 'back', hirata: 'side' }, text: '補給基地へ戻る、細い道。どこも<em>ぬかるみ</em>だ。' },
    ],
    outcomes: {
      met: { pages: [...MUD_OPENINGS.met, ...MUD_REST] },
      first: { pages: [...MUD_OPENINGS.first, ...MUD_REST] },
    },
    reward: { morale: 5, face: { hero: 'smirk', gaspar: 'smirk' }, text: '米は<em>一粒もぬれず</em>に着いた！ 士気 +5' },
  },
];

export const SHIELD_SCENES = [
  {
    pages: [
      { put: { hero: 'back', hirata: 'side', kuroda: 'mid' }, text: '荷車の列が、<em>開けた道</em>にさしかかった時だ。' },
      { face: { hero: 'shock', hirata: 'shock' }, noise: 'shell', text: 'ヒュルルル……ドォン！ <em>砲撃</em>だ！' },
      { who: 'kuroda', face: { kuroda: 'kiai' }, move: 'jump', text: '荷を捨てろ。<em>伏せろ</em>！' },
      { who: 'hero', text: '軍曹、<em>隠れる所</em>がありません！' },
      { who: TODOROKI, put: { todoroki: 'edge' }, face: { todoroki: 'kiai' }, tank: 'whole', noise: 'come', move: 'jump', text: '<em>戦車隊、参上</em>！ 俺の陰に入れ！' },
      { text: '戦車が、荷車と砲弾の<em>間</em>に割りこんだ。' },
      { who: 'hirata', text: '轟さん！ それじゃ、<em>戦車が</em>！' },
      { who: TODOROKI, face: { todoroki: 'smirk' }, text: 'かまわん。鉄は、<em>また作れる</em>！' },
      { face: { todoroki: 'shock' }, tank: 'wreck', noise: 'struck', text: 'ドゴォン！ ……戦車から、<em>火</em>が上がった。' },
      { who: TODOROKI, face: { todoroki: 'kiai' }, move: 'jump', text: '<em>全員いるか</em>！ 一人ずつ、名を言え！' },
      { face: { hero: 'base', hirata: 'base', kuroda: 'base' }, text: '戦車の三人も、補給隊も。<em>一人も</em>欠けていない。' },
      { who: 'kuroda', text: '……<em>礼を言う</em>、伍長。' },
      { who: TODOROKI, face: { todoroki: 'smirk' }, text: 'いいってことよ。……あ、<em>六台目</em>。' },
      { who: TODOROKI, face: { todoroki: 'cry' }, text: 'また、<em>始末書</em>だ……。' },
      { text: '黒田軍曹は、燃える戦車を<em>長いこと</em>見ていた。' },
    ],
    reward: { luck: 1, face: { hero: 'smirk', hirata: 'smirk' }, text: '戦車に<em>命を救われた</em>！ ツキ +1' },
  },
];

// もう西方にいるときにも通じるように、「移る」とは言わせない
export const RIDE_SCENES = [
  {
    place: 'west',
    pages: [
      { put: { hero: 'back', hirata: 'side' }, text: '<em>転戦命令</em>を受けて、歩く。次の任地は、西方だ。' },
      { who: 'hirata', text: '七十六週に御前試合ッス。相手は、<em>鉄甲連隊</em>ッス！' },
      { who: 'hero', face: { hero: 'shock' }, text: '鉄甲連隊？ それって、<em>まさか</em>……。' },
      { who: TODOROKI, put: { todoroki: 'stand' }, face: { todoroki: 'kiai' }, tank: 'whole', noise: 'come', move: 'jump', text: '<em>戦車隊、参上</em>！ 補給隊、乗っていけ！' },
      { who: 'hirata', face: { hirata: 'smirk', hero: 'base' }, move: 'jump', text: '<em>七台目</em>ッス！ 乗るッス！' },
      { who: TODOROKI, face: { todoroki: 'smirk' }, text: '試合じゃ、俺は<em>五番</em>だ。手かげんはせんぞ。' },
      { who: TODOROKI, text: '四番は、同期の<em>鬼頭</em>だ。……とにかく、声がでかい。' },
      { text: '戦車は<em>快調</em>に走った。陣地は、もう目の前だ。' },
      { who: 'hero', face: { hero: 'smirk' }, text: '今度こそ、<em>無事に</em>着きそうですね。' },
      { who: TODOROKI, text: '当たり前だ！ 七台目は、<em>ひと味</em>ちが……' },
      { face: { hero: 'shock', hirata: 'shock', todoroki: 'shock' }, tank: 'wreck', noise: 'stall', text: 'ボンッ！ ……戦車が、<em>煙を噴いた</em>。' },
      { who: TODOROKI, face: { todoroki: 'kiai' }, move: 'jump', text: '降りろ！ <em>全員いるか</em>！' },
      { who: 'hirata', face: { hirata: 'base', hero: 'base' }, text: '全員いるッス！ ……陣地の<em>門</em>も、見えるッス。' },
      { who: TODOROKI, face: { todoroki: 'cry' }, text: 'あと、<em>百歩</em>だったのに……。' },
      { who: 'hero', face: { hero: 'smirk' }, text: '百歩なら、<em>歩けます</em>。助かりました。' },
    ],
    reward: { stamina: 30, marchesTo: 'west', isLanded: true, face: { hirata: 'smirk' }, text: '楽をして、<em>西方</em>に着いた！ 体力 +30' },
  },
];
