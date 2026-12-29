// 「吹雪の銃声」の会話。北方にいるあいだだけ、何度でも起きるゲリラの襲撃。書き方は events.js の説明と同じ
// 出だしの3ページは、いつも同じ。良い結果か悪い結果かは、最後までわからない
// 敵の姿は描かず、銃声・雪煙・遠くの声だけで見せる。国の名前は出さない
const EVERY_AMBUSH = { weeks: { from: 1, to: 200 } };
export const AMBUSH_GUESTS = ['snowball'];

const SHOT = { noise: 'shot', shakes: true, puffs: true };
const VOLLEY = { noise: 'volley', shakes: true, puffs: true };

const OPENING = [
  { put: { hero: 'stand', kuroda: 'stand' }, text: '吹雪の中を、<em>荷そり</em>を引いて進む。' },
  { ...SHOT, face: { hero: 'shock', kuroda: 'shock' }, text: '『<em>パァーン！</em>』' },
  { who: 'kuroda', put: { hero: 'duck', kuroda: 'cover' }, face: { kuroda: 'kiai' }, move: 'jump', text: '<em>伏せろ！</em> ……ゲリラだ。' },
];

const GOOD_ENDS = [
  {
    pages: [
      ...OPENING,
      { who: 'gaspar', put: { kuroda: 'off', gaspar: 'stand' }, text: 'コメダワラ、<em>ツミマス</em>。' },
      { who: 'hero', move: 'jump', text: '<em>早い！</em> もう壁ができた！' },
      { ...VOLLEY, noise: 'sack', put: { gaspar: 'duck' }, text: '『パン！ パン！ ……<em>ぼすっ</em>。』' },
      { who: 'gaspar', face: { gaspar: 'smirk' }, text: 'コメ、<em>ツヨイ</em>。' },
      { face: { hero: 'base' }, text: '弾が尽きたのか、足音が<em>遠ざかって</em>いった。' },
      { who: 'hero', put: { hero: 'stand', gaspar: 'stand' }, text: '……<em>荷物</em>を置いていったぞ。' },
      { who: 'gaspar', move: 'jump', text: '<em>オツリ</em>、デスネ。' },
    ],
    reward: { food: 10, face: { hero: 'smirk', gaspar: 'smirk' }, text: '敵の置いていった<em>食糧</em>を拾った！ 食糧 +10' },
  },
  {
    pages: [
      ...OPENING,
      { who: 'kuroda', put: { snowball: 'under' }, face: { kuroda: 'base' }, text: '<em>木の上</em>に、一人いる。……撃てば、こちらの場所も知れる。' },
      { who: 'hero', face: { hero: 'base' }, text: '<em>音がしなければ</em>、いいんですね。' },
      { put: { hero: 'stand', snowball: 'hero' }, text: '主人公は、雪を<em>固く</em>握った。' },
      { who: 'hero', put: { snowball: 'tree' }, face: { hero: 'kiai' }, move: 'jump', text: '……<em>そこだ！</em>' },
      { noise: 'snow', puffs: true, put: { snowball: 'gone' }, face: { kuroda: 'shock' }, text: '『ぼふっ！ ……<em>どさっ</em>。』' },
      { who: 'kuroda', put: { kuroda: 'stand' }, face: { hero: 'base', kuroda: 'smirk' }, text: '<em>いい球だ</em>。……今のうちに抜けるぞ。' },
    ],
    reward: { points: 15, face: { hero: 'smirk', kuroda: 'smirk' }, text: '<em>雪玉</em>で、道を開いた！ 経験点 +15' },
  },
  {
    pages: [
      ...OPENING,
      { who: 'hirata', put: { hirata: 'duck' }, face: { hirata: 'cry' }, move: 'jump', text: 'もう嫌ッス！ <em>やってられないッスーー！！</em>' },
      { text: '『ッスーー……<em>ッスーー</em>……ッスーー……』' },
      { who: 'hero', text: '谷じゅうから、<em>平田の声</em>がする……。' },
      { text: '遠くの声『ひ、<em>百人</em>はいるぞ！ 引け、引けーっ！』' },
      { who: 'hirata', put: { hero: 'stand', hirata: 'near', kuroda: 'stand' }, face: { hero: 'base', hirata: 'shock', kuroda: 'base' }, text: '……自分、<em>百人分</em>ッスか？' },
      { who: 'kuroda', text: '<em>愚痴だけ</em>は、な。' },
    ],
    reward: { morale: 10, face: { hero: 'smirk', hirata: 'smirk', kuroda: 'smirk' }, text: '<em>山びこ</em>が、敵を追い払った！ 士気 +10' },
  },
  {
    pages: [
      ...OPENING,
      { who: 'saeki', put: { saeki: 'duck' }, text: '待ってくれ。この<em>足跡</em>、まだ雪が積もっていない。' },
      { who: 'hero', face: { hero: 'base' }, text: 'じゃあ、この先に……。' },
      { who: 'saeki', face: { hero: 'shock' }, text: '<em>待ち伏せ</em>だ。さっきの一発は、こっちへ追い込むためだろう。' },
      { who: 'kuroda', put: { hero: 'stand', saeki: 'mid', kuroda: 'edge' }, face: { kuroda: 'base', hero: 'base' }, text: '……<em>林を回る</em>。よく見た。' },
      { who: 'saeki', face: { saeki: 'smirk' }, text: '<em>娘</em>が、よく雪に隠れるんでね。足跡を探すのは、慣れてる。' },
    ],
    reward: { stamina: 5, luck: 1, face: { hero: 'smirk', saeki: 'smirk' }, text: '<em>待ち伏せ</em>を、うまくよけた！ 体力 +5 ツキ +1' },
  },
];

const BAD_ENDS = [
  {
    pages: [
      ...OPENING,
      { who: 'kuroda', face: { kuroda: 'base' }, text: '動くな。……<em>動いた者</em>から、撃たれる。' },
      { place: 'north_night', face: { hero: 'base' }, text: '一時間。二時間。背中に、雪が<em>積もって</em>いく。' },
      { who: 'hero', face: { hero: 'cry' }, move: 'shiver', text: '……指の、<em>感覚</em>が……。' },
      { who: 'kuroda', text: '平田。佐伯。ガスパル。……<em>よし</em>。' },
      { text: '軍曹は、小さな声で、何度も<em>名前</em>を数えていた。' },
      { who: 'kuroda', place: 'north', put: { hero: 'stand', kuroda: 'stand' }, text: '……夜が明けた。<em>全員、立て</em>。' },
    ],
    reward: { stamina: -15, face: { hero: 'cry' }, text: '雪の中で、<em>一晩</em>伏せていた。体力 -15' },
  },
  {
    pages: [
      ...OPENING,
      { who: 'hirata', put: { hirata: 'duck' }, face: { hirata: 'shock' }, text: '煙で、<em>何も見えない</em>ッス！' },
      { who: 'hero', face: { hero: 'kiai' }, move: 'jump', text: 'そりの<em>綱</em>を離すな！' },
      { who: 'hirata', face: { hirata: 'kiai' }, text: '離してないッス！ ……あれ、<em>軽い</em>ッス。' },
      { put: { hero: 'stand', hirata: 'near', kuroda: 'stand' }, face: { hero: 'shock', hirata: 'shock', kuroda: 'base' }, text: '煙が晴れると、綱の先には<em>何もなかった</em>。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: '……<em>綱だけ</em>は、守ったッス。' },
    ],
    reward: { food: -8, face: { hero: 'cry', hirata: 'cry' }, text: '荷を、<em>そりごと</em>奪われた。食糧 -8' },
  },
  {
    pages: [
      ...OPENING,
      { who: 'unique_pitcher', place: 'north_night', put: { unique_pitcher: 'duck' }, face: { hero: 'base', unique_pitcher: 'smirk' }, text: 'もうすぐ<em>夜明け</em>です。この時間は、誰でも眠いものですよ。' },
      { who: 'hero', put: { hero: 'stand' }, text: 'なるほど。今なら、<em>抜けられる</em>な。' },
      { ...VOLLEY, face: { hero: 'shock', unique_pitcher: 'shock' }, text: '『パン！ パン！ <em>パァーン！</em>』' },
      { who: 'hero', put: { hero: 'duck' }, move: 'jump', text: '<em>全員、起きてるぞ！</em>' },
      { who: 'unique_pitcher', face: { unique_pitcher: 'base' }, text: '……おや。眠いのは、<em>私だけ</em>でしたか。' },
    ],
    reward: { stamina: -10, face: { hero: 'cry' }, text: '<em>弾の中</em>を、走って逃げた。体力 -10' },
  },
  {
    pages: [
      ...OPENING,
      { put: { unique_shortstop: 'duck' }, text: '遠くの声『そこにいるのは、<em>分かっている</em>！ 出てこい！』' },
      { who: 'hero', face: { hero: 'base' }, text: '<em>はったり</em>だ。黙っていれば……。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'kiai', hero: 'shock' }, move: 'jump', text: '何言ってんすか！ <em>出るわけないっすよ！</em>' },
      { face: { kuroda: 'shock' }, text: 'しん、と<em>静か</em>になった。' },
      { ...SHOT, text: '遠くの声『……<em>いたぞ！</em>』' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'cry' }, text: '……<em>すんませんっす</em>。' },
    ],
    reward: { stamina: -5, morale: -5, face: { hero: 'cry', unique_shortstop: 'cry', kuroda: 'base' }, text: '居場所がばれて、<em>追い回された</em>。体力 -5 士気 -5' },
  },
  {
    pages: [
      ...OPENING,
      { who: 'kuroda', put: { hero: 'stand', hirata: 'near', kuroda: 'stand' }, face: { hero: 'base', kuroda: 'base' }, text: '<em>川</em>を渡る。……一人ずつだ。' },
      { noise: 'crack', face: { hero: 'shock', kuroda: 'shock' }, text: '『ミシ……<em>ミシミシッ</em>。』' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '今の、自分の<em>腹の音</em>ッス。' },
      { who: 'hero', face: { hero: 'smirk' }, text: 'それなら、よかっ……。' },
      { noise: 'ice', shakes: true, puffs: true, put: { hero: 'duck', hirata: 'duck' }, face: { hero: 'shock', hirata: 'shock' }, text: '『<em>バリーン！</em>』' },
      { who: 'hero', face: { hero: 'cry', hirata: 'cry' }, move: 'jump', text: '<em>腹じゃない！！</em>' },
    ],
    reward: { stamina: -5, luck: -1, face: { hero: 'cry', hirata: 'cry' }, text: '凍った<em>川</em>に、落ちた。体力 -5 ツキ -1' },
  },
  {
    needsHealthy: 'saeki',
    pages: [
      ...OPENING,
      { who: 'hirata', put: { hirata: 'duck' }, face: { hirata: 'cry' }, move: 'shiver', text: '足が……足が、<em>雪に埋まって</em>動かないッス！' },
      { who: 'saeki', put: { saeki: 'mid' }, face: { saeki: 'kiai' }, move: 'jump', text: '<em>頭を下げろ</em>、平田！' },
      { ...SHOT, put: { saeki: 'duck' }, face: { saeki: 'shock', hirata: 'shock' }, text: '『<em>パァーン！</em>』' },
      { who: 'hirata', move: 'jump', text: '<em>佐伯さん！？</em>' },
      { who: 'saeki', face: { saeki: 'base' }, text: '……腕を、かすっただけだ。平田は、<em>無事か</em>。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: 'なんで、<em>自分なんか</em>を……。' },
      { who: 'saeki', face: { saeki: 'smirk' }, text: 'うちに帰る<em>約束</em>は、みんな同じだろう。' },
    ],
    reward: { morale: -3, injures: 'saeki', face: { hero: 'cry', hirata: 'cry' }, text: '佐伯が、平田をかばって<em>負傷した</em>。士気 -3' },
  },
];

const mark = (scenes, isGood) => scenes.map((scene) => ({ ...EVERY_AMBUSH, ...scene, isGood }));
export const AMBUSH_SCENES = [...mark(GOOD_ENDS, true), ...mark(BAD_ENDS, false)];
