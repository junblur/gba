// 第3戦（76週）の、鉄甲連隊との会話。試合の直前（ROAST_SCENES）と、すぐあと（TRUTH_SCENES）に1回ずつ起きる
// 轟が戦車を失う話（tank_scenes.js と convoy_scenes.js）の結び。黒田が黙りこむわけは、ここでは明かさない（kuroda_scenes.js の3回目）
// 試合後は、試合の結果（win・lose・draw）と、西方で最初の3台とも見たかで変わる。書き方は events.js の説明と同じ
const TODOROKI = 'todoroki';
const KITOU = 'kitou';
const FIRST_TANKS = 3;

export const ROAST_SCENES = [
  {
    place: 'west',
    pages: [
      { put: { hero: 'back', hirata: 'side' }, text: '御前試合の朝。<em>鉄甲連隊</em>の兵が、ずらりと並んでいる。' },
      { who: TODOROKI, put: { todoroki: 'edge' }, face: { todoroki: 'smirk' }, text: 'よう、補給隊！ <em>待ってた</em>ぞ！' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '轟さん！ <em>八台目</em>は、どこッスか？' },
      { who: TODOROKI, face: { todoroki: 'base' }, text: '……今日は、<em>野球</em>をしに来た。' },
      { who: KITOU, put: { kitou: 'mid' }, face: { kitou: 'smirk', hirata: 'shock', hero: 'shock' }, move: 'jump', text: '<em>わっはっは</em>！ もう貸してもらえんのだろうが！' },
      { who: KITOU, face: { hirata: 'base', hero: 'base' }, text: 'わしは軍曹の<em>鬼頭</em>だ。こいつとは同期よ！' },
      { who: KITOU, face: { kitou: 'kiai' }, move: 'jump', text: '見ろ！ <em>戦車を七台も捨てた男</em>だ！' },
      { text: '連隊の兵が、<em>どっと</em>笑った。' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '捨てたんじゃないッス！ <em>轟さんは</em>……！' },
      { who: TODOROKI, text: '……いいんだ。<em>七台</em>は、本当だ。' },
      { face: { kitou: 'base', hirata: 'base' }, text: '轟は、それきり<em>言い返さなかった</em>。' },
      { who: 'hero', face: { hero: 'kiai' }, text: '……続きは、<em>試合</em>でお願いします。' },
      { who: KITOU, face: { kitou: 'kiai' }, move: 'jump', text: 'おう！ わしは<em>直球</em>しか打たんわ！' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '打つ球、<em>自分で</em>教えてくれたッス……。' },
    ],
    reward: { morale: 5, face: { hirata: 'kiai' }, text: '笑われた分は、<em>試合で返す</em>！ 士気 +5' },
  },
];

const OPENINGS = {
  win: [
    { who: KITOU, face: { kitou: 'shock' }, text: 'むう……！ <em>まっすぐ</em>、負けたわ！' },
    { who: 'hero', face: { hero: 'smirk' }, text: 'そちらも、<em>気持ちのいい</em>振りでした。' },
  ],
  lose: [
    { who: KITOU, face: { kitou: 'smirk' }, text: 'わっはっは！ <em>わしらの勝ち</em>だ！' },
    { who: 'hero', face: { hero: 'cry' }, text: '<em>一発の重さ</em>に、やられました。' },
  ],
  draw: [
    { who: KITOU, face: { kitou: 'kiai' }, text: '引き分けだと？ <em>もう一回</em>だ！' },
    { who: 'hero', face: { hero: 'smirk' }, text: 'もう、<em>日が暮れ</em>ますよ。' },
  ],
};

const CONFESSION = [
  { put: { todoroki: 'off' }, face: { hero: 'base', kitou: 'base' }, text: '部下に呼ばれて、轟が<em>走っていく</em>。' },
  { who: 'hero', text: '鬼頭軍曹。轟さんは、<em>捨てた</em>んじゃありません。' },
  { who: KITOU, text: '……<em>知っとる</em>わ。同期だろうが。' },
  { who: KITOU, text: 'あいつの記録には、<em>こう</em>書いてある。' },
  { who: KITOU, text: '壊した戦車、七台。……<em>死なせた部下、零</em>。' },
  { face: { hero: 'shock' }, text: 'あたりが、<em>しんと</em>なった。' },
  { who: KITOU, face: { hero: 'base' }, text: 'あんな戦車長は、<em>二人とおらん</em>わ。' },
  { who: 'hero', text: 'それ、<em>本人に</em>言ってあげれば……。' },
  { who: KITOU, face: { kitou: 'shock' }, move: 'jump', text: '<em>言えるか</em>！ 照れるだろうが！' },
  { face: { kitou: 'base' }, text: '黒田軍曹だけが、<em>黙りこんで</em>いた。' },
  { who: 'hero', text: '……<em>軍曹</em>？' },
  { who: 'kuroda', text: '……荷をまとめろ。<em>帰るぞ</em>。' },
  { who: TODOROKI, put: { todoroki: 'edge' }, face: { todoroki: 'smirk' }, text: 'おう、何の話だ？ <em>俺の悪口</em>か！' },
  { who: KITOU, face: { kitou: 'smirk' }, move: 'jump', text: '当たり前だ！ この<em>七台男</em>が！' },
];

// 西方で、最初の3台とも見た人だけ
const WITNESS = [
  { who: TODOROKI, face: { todoroki: 'base' }, text: '……お前らには、<em>最初の三台</em>から見られていたな。' },
  { who: 'hero', face: { hero: 'smirk' }, text: 'はい。橋も、けが人も、<em>牛も</em>です。' },
  { who: TODOROKI, face: { todoroki: 'smirk' }, move: 'jump', text: 'はっはっは！ <em>牛は無事</em>だったろう！' },
];

const HANDSHAKE = { luck: 1, face: { hero: 'smirk' }, text: '二人と<em>固い握手</em>をした。 ツキ +1' };
const WITNESS_REWARD = { luck: 2, face: { hero: 'smirk' }, text: '三台分の<em>縁</em>で、固い握手をした。 ツキ +2' };

const witnessKey = (result) => `${result}Witness`;

export const TRUTH_SCENES = [
  {
    place: 'west',
    outcomeOf: ({ eventFlags, eventCounts }) => {
      const result = eventFlags.thirdMatch;
      return (eventCounts?.tank ?? 0) >= FIRST_TANKS ? witnessKey(result) : result;
    },
    pages: [
      { put: { hero: 'back', kuroda: 'side', kitou: 'mid', todoroki: 'edge' }, text: '試合のあと。両隊が、<em>夕日</em>の中で向かい合った。' },
    ],
    outcomes: Object.fromEntries(Object.entries(OPENINGS).flatMap(([result, opening]) => [
      [result, { pages: [...opening, ...CONFESSION], reward: HANDSHAKE }],
      [witnessKey(result), { pages: [...opening, ...CONFESSION, ...WITNESS], reward: WITNESS_REWARD }],
    ])),
  },
];
