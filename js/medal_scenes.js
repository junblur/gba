// 「勲章授与」の会話。条件を満たして司令本部へ帰ると、九条司が渡しに来る。書き方は events.js の説明と同じ
// 並びは medal_defs.js の AWARDS と同じ。金糸勲章だけは、最終戦のあとの点呼（final_scenes.js）で天城が渡す（GOLD_PAGES）
// 口調の決まり: 九条司は、にこやかで、ていねい。戦場のことを数字でしか知らないので、話がずれる
import { MEDALS } from './medal_defs.js';

export const AWARD_GUESTS = ['kujo_tsukasa']; // 部隊の人ではない
const KUJO = 'kujo_tsukasa';

const OPENING = [
  { put: { hero: 'back', hirata: 'side' }, text: '司令本部へ帰ると、机の上に<em>小さな箱</em>が置いてあった。' },
  { who: KUJO, put: { [KUJO]: 'stand' }, text: 'やあ、ご苦労さま。今日はお茶ではなく、<em>勲章</em>です。' },
  { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'く、<em>勲章</em>ッスか！？' },
];

const TALKS = {
  medal_silver: {
    receiver: 'kuroda',
    morale: 20,
    pages: [
      { who: KUJO, face: { hirata: 'base' }, text: '百週、ですか。数字の上では、<em>六十週で全滅</em>の予定でした。' },
      { who: 'hero', face: { hero: 'shock', hirata: 'shock' }, text: '<em>予定</em>、だったんですか。' },
      { who: KUJO, face: { [KUJO]: 'smirk' }, text: 'ええ。おかげで、書類を<em>全部書き直し</em>です。' },
      { who: 'kuroda', put: { [KUJO]: 'edge', kuroda: 'mid' }, face: { hero: 'base', hirata: 'base' }, text: '……手間を、おかけしましたな。' },
      { who: KUJO, text: 'どういたしまして。では、<em>次の百週</em>も。' },
      { who: 'kuroda', face: { kuroda: 'kiai' }, text: '……言われずとも、<em>全員</em>、生かして帰す。' },
    ],
  },
  medal_curve: {
    receiver: 'unique_pitcher',
    pages: [
      { who: KUJO, face: { hirata: 'base' }, text: '敵を<em>二十人</em>、倒したそうですね。すばらしい。' },
      { who: 'unique_pitcher', put: { unique_pitcher: 'stand', [KUJO]: 'edge' }, text: 'あの……それは、<em>三振の数</em>です。' },
      { who: KUJO, text: '三振。……それは、どういう<em>兵器</em>ですか？' },
      { who: 'unique_pitcher', text: '<em>曲がる球</em>です。だれも、けがをしません。' },
      { who: KUJO, face: { [KUJO]: 'smirk' }, text: 'では、『<em>新兵器</em>』と書いておきます。' },
      { who: 'unique_pitcher', face: { unique_pitcher: 'cry' }, text: '……もう、<em>それでいい</em>です。' },
    ],
  },
  medal_flower: {
    receiver: 'saeki',
    pages: [
      { who: KUJO, face: { hirata: 'base' }, text: '四か所も<em>占領</em>したとか。地図を塗り替えました。' },
      { who: 'saeki', put: { saeki: 'mid', [KUJO]: 'edge' }, face: { saeki: 'shock' }, text: 'それは……<em>試合に、四つ勝った</em>だけだ。' },
      { who: KUJO, text: 'おや。では、そこには<em>だれが</em>？' },
      { who: 'saeki', face: { saeki: 'base' }, text: 'だれもいない。<em>白線</em>が引いてあるだけだ。' },
      { who: KUJO, face: { [KUJO]: 'smirk' }, text: '……もう塗ってしまったので、<em>このまま</em>で。' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '地図に、<em>球場が四つ</em>増えたッス！' },
    ],
  },
  medal_cannon: {
    receiver: 'gaspar',
    pages: [
      { who: KUJO, face: { hirata: 'base' }, text: '<em>砲弾四発</em>を、敵陣の奥へ撃ちこんだと。' },
      { who: 'gaspar', put: { gaspar: 'mid', [KUJO]: 'edge' }, text: 'ソレ、<em>ホームラン</em> デス。' },
      { who: KUJO, face: { [KUJO]: 'smirk' }, text: '弾代の<em>請求書</em>も、お持ちしました。' },
      { who: 'gaspar', text: 'タマ、<em>ヒトツ</em> デス。ヒロッテ、ツカイマシタ。' },
      { who: KUJO, face: { [KUJO]: 'shock' }, text: '一発を四回……？ <em>たいへんな節約</em>です。' },
      { who: 'gaspar', face: { gaspar: 'smirk' }, text: 'フッ……。<em>モッタイナイ</em> デス。' },
    ],
  },
  medal_march: {
    receiver: 'unique_shortstop',
    pages: [
      { who: KUJO, face: { hirata: 'base' }, text: '任務の成功、<em>五十回</em>。記念の賞状です。' },
      { who: 'unique_shortstop', put: { unique_shortstop: 'between', [KUJO]: 'edge' }, face: { unique_shortstop: 'smirk' }, text: 'ありがとうございますっす！ ……ん？ <em>この紙</em>。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'shock' }, move: 'jump', text: '裏に『<em>米 五俵</em>』って書いてあるっす！' },
      { who: KUJO, text: '紙が足りないので、<em>食糧の伝票</em>を使いました。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'kiai' }, move: 'jump', text: 'じゃあ、この五俵は<em>どこへ</em>行ったんすか！？' },
      { who: KUJO, face: { [KUJO]: 'smirk' }, text: '数字の上では、<em>届いています</em>。' },
    ],
  },
  medal_bandage: {
    receiver: 'hirata',
    pages: [
      { who: KUJO, face: { hirata: 'base' }, text: '君たちは、もう<em>十回</em>、亡くなっています。' },
      { who: 'hirata', face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: 'い、<em>生きてる</em>ッス！' },
      { who: KUJO, text: '爆撃のたびに台帳へ書いて、十回<em>消しました</em>。' },
      { who: 'hero', face: { hero: 'base' }, text: '……先に、<em>確かめて</em>ください。' },
      { who: KUJO, face: { [KUJO]: 'smirk', hirata: 'base' }, text: 'では、生きている記念に。箱を<em>どうぞ</em>。' },
      { face: { hirata: 'shock', hero: 'shock', [KUJO]: 'shock' }, noise: 'siren', text: '<em>ウウウウウ……！</em>' },
      { who: 'hirata', face: { hirata: 'cry' }, move: 'shiver', text: '<em>十一回目</em>は、かんべんッスーー！！' },
      { face: { hero: 'base', [KUJO]: 'base' }, text: '……鳴ったのは、<em>正午の知らせ</em>だった。' },
    ],
  },
  medal_unit: { // 十三人は画面に入りきらないので、名前だけを出す
    receiver: 'kuroda',
    pages: [
      { who: KUJO, face: { hirata: 'base' }, text: 'では、授かる方の名を<em>読み上げます</em>。' },
      { who: KUJO, face: { [KUJO]: 'shock' }, text: '赤井男さん。赤井次さん。赤井三さん。……<em>書き間違い</em>ですか？' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '三人とも、<em>本物</em>ッス！' },
      { who: KUJO, face: { [KUJO]: 'base', hirata: 'base' }, text: '見分けは、どこで？' },
      { who: 'hero', text: '……<em>寝癖の数</em>です。' },
      { text: '全員の名を呼び終えるころには、<em>日が暮れていた</em>。' },
      { who: KUJO, text: '……数字では、<em>一個分隊</em>と書くだけなのに。' },
      { who: 'kuroda', put: { [KUJO]: 'edge', kuroda: 'mid' }, text: '名前で呼ぶと、<em>長い</em>でしょう。' },
      { who: KUJO, looks: { [KUJO]: 'kujo_tsukasa_calm' }, text: '……ええ。<em>とても</em>。' },
      { who: 'kuroda', face: { kuroda: 'smirk' }, text: 'この賞は、<em>全員</em>でもらっておきます。' },
    ],
  },
};

// 授かったら、主人公・平田・受け取る人が跳ねて喜ぶ
function sceneOf([id, { receiver, morale, pages }]) {
  const cheers = [...new Set(['hero', 'hirata', receiver])];
  return {
    place: 'hq',
    pages: [...OPENING, ...pages],
    reward: {
      item: { id, count: 1 },
      ...(morale && { morale }),
      cheers,
      face: Object.fromEntries(cheers.map((who) => [who, 'smirk'])),
      text: `<em>${MEDALS[id].name}</em>を、授かった！`,
    },
  };
}

export const AWARD_SCENES = Object.entries(TALKS).map(sceneOf);

// 点呼のあと。平田を呼び戻し、天城が主人公へ渡す
export const GOLD_PAGES = [
  { put: { kuroda: 'off', hirata: 'side' }, face: { amagi: 'base', shishidou: 'base', hero: 'base', hirata: 'base' }, text: '天城が、胸から<em>小さな箱</em>を取り出した。' },
  { who: 'amagi', text: '本部から預かった。……<em>理由の欄</em>が、空いている。' },
  { who: 'hero', text: '何と書けば、よいのでしょう。' },
  { who: 'amagi', face: { amagi: 'smirk' }, text: '私が書こう。『<em>全員で、帰った</em>』。' },
  { who: 'amagi', gift: 'medal_gold', text: '{hero}。……<em>受け取ってくれ</em>。' },
  { who: 'hirata', gift: null, face: { hero: 'cry', hirata: 'smirk' }, text: '{hero}、<em>泣いてる</em>ッスか？' },
  { who: 'hero', text: '……糸が、<em>目にしみただけ</em>だ。' },
];
