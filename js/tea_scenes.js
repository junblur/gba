// 「お茶を一杯」の会話。司令本部へ帰ると、九条司がにこやかに無理を言う。何度でも起きる。書き方は events.js の説明と同じ
// 出だしはいつも同じで、良い話か悪い話かは最後までわからない
// 口調の決まり: 一人称は「私」。にこやかで、ていねい。口ぐせは「数字の上では」
// 「基本」は作り笑い。笑うのをやめた顔は、looks で kujo_tsukasa_calm に替える
export const TEA_GUESTS = ['kujo_tsukasa']; // 部隊の人ではないので、隊にいるかを調べない

const OPENING = [
  { who: 'kujo_tsukasa', put: { hero: 'back', hirata: 'side', kujo_tsukasa: 'stand' }, text: 'やあ、ご苦労さま。<em>お茶でも、一杯</em>どうです？' },
  { who: 'hirata', text: '大本営の九条少佐ッス。……<em>笑顔がきれい</em>ッスね。' },
  { who: 'hero', text: '……<em>いやな予感</em>がする。' },
];

const TALKS = [
  { // 数字の上では
    pages: [
      { who: 'kujo_tsukasa', gift: 'ledger', text: '数字の上では、君たちの食糧は<em>余っています</em>。' },
      { who: 'hero', gift: null, face: { hero: 'shock' }, text: '<em>余っていません</em>。' },
      { who: 'kujo_tsukasa', gift: 'ledger', face: { kujo_tsukasa: 'smirk' }, text: '昨日、<em>帳簿を直しました</em>から。' },
      { who: 'unique_shortstop', gift: null, put: { kujo_tsukasa: 'near', unique_shortstop: 'edge' }, face: { unique_shortstop: 'kiai', hirata: 'shock' }, move: 'jump', text: '<em>現物</em>を見てくださいっす！' },
      { who: 'kujo_tsukasa', face: { kujo_tsukasa: 'base' }, text: 'では、余った分は<em>お預かりします</em>ね。' },
    ],
    reward: { food: -5, face: { hero: 'cry', hirata: 'cry', unique_shortstop: 'cry' }, text: '食糧を、<em>持っていかれた</em>……。食糧 -5' },
  },
  { // 近い道
    pages: [
      { who: 'kujo_tsukasa', text: 'この山を越えれば、<em>指一本</em>の距離です。' },
      { who: 'kuroda', put: { kujo_tsukasa: 'edge', kuroda: 'mid' }, text: '……<em>地図の上では</em>、です。' },
      { who: 'kujo_tsukasa', face: { kujo_tsukasa: 'smirk' }, text: 'ええ。<em>とても近い</em>でしょう？' },
      { put: { kujo_tsukasa: 'off' }, face: { hero: 'cry', hirata: 'cry' }, text: '越えるのに、<em>丸二日</em>かかった。' },
      { who: 'hirata', move: 'shiver', text: '<em>指、長すぎ</em>ッス……。' },
    ],
    reward: { stamina: -10, text: '山を越えて、<em>へとへと</em>になった……。体力 -10' },
  },
  { // おじの話。九条剛に会った人だけ
    metEvent: 'kiai',
    pages: [
      { who: 'kujo_tsukasa', text: '先日は、<em>おじの剛が</em>ご迷惑をかけたそうで。' },
      { who: 'hero', face: { hero: 'shock', hirata: 'shock' }, text: '気合いが足らんと、<em>言われました</em>。' },
      { who: 'kujo_tsukasa', face: { kujo_tsukasa: 'cry' }, text: '私も子どものころ、<em>毎朝</em>言われましてね。' },
      { who: 'unique_pitcher', put: { unique_pitcher: 'stand' }, face: { hero: 'base', hirata: 'base' }, text: 'それは……<em>お気の毒に</em>。' },
      { who: 'kujo_tsukasa', face: { kujo_tsukasa: 'base' }, text: 'だから私は、<em>机の仕事</em>を選んだのです。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: '初めて、<em>気持ちがわかった</em>ッス……。' },
    ],
    reward: { morale: 5, face: { hero: 'smirk', hirata: 'smirk', unique_pitcher: 'smirk' }, text: '九条司と、<em>少しだけ</em>打ち解けた。士気 +5' },
  },
  { // 本物の茶菓子
    pages: [
      { who: 'kujo_tsukasa', put: { kujo_tsukasa: 'near' }, gift: 'yokan', text: '茶菓子も、<em>どうぞ</em>。' },
      { who: 'hirata', face: { hirata: 'smirk', hero: 'shock' }, move: 'jump', text: '<em>本物の、ようかん</em>ッス！！' },
      { who: 'kujo_tsukasa', gift: null, face: { kujo_tsukasa: 'shock' }, text: '……前線には、<em>届いていない</em>のですか？' },
      { who: 'hero', face: { hero: 'base' }, text: '見たのは、<em>一年ぶり</em>です。' },
      { who: 'kujo_tsukasa', face: { kujo_tsukasa: 'base' }, text: 'おかしいな。<em>数字の上では</em>、毎週……。' },
      { looks: { kujo_tsukasa: 'kujo_tsukasa_calm' }, gift: 'ledger', text: '九条司は、初めて<em>笑うのをやめて</em>、帳簿を開いた。' },
    ],
    reward: { stamina: 10, food: 5, gift: null, face: { hero: 'smirk' }, text: '<em>本物の、ようかん</em>！ 体力 +10 食糧 +5' },
  },
  { // お茶だけ
    pages: [
      { who: 'kujo_tsukasa', text: '今日は、<em>何も頼みません</em>よ。' },
      { who: 'hero', face: { hero: 'shock' }, text: '<em>本当</em>ですか。' },
      { who: 'kujo_tsukasa', put: { kujo_tsukasa: 'near' }, face: { kujo_tsukasa: 'smirk' }, text: 'ええ。<em>次の分</em>を、考えているだけです。' },
      { who: 'hirata', face: { hirata: 'cry' }, move: 'shiver', text: 'お茶の<em>味がしない</em>ッス……。' },
    ],
    reward: { morale: -5, face: { hero: 'cry' }, text: '次の命令が、<em>気になって</em>眠れない……。士気 -5' },
  },
];

export const TEA_SCENES = TALKS.map(({ pages, ...talk }) => ({ weeks: { from: 1, to: 200 }, place: 'hq', ...talk, pages: [...OPENING, ...pages] }));
