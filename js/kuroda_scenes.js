// 「黒田軍曹の背中」の会話。3回続きで、黒田本人が強くなる。書き方は events.js の説明と同じ
// 1・2回目で能力値が上がり、3回目で、黒田だけの「殿軍」（しんがり。最後尾で味方を守る役）を覚える
const KURODA = 'kuroda';
const PITCHER = 'unique_pitcher';
const SHORTSTOP = 'unique_shortstop';

export const CAPTAIN_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', kuroda: 'mid' }, text: '夜の広場。黒田軍曹が、<em>何か言いながら</em>素振りをしている。' },
      { who: KURODA, face: { kuroda: 'kiai' }, text: '平田。……<em>ブン！</em> 佐伯。……<em>ブン！</em>' },
      { who: 'hero', face: { hero: 'shock' }, text: '軍曹。それは……<em>隊員の名前</em>ですか？' },
      { who: KURODA, face: { kuroda: 'base' }, text: '一人に、一振りだ。名前を<em>忘れん</em>ためだ。' },
      { who: KURODA, face: { kuroda: 'kiai' }, text: '堰口。……<em>ブゥン！！</em>' },
      { who: SHORTSTOP, put: { [SHORTSTOP]: 'edge' }, face: { [SHORTSTOP]: 'shock' }, move: 'jump', text: '俺のだけ、<em>力入ってません</em>！？' },
      { who: KURODA, face: { kuroda: 'base' }, text: 'お前が一番、<em>心配が多い</em>。' },
      { who: 'hero', face: { hero: 'base' }, text: '軍曹。……<em>ご自分の分</em>は？' },
      { who: KURODA, text: '……俺は、<em>数に入れておらん</em>。' },
      { who: 'hero', face: { hero: 'kiai', [SHORTSTOP]: 'smirk' }, move: 'jump', text: 'では、俺が呼びます。<em>黒田軍曹！</em>' },
      { who: KURODA, face: { kuroda: 'smirk' }, text: '……<em>ブンッ！</em> ……ふん。今のが、一番振れた。' },
    ],
    reward: { grows: { id: KURODA, stats: { meet: 6 } }, face: { hero: 'smirk', [SHORTSTOP]: 'smirk', kuroda: 'smirk' }, text: '<em>黒田</em>が強くなった！ 巧打 +6' },
  },
  {
    place: 'depot',
    pages: [
      { put: { hero: 'stand', [PITCHER]: 'stand', kuroda: 'stand' }, text: '打撃の稽古中、基地の<em>電話</em>が鳴った。' },
      { who: PITCHER, text: '軍曹、<em>司令部</em>からです。弾を、あと百箱運べと。' },
      { who: KURODA, face: { kuroda: 'kiai' }, text: '昨日も百箱だ。……<em>いない</em>と言え。' },
      { who: PITCHER, face: { [PITCHER]: 'smirk' }, text: 'もしもし。『いないと言え』と、<em>申しております</em>。' },
      { who: KURODA, face: { kuroda: 'shock', hero: 'shock' }, move: 'jump', text: '<em>そのまま言う奴があるか！</em>' },
      { who: 'hero', face: { hero: 'kiai', kuroda: 'base' }, text: '軍曹。腹が立ったら、<em>球</em>にぶつけましょう！' },
      { who: KURODA, face: { kuroda: 'kiai' }, move: 'jump', text: '……<em>百箱、百箱と、やかましいわ！！</em>' },
      { face: { hero: 'shock', [PITCHER]: 'shock' }, text: '<em>カキーン！！</em> 球は、丘の向こうへ消えていった。' },
      { who: PITCHER, face: { hero: 'base', [PITCHER]: 'base' }, text: '……また司令部です。<em>屋根に穴</em>があいた、と。' },
      { who: KURODA, face: { kuroda: 'base', hero: 'shock' }, text: '……<em>いない</em>と言え。' },
    ],
    reward: { grows: { id: KURODA, stats: { power: 5 } }, face: { hero: 'smirk', [PITCHER]: 'smirk', kuroda: 'smirk' }, text: '<em>黒田</em>が強くなった！ 長打力 +5' },
  },
  {
    pages: [
      { put: { hero: 'stand', kuroda: 'far' }, text: '任務の帰り道。軍曹は今日も、<em>一番うしろ</em>を歩いている。' },
      { who: 'hero', put: { kuroda: 'stand' }, text: 'なぜ、<em>先頭</em>を歩かないんです？' },
      { who: KURODA, text: '昔は歩いた。……振り返ったら、<em>三人</em>足りなかった。' },
      { who: 'hero', face: { hero: 'shock' }, text: '…………' },
      { who: KURODA, text: 'だから、最後尾だ。<em>殿軍</em>（しんがり）という。' },
      { who: KURODA, text: '俺が最後なら、<em>誰も</em>置いていかん。' },
      { who: 'hero', face: { hero: 'base' }, text: 'では、軍曹が倒れたら、<em>誰</em>が気づくんです。' },
      { who: KURODA, face: { kuroda: 'shock' }, text: '……<em>考えて</em>おらんかった。' },
      { who: 'hero', put: { hero: 'near', kuroda: 'near' }, face: { hero: 'smirk', kuroda: 'base' }, text: 'なら、俺が<em>隣</em>を歩きます。' },
      { who: 'hirata', put: { hero: 'stand', hirata: 'near', kuroda: 'stand' }, face: { hirata: 'kiai' }, move: 'jump', text: '遅いッス！ <em>全員</em>そろうまで、飯はおあずけッスよ！' },
      { who: KURODA, face: { kuroda: 'smirk', hero: 'smirk', hirata: 'smirk' }, text: '……ああ、全員だ。<em>俺も入れて</em>な。' },
    ],
    reward: {
      grows: { id: KURODA, ability: 'shingari' },
      face: { hero: 'smirk', hirata: 'smirk', kuroda: 'smirk' },
      text: '<em>黒田</em>は「<em>殿軍</em>」を覚えた！<br>終盤、本塁を守り抜く',
    },
  },
];
