// 泉水とテイムの、投手どうしの話。「夜明けの決闘」→「煙草と口笛」の順に1回ずつ起き、決闘のあとは「今日のエース」が何度でも起きる
// 書き方は events.js の説明と同じ。泉水はていねいで少しずるく、朝に弱い。テイムの一人称は「僕」。国の名前は出さない
const PITCHER = 'unique_pitcher';
const RIVALS = { [PITCHER]: 'facing', teim: 'edge' };

// 夜明けの決闘
export const DUEL_SCENES = [
  {
    place: 'depot',
    pages: [
      { who: 'teim', put: { hero: 'back', hirata: 'side', ...RIVALS }, text: 'やあ、泉水。次の先発は、<em>僕</em>だ。' },
      { who: PITCHER, face: { [PITCHER]: 'smirk' }, text: 'おや。<em>私も</em>、そのつもりでしたよ。' },
      { who: 'teim', face: { teim: 'kiai' }, text: 'なら、西部の流儀だ。<em>夜明けに、決闘</em>しよう。' },
      { who: 'hirata', face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: 'け、決闘！？ <em>撃ち合い</em>ッスか！？' },
      { who: 'teim', face: { teim: 'smirk' }, text: '投げ合いさ。的に多く当てたほうが、<em>勝ち</em>だ。' },
      { who: PITCHER, face: { [PITCHER]: 'shock', hirata: 'base', hero: 'base' }, text: '……<em>夜明け</em>、ですか。' },
      { put: { hero: 'off', hirata: 'off', [PITCHER]: 'off', teim: 'duel' }, face: { teim: 'kiai' }, text: '夜明け。テイムは、<em>一人で</em>立っていた。' },
      { who: 'teim', face: { teim: 'base' }, text: '……<em>来ないな</em>。' },
      { text: '朝が過ぎ、<em>昼になった</em>。' },
      { who: PITCHER, put: { hero: 'back', hirata: 'side', ...RIVALS }, face: { [PITCHER]: 'base' }, text: 'おはようございます。……<em>いい朝</em>ですね。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '<em>もう昼</em>ッス！！' },
      { who: 'teim', face: { teim: 'cry' }, move: 'shiver', text: '待ちくたびれて……<em>肩が、冷えたよ</em>。' },
      { who: PITCHER, face: { [PITCHER]: 'smirk', hirata: 'base' }, text: 'おや。それは<em>お気の毒に</em>。では、始めましょうか。' },
      { who: 'hero', face: { hero: 'shock' }, text: '……まさか、<em>わざと</em>ですか？' },
      { who: PITCHER, face: { [PITCHER]: 'base' }, text: 'いえ。<em>本当に、寝坊</em>です。' },
      { put: { hirata: 'off', kuroda: 'side' }, face: { hero: 'base', teim: 'base' }, text: '勝負は、五対五の<em>引き分け</em>だった。' },
      { who: 'kuroda', text: '先発は、<em>その日の調子</em>で決める。以上だ。' },
      { who: 'teim', face: { teim: 'smirk' }, text: '次は、<em>昼に決闘</em>しよう。' },
      { who: PITCHER, face: { [PITCHER]: 'smirk' }, text: 'ええ。<em>昼過ぎ</em>なら、必ず。' },
    ],
    reward: { grows: [{ id: PITCHER, stats: { control: 3 } }, { id: 'teim', stats: { staminaStat: 3 } }], face: { hero: 'smirk' }, text: '泉水の<em>制球 +3</em>、テイムの<em>持久力 +3</em>！' },
  },
];

// 煙草と口笛。決闘のあと
export const WHISTLE_SCENES = [
  {
    place: 'depot_night',
    pages: [
      { put: { [PITCHER]: 'stand', teim: 'stand' }, text: '夜の補給基地。泉水とテイムが、<em>見張り</em>に立っている。' },
      { who: PITCHER, text: '眠いですね。……<em>一服</em>、いかがです？' },
      { who: 'teim', lit: [PITCHER], text: 'ありがとう。でも僕は、<em>口笛</em>でいい。' },
      { text: '<em>荒野の歌</em>が、夜の基地に流れた。' },
      { who: PITCHER, text: '……いい曲ですね。<em>故郷の歌</em>ですか。' },
      { who: 'teim', text: '<em>牛が眠る歌</em>さ。一人で夜番をするとき、いつも吹いた。' },
      { who: PITCHER, text: '一人は、<em>さびしく</em>なかったですか。' },
      { who: 'teim', face: { teim: 'smirk' }, text: 'さびしかったさ。……だから、<em>吹いた</em>んだ。' },
      { lit: [], text: '泉水は、煙草の火を<em>そっと消した</em>。' },
      { who: PITCHER, face: { [PITCHER]: 'smirk' }, text: 'では今夜は、<em>二人分</em>お願いします。' },
      { who: 'teim', face: { teim: 'base' }, text: '君も、<em>吹く</em>かい？' },
      { who: PITCHER, text: '私は、<em>聞く係</em>ですよ。' },
      { put: { hero: 'back', hirata: 'side', ...RIVALS }, face: { [PITCHER]: 'base' }, text: '空が白むまで、泉水は<em>一度も眠らなかった</em>。' },
      { who: 'hirata', face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: '泉水さんが、<em>朝に起きてる</em>ッス！！' },
      { who: PITCHER, face: { [PITCHER]: 'smirk', teim: 'smirk' }, text: 'ええ。では、<em>おやすみなさい</em>。' },
    ],
    reward: { morale: 5, luck: 1, face: { hero: 'smirk', hirata: 'smirk' }, text: '<em>いい夜</em>だった。士気 +5 ツキ +1' },
  },
];

// 今日のエース。出だしはいつも同じで、良い話か悪い話かは最後までわからない
const OPENING = [
  { who: 'teim', put: { hero: 'back', hirata: 'side', ...RIVALS }, text: 'やあ、泉水。<em>今日の勝負</em>は、何にする？' },
  { who: PITCHER, face: { [PITCHER]: 'smirk' }, text: 'おや。<em>今日も</em>、やりますか。' },
  { who: 'hirata', text: 'また<em>始まった</em>ッス……。' },
];

const CONTESTS = [
  { // 早起き
    pages: [
      { who: 'teim', face: { teim: 'smirk' }, text: '<em>早起き</em>で、どうだい？' },
      { who: PITCHER, face: { [PITCHER]: 'base' }, text: '<em>棄権</em>します。' },
      { who: 'hirata', face: { hirata: 'shock', teim: 'shock' }, move: 'jump', text: '負けるのだけは、<em>早い</em>ッス！！' },
    ],
    reward: { morale: 5, face: { hero: 'smirk', hirata: 'smirk', teim: 'smirk', [PITCHER]: 'smirk' }, text: '隊に、<em>笑い</em>が広がった。士気 +5' },
  },
  { // 的当て
    isWarmOnly: true,
    pages: [
      { who: 'teim', face: { teim: 'kiai' }, text: 'あの<em>高い木の枝</em>に、当てたほうが勝ちだ。' },
      { who: PITCHER, face: { [PITCHER]: 'kiai' }, text: 'では、<em>同時に</em>いきましょう。' },
      { face: { hero: 'shock', hirata: 'shock', teim: 'shock', [PITCHER]: 'shock' }, gift: 'fruit', text: '二人の球が枝に当たり、<em>くだものが降ってきた</em>。' },
      { who: 'hirata', face: { hirata: 'smirk' }, move: 'jump', text: '<em>自分の勝ち</em>ッス！ 全部拾ったッス！' },
    ],
    reward: { food: 10, gift: null, face: { hero: 'smirk', teim: 'smirk', [PITCHER]: 'smirk' }, text: '<em>みんなで</em>分けた！ 食糧 +10' },
  },
  { // じっとしている勝負
    pages: [
      { who: PITCHER, text: '先に<em>動いたほうが負け</em>、で。' },
      { who: 'teim', face: { teim: 'kiai' }, text: '望むところだ。……<em>まばたき</em>も、しないよ。' },
      { text: '一時間、二時間。泉水は、<em>ぴくりとも動かない</em>。' },
      { who: 'teim', face: { teim: 'shock' }, text: '……待ってくれ。彼、<em>寝てないか</em>？' },
      { who: 'hero', face: { hero: 'smirk' }, text: '……つられて、<em>眠くなってきた</em>。' },
    ],
    reward: { stamina: 10, face: { hirata: 'smirk', teim: 'smirk' }, text: '<em>全員で、昼寝</em>をした。体力 +10' },
  },
  { // 早食い
    pages: [
      { who: 'teim', face: { teim: 'smirk' }, text: '<em>握り飯の早食い</em>は、どうだい？' },
      { who: PITCHER, text: 'いいですね。<em>審判</em>は、平田君で。' },
      { text: '二人は、あっという間に<em>たいらげた</em>。' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '速すぎて、<em>見えなかった</em>ッス。もう一回ッス！' },
      { who: 'hero', face: { hero: 'shock' }, text: '……<em>平田も</em>、食べてないか？' },
    ],
    reward: { food: -5, face: { hero: 'cry', hirata: 'shock' }, text: '<em>明日の分</em>まで消えた……。食糧 -5' },
  },
  { // 石投げ
    pages: [
      { who: PITCHER, text: '<em>石を遠くへ</em>投げたほうが勝ち、で。' },
      { who: 'teim', face: { teim: 'kiai' }, move: 'jump', text: 'それっ！ ……<em>どうだい</em>、あの丘の向こうだ。' },
      { face: { hero: 'shock', hirata: 'shock', teim: 'shock', [PITCHER]: 'shock' }, text: '丘の向こうで、<em>鍋のひっくり返る音</em>がした。' },
      { who: 'kuroda', put: { hirata: 'off', kuroda: 'side' }, face: { kuroda: 'kiai' }, text: '……<em>全員、走ってこい</em>。' },
      { who: PITCHER, text: '引き分け、ということで……<em>だめですか</em>。' },
    ],
    reward: { stamina: -5, face: { hero: 'cry', teim: 'cry', [PITCHER]: 'cry' }, text: '日暮れまで、<em>走らされた</em>……。体力 -5' },
  },
];

export const ACE_SCENES = CONTESTS.map(({ pages, ...contest }) => ({ weeks: { from: 1, to: 200 }, ...contest, pages: [...OPENING, ...pages] }));
