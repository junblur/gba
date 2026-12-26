// 「顔が怖い」の会話。南方の島崎曹長が、怒鳴りながら親切にしてくれる。南方にいるときだけ、何度でも起きる。書き方は events.js の説明と同じ
// 出だしはいつも同じで、良い話か悪い話かは最後までわからない
// 口調の決まり: 一人称は「俺」。怒鳴ってから、小声でやさしいことを言う
export const SHIMAZAKI_GUESTS = ['shimazaki']; // 部隊の人ではないので、隊にいるかを調べない

const OPENING = [
  { who: 'shimazaki', put: { hero: 'back', hirata: 'side', shimazaki: 'stand' }, face: { shimazaki: 'kiai', hirata: 'shock' }, move: 'jump', text: 'おい、貴様ら！！ <em>そこを動くな</em>！！' },
  { who: 'hirata', move: 'jump', text: 'し、島崎曹長ッス……！ <em>怒ってる</em>ッス！' },
  { who: 'hero', text: '……いや、いつも<em>あの顔</em>らしいぞ。' },
];

const VISITS = [
  { // 飴
    pages: [
      { who: 'shimazaki', put: { shimazaki: 'near' }, move: 'jump', text: '<em>手を出せ</em>！！' },
      { who: 'hirata', face: { hirata: 'cry' }, move: 'shiver', text: 'な、<em>殴られる</em>ッス……！' },
      { face: { hirata: 'shock', shimazaki: 'base' }, gift: 'candy', text: '平田の手に、<em>飴</em>が一つ落ちた。' },
      { who: 'shimazaki', text: '……疲れたときは、<em>甘い物</em>だ。' },
      { who: 'hirata', face: { hirata: 'smirk' }, gift: null, text: '……<em>もう一つ</em>、いいッスか。' },
      { who: 'shimazaki', face: { shimazaki: 'kiai' }, move: 'jump', text: '<em>二つまで</em>だ！！' },
    ],
    reward: { stamina: 5, morale: 5, face: { hero: 'smirk' }, text: '<em>飴</em>を、二つずつもらった！ 体力 +5 士気 +5' },
  },
  { // 毛布
    pages: [
      { who: 'shimazaki', text: '昨日の夜、<em>腹を出して</em>寝ていたのは誰だ！！' },
      { who: 'hero', face: { hero: 'shock' }, text: '……<em>自分</em>です。' },
      { who: 'shimazaki', put: { shimazaki: 'near' }, face: { shimazaki: 'base', hirata: 'base' }, text: '毛布が落ちていた。……<em>掛けておいたぞ</em>。' },
      { who: 'hero', face: { hero: 'base' }, text: '夢に<em>鬼</em>が出たのは、それか……。' },
    ],
    reward: { stamina: 10, face: { hero: 'smirk', hirata: 'smirk' }, text: '毛布のおかげで、<em>ぐっすり</em>眠れていた！ 体力 +10' },
  },
  { // 手紙
    pages: [
      { who: 'shimazaki', text: 'この手紙を落としたのは、<em>誰だ</em>！！' },
      { who: 'saeki', put: { shimazaki: 'near', saeki: 'edge' }, text: '私です。……<em>娘への手紙</em>です。' },
      { who: 'shimazaki', move: 'jump', text: '中は、<em>読んでおらん</em>！！' },
      { who: 'saeki', face: { shimazaki: 'cry', hirata: 'base' }, text: '……曹長どの、<em>泣いて</em>おられますか。' },
      { who: 'shimazaki', move: 'jump', text: '<em>汗だ</em>！！' },
    ],
    reward: { morale: 10, face: { hero: 'smirk', hirata: 'smirk', saeki: 'smirk' }, text: '手紙は、<em>無事に</em>戻ってきた！ 士気 +10' },
  },
  { // 笑う練習
    pages: [
      { who: 'shimazaki', face: { shimazaki: 'base', hirata: 'base' }, text: '顔が怖いと言われる。……<em>笑う練習</em>をした。' },
      { who: 'hero', text: '<em>見せて</em>ください。' },
      { put: { shimazaki: 'near' }, face: { shimazaki: 'smirk' }, text: '島崎が、<em>ゆっくりと</em>笑った。' },
      { who: 'hirata', face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: '<em>うわあああッス</em>！！' },
      { who: 'hero', put: { hirata: 'off' }, text: '平田が、<em>林の奥まで</em>逃げたぞ。' },
      { who: 'shimazaki', put: { shimazaki: 'stand' }, face: { shimazaki: 'cry' }, text: '……<em>もう、笑わん</em>。' },
    ],
    reward: { morale: -5, face: { hero: 'cry' }, text: '夕方まで、<em>平田を探し回った</em>……。士気 -5' },
  },
  { // 蛇
    pages: [
      { who: 'shimazaki', move: 'jump', text: '動くなと言ったら、<em>動くな</em>！！' },
      { who: 'hirata', put: { hirata: 'leaving' }, move: 'jump', text: '<em>逃げる</em>ッス！！' },
      { put: { hirata: 'fallen', hero: 'fallen' }, face: { hero: 'shock', hirata: 'cry' }, text: '平田が転び、主人公も<em>巻きこまれた</em>。' },
      { who: 'shimazaki', put: { shimazaki: 'near' }, face: { shimazaki: 'base' }, text: '足元に、<em>毒蛇</em>がいたのだ。……もう追い払った。' },
      { who: 'hero', put: { hirata: 'side', hero: 'back' }, face: { hero: 'cry' }, text: '先に、<em>それを</em>言ってください……。' },
    ],
    reward: { stamina: -5, luck: 1, face: { hirata: 'base' }, text: '<em>蛇からは</em>、助かった。体力 -5 ツキ +1' },
  },
];

export const SHIMAZAKI_SCENES = VISITS.map(({ pages, reward }) => ({ weeks: { from: 1, to: 200 }, pages: [...OPENING, ...pages], reward }));
