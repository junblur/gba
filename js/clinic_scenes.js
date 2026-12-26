// 軍医の孤島の話「人形の名前」。島を訪れるたびに、手術を選ぶ前に1回ずつ進む。書き方は events.js の説明と同じ
// 博士が患者に選ばせるのは、薬が足りず、助ける人を自分で選んだことがあるから。1回目では、わけを明かさない
// 3回目の「声のでかい男」は獅子堂。名前は出さず、鬼哭島の日誌（九つの棚の2回目）を読んだ人だけ、主人公が舟のことに気づく
const DOCTOR = 'karakuri';
const DIARY_PARTS = 2; // 「九つの棚」で日誌を読むまでの回数

const DIARY = [
  { who: 'hero', face: { hero: 'shock' }, text: '一人乗りの舟。<em>声の大きい、男</em>……。' },
  { who: 'hirata', face: { hirata: 'shock' }, text: '相棒。それ、<em>あの日誌</em>の……。' },
  { who: 'hero', face: { hero: 'base' }, text: 'その人は、<em>仲間の助け</em>を呼びに出たんです。' },
  { who: DOCTOR, face: { karakuri: 'shock', hirata: 'base' }, text: '……なら吾輩は、<em>三日も</em>足を止めたのか。' },
  { who: 'hero', text: '隊長の日誌にありました。『<em>一人でも</em>、帰したかった』と。' },
  { who: 'hero', face: { hero: 'kiai' }, text: '帰したのは、<em>先生です</em>。' },
  { who: DOCTOR, face: { karakuri: 'cry', hero: 'base' }, text: '……そうか。あれは、<em>直ったか</em>。' },
];

const NO_DIARY = [
  { who: 'hero', text: 'その人は、<em>いまどこに</em>？' },
  { who: DOCTOR, face: { karakuri: 'base' }, text: '知らん。<em>何を急いでいたのか</em>も、聞けずじまいだ。' },
  { who: DOCTOR, face: { karakuri: 'smirk' }, text: 'だが、あの声だ。どこかで、<em>うるさく</em>生きとるわ！' },
];

const PROMISE = [
  { who: 'hirata', face: { hirata: 'base' }, text: '先生は、この舟で<em>帰らない</em>んスか？' },
  { who: DOCTOR, face: { karakuri: 'base' }, text: '一人乗りだぞ。<em>助手が、乗れん</em>。' },
  { put: { karakuri: 'edge', doll: 'left', doll_2: 'middle', doll_3: 'right' }, text: '松吉と、清と、留造が、<em>浜に並んで</em>いた。' },
  { who: 'hero', face: { hero: 'kiai' }, text: '戦が終わったら、<em>大きい舟</em>で迎えに来ます。' },
  { who: DOCTOR, face: { karakuri: 'cry', hero: 'smirk', hirata: 'smirk' }, text: '……<em>全員</em>、乗れるやつだぞ。' },
];

export const CLINIC_SCENES = [
  {
    place: 'karakuri',
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '霧の小島に、<em>歯車だらけの診療所</em>があった。' },
      { who: 'hirata', text: '相棒……煙突が、<em>チクタク</em>鳴ってるッス。' },
      { who: DOCTOR, put: { karakuri: 'stand' }, face: { karakuri: 'kiai', hero: 'shock' }, move: 'jump', text: '<em>よく来た、患者！！</em>' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '<em>出たッス！！</em>' },
      { who: 'hero', text: 'いえ、<em>通りすがり</em>で……。' },
      { who: DOCTOR, put: { karakuri: 'near' }, text: '手を出せ！ ……<em>脈がある！ なら、直る！</em>' },
      { who: 'hero', face: { hero: 'base' }, text: '先生。『直る』の<em>字</em>が、違う気がします。' },
      { who: DOCTOR, put: { karakuri: 'stand' }, face: { karakuri: 'smirk' }, text: '吾輩は<em>Dr.カラクリ</em>！ 時計も兵隊も、同じ手で直す！' },
      { who: 'hirata', move: 'jump', text: '<em>同じ手</em>は、困るッス！' },
      { put: { hirata: 'off' }, text: '平田は<em>逃げた</em>。' },
      { put: { hirata: 'near', doll: 'stand' }, text: '……<em>人形</em>に手を引かれて、帰ってきた。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: 'この子、<em>力が強い</em>ッス！' },
      { who: DOCTOR, text: 'こら<em>清</em>。患者は、やさしく運べ。松吉、灯りだ！ 留造、湯！' },
      { who: 'hero', text: '全部に、<em>名前</em>があるんですか。' },
      { who: DOCTOR, face: { karakuri: 'base' }, text: '……当たり前だ。<em>名無しの助手</em>など、おらん。' },
      { who: DOCTOR, face: { karakuri: 'kiai' }, move: 'jump', text: 'さあ、<em>安全、普通、危険</em>！ どれにする！' },
      { who: 'hirata', face: { hirata: 'shock' }, text: '<em>医者が</em>選ぶんじゃないんスか！？' },
      { who: DOCTOR, face: { karakuri: 'base' }, text: '選ぶのは、<em>患者だ</em>。……吾輩は、選ばん。' },
    ],
    reward: { morale: 5, face: { hero: 'smirk', hirata: 'smirk' }, text: '<em>Dr.カラクリ</em>と知り合った！ 士気 +5' },
  },
  {
    place: 'karakuri',
    pages: [
      { put: { hero: 'stand', hirata: 'near', karakuri: 'stand', doll: 'stand' }, text: 'お茶を運ぶ人形が、途中で<em>ぴたりと止まった</em>。' },
      { who: 'hirata', text: '<em>ゼンマイ切れ</em>ッスね。オレが巻くッス。' },
      { who: 'hirata', face: { hirata: 'shock' }, text: '……背中に、<em>字</em>が彫ってあるッス。' },
      { who: 'hirata', text: '『<em>松吉、二十歳</em>。飯炊き、うまし』' },
      { who: 'hero', face: { hero: 'shock' }, text: '人形に、<em>歳と特技</em>が……？' },
      { who: DOCTOR, text: '……人形の歳では、<em>ない</em>。' },
      { who: DOCTOR, face: { hero: 'base', hirata: 'base' }, text: '前線の病院だ。患者は<em>十一人</em>。薬は、<em>三人分</em>。' },
      { who: DOCTOR, text: '毎朝、<em>吾輩が選んだ</em>。飲ませる者と、飲ませぬ者を。' },
      { who: DOCTOR, face: { hirata: 'shock' }, text: 'ある朝、松吉が言った。『先生、<em>俺はいい</em>。隣のやつに』' },
      { who: DOCTOR, face: { karakuri: 'cry' }, text: 'その晩、吾輩は舟に乗った。……<em>逃げたのだ</em>。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: '逃げた人は、<em>名前を彫らない</em>ッス。' },
      { who: 'hero', text: 'だから、<em>患者に選ばせる</em>んですね。' },
      { who: DOCTOR, face: { karakuri: 'base' }, text: '……ふん。<em>ゼンマイを巻け</em>。茶が冷める。' },
      { put: { doll: 'serve' }, face: { hero: 'smirk' }, text: '人形は、<em>また歩きだした</em>。' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '<em>松吉さん</em>。お茶、うまいッス。' },
    ],
    reward: { luck: 1, face: { hero: 'smirk', hirata: 'smirk', karakuri: 'smirk' }, text: '<em>人形の名前</em>を、覚えた。 ツキ +1' },
  },
  {
    place: 'karakuri',
    outcomeOf: ({ eventCounts }) => ((eventCounts?.island ?? 0) >= DIARY_PARTS ? 'diary' : 'plain'),
    pages: [
      { put: { hero: 'back', hirata: 'side' }, tank: 'boat', text: '浜に、<em>古い舟</em>が一つ。きれいに直してあった。' },
      { who: 'hirata', text: '<em>一人乗り</em>ッスね。先生の舟ッスか？' },
      { who: DOCTOR, put: { karakuri: 'edge' }, text: '患者の舟だ。昔、<em>声のでかい男</em>が流れ着いた。' },
      { who: DOCTOR, face: { karakuri: 'kiai' }, text: '<em>鼻が、ざっくり</em>割れておった。縫う間も、うるさかったぞ！' },
      { who: DOCTOR, face: { karakuri: 'smirk' }, text: '『放せ、戻る』とな。三日、<em>寝台に縛りつけた</em>。' },
      { who: DOCTOR, face: { karakuri: 'base' }, text: '四日目の朝、<em>泳いで</em>出ていった。舟を忘れてな。' },
    ],
    outcomes: { diary: { pages: [...DIARY, ...PROMISE] }, plain: { pages: [...NO_DIARY, ...PROMISE] } },
    reward: { stamina: 10, face: { hero: 'smirk', hirata: 'smirk', karakuri: 'smirk' }, text: '<em>迎えの約束</em>を交わした！ 体力 +10' },
  },
];
