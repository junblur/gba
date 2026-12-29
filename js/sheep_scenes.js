// 西方の3回続きの話。112週「歩く兵糧」（西方への転戦命令）・116週「撤退命令」・119週「帰ラズノ道」。書き方は events.js の説明と同じ
// 笑うのは2回目まで。3回目は、骨や遺体を文にも絵にも出さず、持ち主のいない飯盒と靴だけで伝える
// 黒田が名前を数えるわけは、ここでは明かさない（「黒田軍曹の背中」の伏線）。国の名前も出さない
const KUJO = 'kujo_gozo';
const NIGHT_WEEK = 116; // 撤退命令の週
const HOME_WEEK = 120; // いつもの帰還の週

export const SHEEP_WEEKS = [{ from: 112, to: 115 }, { from: NIGHT_WEEK, to: 118 }, { from: 119, to: 119 }]; // 1〜3回目が必ず起きる週
export const SHEEP_MATES = ['hirata', 'kuroda', 'saeki', 'gaspar', 'unique_pitcher', 'unique_shortstop']; // この6人が隊にいるときだけ起きる

const ORDER = {
  place: 'depot',
  pages: [
    { who: KUJO, put: { hero: 'back', hirata: 'side', [KUJO]: 'stand' }, face: { [KUJO]: 'kiai' }, move: 'jump', text: '転戦命令である！ 第一補給隊は、<em>西方の山</em>を越えよ！' },
    { who: 'hero', face: { hero: 'shock' }, text: '山を……。米は、<em>どうやって</em>運ぶんですか。' },
    { who: KUJO, move: 'jump', text: '米など運ぶな！ 兵糧は、<em>歩かせる</em>のである！' },
    { put: { herd_1: 'left', herd_2: 'middle', herd_3: 'right' }, face: { [KUJO]: 'base', hirata: 'shock' }, noise: 'flock', text: '『<em>メエェェ〜</em>。』' },
    { who: 'hirata', move: 'jump', text: 'ひ、<em>羊</em>ッス！ 羊がいっぱい来たッス！' },
    { who: KUJO, face: { [KUJO]: 'smirk' }, text: '荷を背負わせ、着いたら食う。名付けて、<em>羊肉作戦</em>である！' },
    { who: 'unique_shortstop', put: { [KUJO]: 'edge', herd_2: 'off', unique_shortstop: 'between' }, face: { hero: 'base', hirata: 'base' }, text: '<em>そのまんま</em>っすね。' },
    { who: 'kuroda', put: { unique_shortstop: 'off', kuroda: 'mid' }, text: '……参謀長どの。<em>帰りの飯</em>は、どうなります。' },
    { who: KUJO, face: { [KUJO]: 'kiai' }, move: 'jump', text: '帰りのことを考えるのは、<em>気合いが足らん</em>証拠である！' },
    { text: '黒田は、それきり<em>何も言わなかった</em>。' },
    { who: 'hirata', put: { [KUJO]: 'off', herd_1: 'off', herd_2: 'off', herd_3: 'off', sheep: 'side' }, face: { hirata: 'smirk' }, text: 'こいつ、自分の袖を離さないッス。……よし、お前は「<em>晩飯</em>」ッス！' },
    { who: 'hero', text: '名前を付けたら、<em>食べられなくなる</em>ぞ。' },
    { who: 'sheep', noise: 'bleat', text: '『<em>メエ</em>。』' },
  ],
  reward: { stamina: 30, food: 10, marchesTo: 'west', until: NIGHT_WEEK, text: '羊を連れて、<em>西方</em>へ向かう！ 体力 +30 食糧 +10' },
};

const RETREAT = {
  place: 'west',
  pages: [
    { put: { hero: 'back', hirata: 'side', herd_1: 'left', herd_2: 'right' }, noise: 'flock', text: '川を渡るたび、<em>羊は減った</em>。荷も、一緒に流れていった。' },
    { who: 'gaspar', put: { gaspar: 'edge', herd_1: 'off', herd_2: 'off' }, text: 'ヒツジ、オヨギマス。……<em>アッチヘ</em>。' },
    { who: 'saeki', put: { saeki: 'mid' }, text: '向こう岸で、草を食べてるな。……<em>元気そうだ</em>。' },
    { who: 'unique_shortstop', put: { saeki: 'off', unique_shortstop: 'between' }, text: '兵糧が、<em>自分の足で</em>逃げたっす。' },
    { who: 'hero', text: '残ったのは……。' },
    { who: 'sheep', put: { gaspar: 'off', unique_shortstop: 'off', sheep: 'side' }, noise: 'bleat', text: '『<em>メエ</em>。』' },
    { who: 'hirata', text: '「<em>晩飯</em>」だけッス。' },
    { who: 'unique_pitcher', put: { unique_pitcher: 'drink' }, text: '参謀長どのから、紙が届いています。……『撤退せよ。<em>気合いで戻れ</em>』。' },
    { who: 'hero', face: { hero: 'shock' }, text: '参謀長は、<em>どこに</em>？' },
    { who: 'unique_pitcher', text: '先に、お帰りになったそうです。<em>車で</em>。' },
    { who: 'hirata', face: { hero: 'base' }, text: '……<em>気合い</em>は、置いていったんスね。' },
    { who: 'kuroda', put: { unique_pitcher: 'off', kuroda: 'stand' }, text: '迎えの船は、山の向こうの港だ。……四週、<em>歩く</em>。今夜は、よく休め。' },
  ],
  reward: { food: -15, stamina: 30, marchesTo: 'west', until: HOME_WEEK, text: '食糧の残りは、わずか。<em>野営</em>で、体を休めた。食糧 -15 体力 +30' },
};

const ROAD = {
  place: 'west_rain',
  pages: [
    { put: { hero: 'back', hirata: 'side' }, text: '雨が、もう<em>何日も</em>続いている。' },
    { put: { tin: 'ground', boot: 'ground' }, text: '道の脇に、<em>飯盒</em>が一つ。少し先に、<em>靴</em>が片方。' },
    { who: 'hero', text: '……<em>持ち主</em>は。' },
    { who: 'kuroda', put: { kuroda: 'edge' }, text: '見るな、とは言わん。だが、<em>止まるな</em>。' },
    { who: 'unique_pitcher', put: { tin: 'off', boot: 'off', unique_pitcher: 'facing' }, text: 'この道は、兵たちに「<em>帰ラズノ道</em>」と呼ばれているそうです。' },
    { put: { unique_pitcher: 'off', unique_shortstop: 'between' }, text: 'いつもなら言い返す堰口も、<em>黙って</em>歩いている。' },
    { put: { unique_shortstop: 'off', hirata: 'off', kuroda: 'far' }, text: 'いちばん後ろから、<em>小さな声</em>が聞こえる。' },
    { who: 'kuroda', text: '平田。佐伯。ガスパル。……<em>平田</em>。' },
    { face: { hero: 'shock' }, text: '返事が、<em>一つ足りない</em>。' },
    { who: 'hirata', put: { hirata: 'low' }, face: { hirata: 'cry' }, text: '……すんません。足が、もう動かないッス。<em>先に</em>、行ってほしいッス。' },
    { who: 'kuroda', put: { kuroda: 'near' }, text: '……<em>置いては行かん</em>。' },
    { who: 'sheep', put: { sheep: 'pull' }, noise: 'bleat', text: '『<em>メエ</em>。』' },
    { face: { hirata: 'shock' }, text: '「晩飯」が、平田の<em>袖をくわえて</em>引いた。' },
    { who: 'hirata', put: { hirata: 'side', sheep: 'side' }, face: { hirata: 'base' }, text: '……引っぱるなッス。<em>どこ行く</em>ッスか。' },
    { noise: 'spring', text: 'やぶの向こうから、<em>水の音</em>がした。' },
    { who: 'hero', move: 'jump', text: '<em>わき水</em>だ！ みんな、飲めるぞ！' },
    { who: 'saeki', put: { kuroda: 'off', saeki: 'stand' }, face: { hero: 'base' }, text: '平田。……<em>もうひと口</em>、飲め。' },
    { put: { saeki: 'off', hirata: 'off', sheep: 'off', hero: 'stand', tin: 'close' }, looks: { tin: 'tin_full' }, text: '{hero}は、道の飯盒を一つ拾い、水をくんで、<em>元の場所</em>に置いた。' },
    { place: 'west', put: { hero: 'back', hirata: 'side', sheep: 'side', tin: 'off' }, text: '翌朝。山を下りると、<em>村</em>と、<em>海</em>が見えた。' },
    { who: 'kuroda', put: { kuroda: 'stand' }, text: '……<em>全員、いるな</em>。' },
    { who: 'hirata', face: { hirata: 'smirk' }, text: 'いるッス。……「<em>晩飯</em>」も、いるッス。' },
    { put: { sheep: 'leaving' }, face: { hirata: 'base' }, text: '「晩飯」は、<em>村の子ども</em>に預けることにした。' },
    { who: 'hirata', face: { hirata: 'cry' }, move: 'jump', text: '元気でな。……絶対、<em>食われるなッスよ</em>！' },
    { who: 'sheep', noise: 'bleat', text: '『<em>メエ</em>。』' },
  ],
  reward: { stamina: -15, morale: 10, luck: 1, text: '<em>誰も欠けずに</em>、道を抜けた。体力 -15 士気 +10 ツキ +1' },
};

export const SHEEP_SCENES = [ORDER, RETREAT, ROAD];
