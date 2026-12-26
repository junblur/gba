// 「気合ガ足ラン」の会話。九条剛が視察に来て、無茶な命令で体力を削る。何度でも起きる。書き方は events.js の説明と同じ
// 出だしはいつも同じで、どの命令かは最後までわからない。初めての回（first）だけ、黒田のひと言が入る
// 口調の決まり: 一人称は「本官」、文の終わりは「である」。口ぐせは「気合いが足らん！」
export const KIAI_GUESTS = ['kujo_gozo']; // 部隊の人ではないので、隊にいるかを調べない

const OPENING = [
  { who: 'hirata', put: { hero: 'back', hirata: 'side', kuroda: 'off' }, face: { hirata: 'shock' }, move: 'jump', text: 'た、大変ッス！ 本部から、<em>あの人</em>が来たッス！' },
];
const WARNING = { who: 'kuroda', put: { kuroda: 'mid' }, text: '九条参謀長だ。……<em>逆らうな</em>。目も合わせるな。' };
const ARRIVAL = [
  { who: 'kujo_gozo', put: { kuroda: 'off', kujo_gozo: 'stand' }, face: { kujo_gozo: 'kiai', hirata: 'base' }, move: 'jump', text: 'たるんでおる！ 貴様ら、<em>気合いが足らん</em>！' },
  { who: 'hero', text: '……まだ、<em>何も</em>してません。' },
];

const ORDERS = [
  { // 空をにらめ
    pages: [
      { who: 'kujo_gozo', text: '弾などいらん。敵機は、<em>気合い</em>で落とせ！' },
      { who: 'hero', face: { hero: 'shock' }, text: '……<em>気合い</em>で、ですか。' },
      { who: 'kujo_gozo', move: 'jump', text: 'にらむのだ！ <em>まばたき</em>は敗北と思え！' },
      { face: { hero: 'cry', hirata: 'cry' }, text: '日が暮れるまで、全員で<em>空をにらみ続けた</em>。' },
      { who: 'unique_shortstop', put: { kujo_gozo: 'near', unique_shortstop: 'edge' }, text: '目が、しぱしぱするっす……。あ、<em>一機</em>来たっすよ。' },
      { face: { hero: 'shock', hirata: 'shock' }, text: '敵機は、くるりと向きを変えて<em>帰っていった</em>。' },
      { who: 'kujo_gozo', face: { kujo_gozo: 'smirk' }, move: 'jump', text: '見たか！ <em>本官の気合い</em>である！' },
      { who: 'hirata', face: { hero: 'base', hirata: 'base' }, text: '……<em>晩飯の時間</em>ッスよ、あれ。' },
    ],
    reward: { stamina: -15, face: { hero: 'cry', hirata: 'cry' }, text: '一日中、空を<em>にらまされた</em>……。体力 -15' },
  },
  { // 飯を抜け
    pages: [
      { who: 'kujo_gozo', text: '飯を抜けば、<em>体が軽くなる</em>！ 軽ければ、弾も当たらん！' },
      { who: 'saeki', put: { kujo_gozo: 'near', saeki: 'edge' }, text: 'その前に、<em>倒れます</em>。' },
      { who: 'kujo_gozo', move: 'jump', text: '腹が減るのは、<em>気のせい</em>である！' },
      { who: 'gaspar', put: { saeki: 'off', gaspar: 'edge' }, text: 'キノセイ、<em>オオキイ オト</em>、シマス。' },
      { face: { kujo_gozo: 'shock', hero: 'shock', hirata: 'shock' }, text: '参謀長の懐から、<em>まんじゅう</em>が三つ転がり落ちた。' },
      { who: 'hero', face: { hero: 'base' }, text: '……<em>それは</em>？' },
      { who: 'kujo_gozo', face: { kujo_gozo: 'base' }, text: '……これは、<em>重り</em>である。' },
    ],
    reward: { stamina: -10, food: 5, face: { hero: 'cry', hirata: 'cry' }, text: '一日、<em>飯抜き</em>だった……。体力 -10 食糧 +5' },
  },
  { // 三時間の朝礼（北方）
    isColdOnly: true,
    pages: [
      { who: 'kujo_gozo', text: '上着を脱げ！ 寒さなど、<em>気のせい</em>である！' },
      { who: 'unique_pitcher', put: { unique_pitcher: 'stand' }, face: { unique_pitcher: 'smirk' }, text: 'では、参謀長どのの<em>襟巻き</em>も、気のせいですね。' },
      { who: 'kujo_gozo', face: { kujo_gozo: 'base' }, text: '……これは、<em>飾り</em>である。' },
      { put: { unique_pitcher: 'off' }, face: { hero: 'cry', hirata: 'cry' }, text: '話は、<em>三時間</em>続いた。' },
      { who: 'kujo_gozo', face: { kujo_gozo: 'shock' }, move: 'shiver', text: 'つまり、大事なのは、<em>き……き……</em>。' },
      { who: 'hero', face: { hero: 'shock' }, text: '……<em>口ひげが凍って</em>、しゃべれなくなったぞ。' },
      { who: 'hirata', move: 'shiver', text: 'やっと終わったッス……。<em>へっくしょい！</em>' },
    ],
    reward: { stamina: -15, face: { hero: 'cry', hirata: 'cry' }, text: '上着なしの朝礼で、<em>体が冷えきった</em>……。体力 -15' },
  },
  { // 三時間の朝礼（北方のほか）
    isWarmOnly: true,
    pages: [
      { who: 'kujo_gozo', text: '日なたに並べ！ 暑さなど、<em>気のせい</em>である！' },
      { who: 'unique_pitcher', put: { unique_pitcher: 'stand' }, face: { unique_pitcher: 'smirk' }, text: '参謀長どのは、なぜ<em>日かげ</em>に？' },
      { who: 'kujo_gozo', face: { kujo_gozo: 'base' }, text: '貴様らが、<em>よく見える</em>からである。' },
      { put: { unique_pitcher: 'off' }, face: { hero: 'cry', hirata: 'cry' }, text: '話は、<em>三時間</em>続いた。' },
      { who: 'kujo_gozo', face: { kujo_gozo: 'smirk' }, text: '……以上が、<em>前置き</em>である。' },
      { who: 'hirata', face: { hero: 'shock', hirata: 'shock' }, move: 'jump', text: '<em>前置き</em>!?' },
    ],
    reward: { stamina: -15, face: { hero: 'cry', hirata: 'cry' }, text: '長い長い朝礼で、<em>ふらふら</em>になった……。体力 -15' },
  },
  { // 塹壕の向き
    pages: [
      { who: 'kujo_gozo', text: 'この塹壕は、<em>向きが気に入らん</em>！ 掘り直せ！' },
      { who: 'kuroda', put: { hirata: 'off', kujo_gozo: 'edge', kuroda: 'mid' }, text: '……敵は、<em>こちら</em>から来ますが。' },
      { who: 'kujo_gozo', move: 'jump', text: '地図では、<em>逆</em>である！' },
      { put: { kuroda: 'off' }, face: { hero: 'cry' }, text: '一晩かけて、<em>全部</em>掘り直した。' },
      { who: 'saeki', put: { saeki: 'side' }, text: '参謀長どの。その地図、<em>さかさま</em>です。' },
      { who: 'kujo_gozo', face: { kujo_gozo: 'shock', hero: 'shock' }, text: '…………。' },
      { who: 'kujo_gozo', face: { kujo_gozo: 'base' }, text: '元に戻せ。<em>気合いで</em>。' },
      { who: 'hero', face: { hero: 'cry' }, text: '<em>もう一晩</em>……。' },
    ],
    reward: { stamina: -20, text: '二晩続けて、<em>穴を掘った</em>……。体力 -20' },
  },
  { // 近道。雪の北方では出ない
    isWarmOnly: true,
    pages: [
      { who: 'kujo_gozo', text: '回り道など、<em>臆病者の道</em>だ！ 本官に続け！' },
      { who: 'kuroda', put: { hirata: 'off', kujo_gozo: 'edge', kuroda: 'mid' }, text: 'そちらは、<em>沼</em>です。' },
      { who: 'kujo_gozo', move: 'jump', text: '沼など、<em>気の持ちよう</em>である！' },
      { put: { kuroda: 'off', kujo_gozo: 'sunk' }, face: { kujo_gozo: 'shock' }, text: '<em>ずぶ、ずぶ、ずぶ</em>。' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '参謀長！ <em>沈んでます</em>！' },
      { who: 'kujo_gozo', face: { kujo_gozo: 'base' }, text: '沈んでおらん。……<em>低く構えて</em>おるのだ。' },
      { who: 'kuroda', put: { kuroda: 'side' }, text: '……綱を持ってこい。<em>引き上げる</em>。' },
    ],
    reward: { stamina: -15, luck: -1, face: { hero: 'cry' }, text: '全員、<em>泥まみれ</em>だ……。体力 -15 ツキ -1' },
  },
  { // 手本を見せる
    pages: [
      { who: 'kujo_gozo', text: '腕立て伏せ、<em>千回</em>！ 本官が手本を見せる！' },
      { who: 'hirata', face: { hirata: 'smirk' }, move: 'jump', text: 'おおっ、今日は<em>自分で</em>やるんスか！' },
      { who: 'kujo_gozo', put: { kujo_gozo: 'low' }, text: '一！ 二！ ……<em>さ……</em>。' },
      { put: { kujo_gozo: 'flat' }, face: { kujo_gozo: 'cry', hero: 'shock', hirata: 'shock' }, text: '参謀長は、<em>動かなくなった</em>。' },
      { who: 'hero', face: { hero: 'base' }, text: '……<em>三回目</em>、いってないぞ。' },
      { who: 'kuroda', put: { hirata: 'off', kuroda: 'side' }, text: '担架だ。……<em>丁重に</em>運べ。' },
      { who: 'unique_shortstop', put: { kujo_gozo: 'off', unique_shortstop: 'stand' }, face: { unique_shortstop: 'smirk', hero: 'smirk' }, move: 'jump', text: '丁重に、<em>遠くまで</em>運ぶっす！' },
    ],
    reward: { stamina: -5, morale: 10, put: { hirata: 'meet' }, face: { hirata: 'smirk' }, text: '残りの千回は、<em>なしになった</em>！ 体力 -5 士気 +10' },
  },
];

export const KIAI_SCENES = ORDERS.map(({ pages, ...order }) => ({
  weeks: { from: 1, to: 200 },
  ...order,
  pages: OPENING,
  outcomeOf: ({ eventCounts }) => (eventCounts?.kiai ? 'hit' : 'first'),
  outcomes: { hit: { pages: [...ARRIVAL, ...pages] }, first: { pages: [WARNING, ...ARRIVAL, ...pages] } },
}));
