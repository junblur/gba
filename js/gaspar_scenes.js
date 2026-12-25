// 「ガスパルの特訓」の会話。3回続きで、ガスパル本人が強くなる。書き方は events.js の説明と同じ
// 1・2回目で能力値が上がり、3回目で、ガスパルだけの「渡洋弾」を覚える。ガスパルのせりふは、カタカナの短い言葉にする
const GASPAR = 'gaspar';

export const GASPAR_POWER_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '任務のあと。倉庫の裏から、<em>ブォン、ブォン</em>と音がする。' },
      { who: 'hirata', face: { hirata: 'shock' }, text: '風ッスか？ いや、風にしては<em>重い</em>ッスよ！' },
      { who: 'gaspar', put: { gaspar: 'stand' }, face: { gaspar: 'kiai' }, text: 'ヒャク イチ。<em>ヒャク ニ</em>。' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: 'ガスパル！ <em>米俵</em>をかついで、素振りしてるのか！' },
      { who: 'gaspar', face: { gaspar: 'base' }, text: 'モット <em>トオクヘ</em>、トバシタイ。' },
      { who: 'hirata', face: { hirata: 'base' }, text: '今でも十分、<em>飛んでる</em>ッスよ？' },
      { who: 'gaspar', face: { gaspar: 'kiai' }, move: 'jump', text: 'マダ。<em>ウミノ ムコウ</em>マデ！' },
      { who: 'hero', face: { hero: 'smirk' }, text: '海の向こうか。……よし、<em>俺も一俵</em>かつごう。' },
      { who: 'hirata', face: { hero: 'cry', hirata: 'shock' }, move: 'jump', text: '相棒、足が震えてるッス！ それ、<em>明日の朝飯</em>ッスよ！' },
    ],
    reward: { grows: { id: GASPAR, stats: { power: 4 } }, face: { hero: 'smirk', hirata: 'smirk', gaspar: 'smirk' }, text: '<em>ガスパル</em>が強くなった！ 長打力 +4' },
  },
  {
    pages: [
      { put: { hero: 'stand', gaspar: 'edge' }, text: '打撃の稽古。ガスパルの打席は、<em>飛ぶか、空振りか</em>だ。' },
      { who: 'gaspar', face: { gaspar: 'cry' }, text: 'フッテモ、<em>アタラナイ</em>。ナゼ？' },
      { who: 'kuroda', put: { kuroda: 'mid' }, text: '……<em>目をつぶって</em>振っているからだ。' },
      { who: 'gaspar', face: { gaspar: 'shock' }, move: 'jump', text: 'ソレ、<em>ヒミツ</em> デシタ！' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '<em>つぶってた</em>のか！？' },
      { who: 'kuroda', text: '米俵を運ぶとき、お前は足元をよく見る。<em>球も、荷と同じ</em>だ。' },
      { who: 'gaspar', face: { gaspar: 'kiai', hero: 'base' }, move: 'jump', text: 'タマモ、ニモツ。……<em>ミエタ</em>！' },
      { face: { hero: 'shock', kuroda: 'shock' }, text: '<em>カーン！</em> 打球はまっすぐ、軍曹の鍋に飛びこんだ。' },
      { who: 'kuroda', face: { kuroda: 'base', gaspar: 'shock' }, text: '……いい当たりだ。<em>鍋は洗っておけ</em>。' },
    ],
    reward: { grows: { id: GASPAR, stats: { meet: 6 } }, face: { hero: 'smirk', kuroda: 'smirk', gaspar: 'smirk' }, text: '<em>ガスパル</em>が強くなった！ 巧打 +6' },
  },
  {
    pages: [
      { put: { hero: 'stand', gaspar: 'stand' }, text: '任務のあと。ガスパルが一人、<em>遠くの空</em>を見ていた。' },
      { who: 'hero', text: '<em>故郷</em>のことでも、考えてるのか？' },
      { who: 'gaspar', text: 'コドモノ コロ、ヤキュウ、<em>ヒトリ</em> デシタ。' },
      { who: 'gaspar', face: { gaspar: 'cry' }, text: 'ウッテモ、<em>ヒロウ ヒト</em>、イナイ。' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'smirk', hero: 'smirk' }, move: 'jump', text: '今は自分が拾うッス！ <em>どこまで</em>飛ばしても、走るッスよ！' },
      { who: 'hero', face: { hero: 'kiai' }, text: '九回裏、満塁だと思え。……<em>行くぞ</em>、ガスパル！' },
      { who: 'gaspar', face: { gaspar: 'kiai' }, move: 'jump', text: '<em>ミンナ</em>ガ ミテル。ワタシ、ウツ！' },
      { face: { hero: 'shock', hirata: 'shock' }, text: '<em>カキーン！</em> 球は空に吸いこまれ、落ちてこなかった。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: '……拾いに行くの、<em>明日</em>でもいいッスか？' },
    ],
    reward: { grows: { id: GASPAR, ability: 'toyou' }, face: { hero: 'smirk', hirata: 'smirk', gaspar: 'smirk' }, text: 'ガスパルは「<em>渡洋弾</em>」を覚えた！<br>走者がいると、よく飛ぶ' },
  },
];
