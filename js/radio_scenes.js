// 「大本営発表のラジオ」の会話。南方にいるあいだだけ、何度でも起きる。書き方は events.js の説明と同じ
// 放送は大勝利、目の前は大ピンチ、というずれを見せる。放送の声は音にせず、文だけで見せる
// 国の名前は出さず、「本国」と書く。戦いの終わりは放送させない（最後の知らせは、final_scenes.js のサイレン）
export const RADIO_WEEKS = { from: 41, to: 195 }; // 最後の命令（196週）の前まで
export const RADIO_GUESTS = ['signaler', 'radio', 'plane_1', 'plane_2', 'plane_3']; // 部隊の人ではないので、隊にいるかを調べない
export const RADIO_MATES = ['hirata', 'kuroda', 'saeki', 'gaspar', 'unique_shortstop']; // 全員がそろっているときだけ起きる

const NOISE = { noise: 'static' };
const OVERHEAD = { plane_1: 'over', plane_2: 'over', plane_3: 'over' };
const GONE = { plane_1: 'gone', plane_2: 'gone', plane_3: 'gone' };

// 初めての回。ラジオが直る
const FIRST = [
  { put: { hero: 'back', hirata: 'side', signaler: 'stand', radio: 'ground' }, text: '通信兵が、ボロボロの<em>ラジオ</em>を修理した。' },
  { who: 'signaler', face: { signaler: 'smirk' }, move: 'jump', text: '直りました！ <em>本国の放送</em>が、入ります！' },
  { ...NOISE, text: '『ザザッ……<em>大本営発表</em>。我ガ軍ハ敵機動部隊ヲ撃滅シ、連戦連勝中ナリ！』' },
  { who: 'hirata', face: { hirata: 'smirk' }, move: 'jump', text: 'おおっ、<em>勝ってる</em>ッス！' },
  { noise: 'plane', put: OVERHEAD, face: { signaler: 'shock', hirata: 'shock' }, text: '……だが、頭上には<em>敵機</em>が、我が物顔で飛び交っている。' },
  { who: 'hero', text: '……あれは、<em>どこの飛行機</em>だ？' },
];
// 2回目から
const AGAIN = [
  { put: { hero: 'back', hirata: 'side', signaler: 'stand', radio: 'ground' }, text: '通信兵の<em>ラジオ</em>が、また鳴りだした。' },
  { ...NOISE, text: '『ザザッ……<em>大本営発表</em>。』' },
  { who: 'hirata', face: { hirata: 'smirk' }, text: 'しーっ、<em>始まる</em>ッス！' },
];

const GOOD_ENDS = [
  { // 全滅にしては
    keepsPlanes: true,
    pages: [
      { ...NOISE, text: '『敵機ハ、<em>全滅セリ</em>！』' },
      { who: 'hirata', face: { hirata: 'smirk' }, move: 'jump', text: '全滅！ もう<em>安心</em>ッスね！' },
      { who: 'kuroda', put: { ...OVERHEAD, signaler: 'off', kuroda: 'stand' }, text: '……<em>一つ、二つ、三つ</em>。' },
      { who: 'hero', text: '何を、<em>数えてる</em>んですか。' },
      { who: 'kuroda', face: { kuroda: 'kiai', hirata: 'shock' }, move: 'jump', text: '全滅にしては、<em>多いな</em>。全員、壕へ入れ。' },
      { noise: 'bomb', shakes: true, put: { ...GONE, hero: 'duck', hirata: 'duck', kuroda: 'cover' }, face: { hero: 'shock', kuroda: 'base' }, text: '爆弾は、<em>だれもいない</em>広場に落ちた。' },
      { who: 'hirata', put: { hero: 'back', hirata: 'side', kuroda: 'stand' }, face: { hero: 'base', hirata: 'base' }, text: '……放送より、<em>隊長の指</em>ッスね。' },
    ],
    reward: { luck: 1, face: { hero: 'smirk', hirata: 'smirk' }, text: '早めに隠れて、<em>助かった</em>。ツキ +1' },
  },
  { // 雑音の向こう
    pages: [
      { ...NOISE, text: '『ザザッ……<em>ザザザッ</em>……』' },
      { who: 'signaler', face: { signaler: 'cry', hirata: 'base' }, text: 'だめです。<em>雑音</em>だけです。' },
      { who: 'unique_shortstop', put: { signaler: 'off', unique_shortstop: 'stand' }, text: 'こういうのは、つまみを<em>ちょいと</em>回すんすよ。' },
      { noise: 'game', face: { hero: 'shock', hirata: 'shock', unique_shortstop: 'shock' }, text: '『……！ ……<em>！！</em>』 知らない言葉と、大きな歓声。' },
      { who: 'gaspar', put: { hirata: 'off', gaspar: 'side' }, face: { gaspar: 'smirk' }, text: 'コレ、<em>ヤキュウ</em>。' },
      { who: 'hero', face: { hero: 'base', unique_shortstop: 'base' }, text: '敵の国の、<em>野球</em>か……。' },
      { text: '言葉は、だれにも分からない。それでも、<em>打った音</em>だけは分かった。' },
      { who: 'saeki', put: { unique_shortstop: 'off', saeki: 'stand' }, face: { saeki: 'smirk' }, text: '……今のは、<em>いい当たり</em>だ。' },
    ],
    reward: { morale: 10, face: { hero: 'smirk' }, text: '全員で、<em>最後まで</em>聞き入った。士気 +10' },
  },
  { // 第一補給隊発表
    pages: [
      { ...NOISE, text: '『我ガ軍ハ、<em>連戦連勝中</em>ナリ！』' },
      { who: 'unique_shortstop', put: { signaler: 'off', unique_shortstop: 'stand' }, face: { unique_shortstop: 'smirk' }, text: 'それなら、<em>うちも</em>発表するっす。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'kiai' }, move: 'jump', text: '第一補給隊ハ、本日、<em>芋ヲ撃滅</em>セリ！' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '我ガ方ノ損害、<em>鍋一ツ</em>！ 焦げたッス！' },
      { who: 'kuroda', put: { unique_shortstop: 'off', kuroda: 'stand' }, face: { hirata: 'base' }, text: '……戦果は、正しく報告しろ。芋は、<em>まだ二つ</em>ある。' },
      { who: 'gaspar', put: { kuroda: 'off', gaspar: 'stand' }, face: { gaspar: 'smirk' }, text: 'ノコリ、ワタシ、<em>ゲキメツ</em>。' },
    ],
    reward: { stamina: 5, morale: 5, face: { hero: 'smirk', hirata: 'smirk' }, text: '笑って、芋を<em>平らげた</em>。体力 +5 士気 +5' },
  },
];

const BAD_ENDS = [
  { // 万歳
    pages: [
      { ...NOISE, text: '『<em>制空権</em>ハ、我ニアリ！』' },
      { who: 'hirata', put: { hirata: 'meet', signaler: 'edge', radio: 'aside' }, face: { hirata: 'smirk' }, move: 'jump', text: '空は、うちのものッス！ <em>ばんざーい</em>！' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '平田、<em>外へ出るな</em>！' },
      { noise: 'plane', put: { plane_1: 'over' }, face: { hirata: 'shock', signaler: 'shock' }, text: '『<em>ブウウウン</em>……！』' },
      { who: 'hirata', face: { hirata: 'cry' }, move: 'shiver', text: '……<em>よそ</em>の飛行機ッス！' },
      { who: 'unique_shortstop', put: { signaler: 'off', unique_shortstop: 'edge' }, face: { unique_shortstop: 'kiai' }, move: 'jump', text: '見りゃ分かるっすよ！ <em>走るっす</em>！' },
    ],
    reward: { stamina: -10, face: { hero: 'cry', hirata: 'cry' }, text: '敵機に追われて、<em>逃げ回った</em>。体力 -10' },
  },
  { // 潤沢ナリ
    pages: [
      { ...NOISE, text: '『前線ノ兵糧ハ、<em>潤沢</em>ナリ！』' },
      { who: 'saeki', put: { signaler: 'off', saeki: 'stand' }, face: { hirata: 'base' }, text: '潤沢……。<em>どこの前線</em>だろうな。' },
      { face: { hero: 'shock', hirata: 'shock' }, text: '翌日。届くはずの<em>米</em>が、減っていた。' },
      { who: 'signaler', put: { saeki: 'off', signaler: 'stand' }, face: { signaler: 'cry' }, text: '司令部からです。『兵糧は足りていると、<em>放送で聞いた</em>』。' },
      { who: 'unique_shortstop', put: { signaler: 'off', unique_shortstop: 'stand' }, face: { unique_shortstop: 'kiai' }, move: 'jump', text: '自分で流して、<em>自分で信じた</em>んすか！' },
      { who: 'gaspar', put: { unique_shortstop: 'off', gaspar: 'stand' }, face: { gaspar: 'cry' }, text: 'コメ、ホウソウニ、<em>タベラレタ</em>。' },
    ],
    reward: { food: -8, face: { hero: 'cry', hirata: 'cry' }, text: '補給を、<em>減らされた</em>。食糧 -8' },
  },
  { // 名誉ノ全滅。初めての回には出さない
    visits: { from: 1, to: Infinity },
    onceFlag: 'hasHeardOwnLoss',
    pages: [
      { ...NOISE, face: { signaler: 'shock' }, text: '『南方ノ第一補給隊ハ、<em>名誉ノ全滅</em>ヲ遂ゲタリ。』' },
      { who: 'hirata', face: { hirata: 'shock' }, text: '……<em>うち</em>ッスか？' },
      { who: 'hero', text: '<em>うち</em>だ。' },
      { who: 'hirata', move: 'jump', text: '自分、<em>生きてる</em>ッスよね？ つねってほしいッス。' },
      { who: 'saeki', put: { signaler: 'off', saeki: 'near' }, text: '……<em>家でも</em>、聞いているかもしれない。' },
      { face: { hirata: 'base', saeki: 'cry' }, text: 'だれも、<em>笑わなくなった</em>。' },
      { face: { saeki: 'base' }, text: '佐伯は、その場で手紙を書き始めた。『<em>生きている</em>。』' },
      { who: 'kuroda', put: { kuroda: 'edge' }, text: '放送は、放っておけ。……<em>全員、いるな</em>。' },
      { who: 'hirata', face: { hirata: 'kiai' }, text: '<em>いる</em>ッス。' },
      { who: 'saeki', text: '……<em>います</em>。' },
    ],
    reward: { morale: -8, text: '<em>手紙</em>を、全員で書いた。士気 -8' },
  },
];

// 初めての回で見えた敵機は、話が始まるときに飛び去る
const clearSky = ([page, ...rest]) => [{ ...page, put: { ...GONE, ...page.put } }, ...rest];
const mark = (scenes, isGood) => scenes.map(({ pages, keepsPlanes, ...scene }) => ({
  weeks: RADIO_WEEKS,
  ...scene,
  isGood,
  pages: [],
  outcomeOf: ({ eventCounts }) => (eventCounts?.radio ? 'hit' : 'first'),
  outcomes: { hit: { pages: [...AGAIN, ...pages] }, first: { pages: [...FIRST, ...(keepsPlanes ? pages : clearSky(pages))] } },
}));
export const RADIO_SCENES = [...mark(GOOD_ENDS, true), ...mark(BAD_ENDS, false)];
