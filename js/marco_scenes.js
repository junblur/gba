// 脱走常習の捕虜マルコの話「またお世話になります」の会話。書き方は events.js の説明と同じ
// 初対面（1回目）→ 短い話を3つ（6つから、まだ見ていないもの）→ 最終回（5回目）。最終回のあとは、もう来ない
// 口調の決まり（作者の指定）: 一人称は「私」。文の終わりの「です」だけ「デース！」と書く。すぐパスタを茹でようとする。国の名前は出さない
// 立ち絵のほかに、鍋（pot）・干した麺（noodles）・抜け穴（hole）が出る
export const MARCO_VISITS = 5; // 5回で終わり、そのあとは来ない（8つの話から、見ていないものが出る）
export const MARCO_GUESTS = ['marco', 'pot', 'noodles', 'hole']; // 部隊の人ではないので、隊にいるかを調べない

const EVERY_WEEK = { weeks: { from: 1, to: 200 } };
const FIRST = { ...EVERY_WEEK, visits: { from: 0, to: 0 } };
const AGAIN = { ...EVERY_WEEK, visits: { from: 1, to: 3 }, place: 'depot' };
const LAST = { ...EVERY_WEEK, visits: { from: 4, to: 4 }, place: 'depot_night' };

// 良い話か悪い話か、最後までわからないよう、出だしはいつも同じにする
const OPENING = [
  { put: { hero: 'stand', pot: 'stove' }, text: '見張り小屋から、<em>湯気</em>が上がっている。' },
  { who: 'marco', put: { marco: 'stand' }, face: { marco: 'smirk' }, move: 'jump', text: 'どうも、マルコ、<em>デース！</em> また捕まりました！' },
];

const MEETING = {
  pages: [
    { put: { hero: 'back', hirata: 'side', pot: 'fire' }, text: '林の奥から、<em>湯気</em>が上がっている。' },
    { who: 'hirata', put: { marco: 'edge' }, face: { hirata: 'shock' }, move: 'jump', text: 'て、<em>敵兵</em>ッス！ ……鍋、かき混ぜてるッス。' },
    { who: 'marco', face: { marco: 'smirk' }, text: 'どうも、マルコ、<em>デース！</em> 今、茹でごろデース！' },
    { who: 'hero', text: 'お前、敵だろ。<em>逃げない</em>のか？' },
    { who: 'marco', face: { marco: 'kiai' }, move: 'jump', text: '逃げたら、麺がのびます。それは、<em>罪</em>デース！' },
    { who: 'kuroda', put: { kuroda: 'mid' }, face: { hirata: 'base' }, text: '……捕虜にする。<em>鍋も</em>、持ってこい。' },
    { put: { marco: 'off', pot: 'off', kuroda: 'off' }, face: { hero: 'shock', hirata: 'shock' }, text: '翌朝、縄はきれいに畳まれ、<em>置き手紙</em>が一枚。' },
    { text: '『お世話になりました。<em>塩</em>が足りないデース！』' },
  ],
  reward: { morale: 5, face: { hero: 'smirk', hirata: 'smirk' }, text: '部隊じゅうが<em>笑った</em>。士気 +5' },
};

const GOOD_VISITS = [
  {
    onceFlag: 'hasMarcoSpoon',
    pages: [
      ...OPENING,
      { put: { marco: 'off', pot: 'off' }, text: '翌朝、マルコは<em>消えていた</em>。……と思ったら、走って戻ってきた。' },
      { who: 'hirata', put: { hirata: 'near', marco: 'stand' }, face: { hirata: 'shock', marco: 'shock' }, move: 'jump', text: '脱走した人が、<em>戻ってきた</em>ッス！' },
      { who: 'marco', face: { marco: 'kiai' }, text: '<em>木べら</em>を忘れました！ あれは、命の次に大事デース！' },
      { who: 'hero', text: '<em>命</em>を先に守れよ。' },
      { who: 'marco', face: { marco: 'smirk' }, move: 'jump', text: 'おわびに、<em>粉</em>を一袋。では、また脱走デース！' },
    ],
    reward: { food: 10, put: { marco: 'off' }, face: { hero: 'smirk', hirata: 'smirk' }, text: '<em>小麦粉</em>を一袋もらった！ 食糧 +10' },
  },
  {
    onceFlag: 'hasMarcoHole',
    pages: [
      ...OPENING,
      { put: { marco: 'off', pot: 'off', hole: 'ground' }, text: '翌朝。寝床の下に、<em>大きな穴</em>が開いている。' },
      { who: 'saeki', put: { saeki: 'side', marco: 'hole' }, face: { marco: 'cry' }, text: '見事な<em>抜け穴</em>だな。……おや、まだ中にいるぞ。' },
      { who: 'marco', text: '掘りすぎて、<em>出られない</em>デース！' },
      { who: 'kuroda', put: { hero: 'back', kuroda: 'mid' }, text: '……いい深さだ。<em>防空壕</em>に使う。' },
      { who: 'marco', face: { marco: 'smirk' }, text: 'では、お代は、鍋ひとつ分の<em>お湯</em>デース！' },
    ],
    reward: { luck: 1, face: { hero: 'smirk', saeki: 'smirk' }, text: '立派な<em>防空壕</em>が増えた！ ツキの星 +1' },
  },
  {
    onceFlag: 'hasMarcoSoup',
    pages: [
      ...OPENING,
      { who: 'gaspar', put: { gaspar: 'side' }, face: { gaspar: 'smirk' }, text: 'ナベ、<em>イイニオイ</em>。ダレ、ツクッタ？' },
      { who: 'marco', move: 'jump', text: '私デース！ 皆さんの汁に、<em>麺</em>を入れました！' },
      { who: 'hero', face: { hero: 'kiai' }, move: 'jump', text: '<em>勝手に</em>入れるな！' },
      { who: 'hero', face: { hero: 'shock' }, text: '……<em>うまい</em>な、これ。' },
      { who: 'gaspar', text: '<em>オカワリ</em>。' },
      { who: 'marco', text: 'おかわりは、<em>脱走のあと</em>デース！' },
    ],
    reward: { stamina: 10, face: { hero: 'smirk' }, text: '腹いっぱい<em>食べた</em>！ 体力 +10' },
  },
];

const BAD_VISITS = [
  {
    onceFlag: 'hasMarcoGrandma',
    pages: [
      ...OPENING,
      { who: 'marco', put: { hirata: 'side' }, face: { marco: 'cry' }, text: 'この味は、<em>おばあちゃん</em>の味デース……。' },
      { who: 'hirata', face: { hirata: 'cry' }, move: 'jump', text: 'うぅっ……！ <em>会いたい</em>ッスよね……！' },
      { put: { marco: 'off', pot: 'off' }, text: '平田が涙をふくと、マルコがいない。<em>鍋もない</em>。' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '平田！ <em>縄</em>は!?' },
      { who: 'hirata', text: '泣くのに邪魔だろうって、<em>ほどいてあげた</em>ッス！' },
    ],
    reward: { stamina: -5, face: { hero: 'cry' }, text: '全員で、<em>一晩じゅう</em>捜した……。体力 -5' },
  },
  {
    onceFlag: 'hasMarcoNoodles',
    pages: [
      ...OPENING,
      { put: { noodles: 'rope' }, text: '物干し綱に、<em>白くて長いもの</em>がずらりと並んでいる。' },
      { who: 'unique_shortstop', put: { hero: 'back', unique_pitcher: 'side', pot: 'off', marco: 'middle', unique_shortstop: 'edge' }, face: { unique_shortstop: 'shock' }, move: 'jump', text: '洗濯物っすか？ ……これ、全部、<em>麺</em>っすよ！' },
      { who: 'marco', text: '隊の<em>粉</em>、全部、麺にしました！ 干せば、完成デース！' },
      { face: { hero: 'shock', unique_pitcher: 'shock', marco: 'shock' }, text: '……<em>ぽつり</em>。雨が降ってきた。' },
      { who: 'unique_pitcher', put: { noodles: 'off' }, face: { unique_pitcher: 'cry' }, text: 'ご報告します。食糧が、<em>溶けています</em>。' },
      { who: 'marco', face: { marco: 'cry' }, move: 'jump', text: '私も、<em>泣きたい</em>デース！' },
    ],
    reward: { food: -5, face: { hero: 'cry', unique_shortstop: 'cry' }, text: '粉が<em>だめ</em>になった……。食糧 -5' },
  },
  {
    onceFlag: 'hasMarcoCoat',
    pages: [
      ...OPENING,
      { put: { marco: 'off', pot: 'off', unique_shortstop: 'stand' }, text: '夕暮れの門を、<em>襟を立てた軍曹</em>が通る。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'smirk' }, text: '軍曹、<em>お出かけ</em>っすか！ お疲れさまっす！' },
      { text: '『うむ。<em>塩</em>を買いに行く、デース！』' },
      { who: 'kuroda', put: { hero: 'back', kuroda: 'side' }, face: { unique_shortstop: 'shock' }, text: '……おい。<em>上着</em>を知らんか。' },
      { who: 'unique_shortstop', face: { hero: 'shock' }, text: '……この汗は、<em>西日</em>のせいっす。' },
    ],
    reward: { morale: -5, face: { hero: 'cry', unique_shortstop: 'cry' }, text: '<em>敬礼で</em>見送ってしまった……。士気 -5' },
  },
];

const FAREWELL = {
  pages: [
    { put: { hero: 'back', hirata: 'side' }, text: '夜更け。逃げたはずのマルコが、<em>鍋も持たずに</em>走ってきた。' },
    { who: 'marco', put: { marco: 'edge' }, face: { marco: 'shock' }, move: 'jump', text: '今夜、ここは<em>危ない</em>デース！ 早く、逃げてください！' },
    { who: 'hirata', face: { hero: 'shock', hirata: 'shock' }, move: 'jump', text: '鍋がないッス！ ……これ、<em>本気</em>ッスよ！' },
    { who: 'kuroda', put: { kuroda: 'mid' }, face: { kuroda: 'kiai' }, text: '……<em>全員</em>、起こせ。すぐ移る。' },
    { face: { kuroda: 'base', marco: 'base' }, text: '明け方。元いた場所は、<em>砲弾の穴</em>だらけだった。' },
    { who: 'hero', face: { hero: 'base', hirata: 'base' }, text: 'なんで、<em>敵の俺たち</em>に教えた？' },
    { who: 'marco', text: '皆さん、残さず食べてくれました。<em>敵では、ない</em>デース。' },
    { text: '黒田は<em>縄</em>を取り出し、少し見て、しまった。' },
    { who: 'kuroda', text: '……今日は、<em>捕虜</em>など見ておらん。' },
    { who: 'marco', face: { hirata: 'smirk', marco: 'cry' }, text: '戦争が終わったら、<em>店</em>を開きます。皆さん、お代はタダ、デース！' },
    { who: 'hero', face: { hero: 'smirk' }, text: '大盛りで頼む。……<em>茹でて待ってろ</em>。' },
  ],
  reward: { luck: 1, stamina: 10, face: { marco: 'smirk', kuroda: 'smirk' }, text: 'マルコは、手を振って<em>帰っていった</em>。ツキの星 +1 ／ 体力 +10' },
};

// 「デース！」が、行の終わりで「デー」と「ス！」に割れないようにする
const keepDesu = (page) => ({ ...page, text: page.text.replace(/デース[！。]?/g, '<span class="tk-keep">$&</span>') });

export const MARCO_SCENES = [
  { ...FIRST, ...MEETING },
  ...[...GOOD_VISITS, ...BAD_VISITS].map((scene) => ({ ...AGAIN, ...scene })),
  { ...LAST, ...FAREWELL },
].map((scene) => ({ ...scene, pages: scene.pages.map(keepDesu) }));
