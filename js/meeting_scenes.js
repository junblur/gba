// 出会いの会話。始まりの「平田との出会い」から、最初の試合（16週）までに、隊員と打ち解ける話。書き方は events.js の説明と同じ
// ゲームの始まり。平田と出会い、部隊の名前を知って、最初の任務へ向かう
export const INTRO_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: { hero: 'back', hirata: 'away' }, text: '一枚の<em>召集令状</em>を手に、たどり着いたのは、前線近くの補給基地。' },
      { who: 'hero', put: { hero: 'stand' }, text: '……ここで合ってるのか？ 誰も出てこないぞ。' },
      { who: 'hirata', put: { hirata: 'meet' }, face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: 'あーっ！ <em>新入りさん</em>ッスね！？ 待ってたッスよ！' },
      { who: 'hirata', face: { hirata: 'smirk', hero: 'base' }, text: '自分は二等兵の<em>平田</em>であります！ 下っ端どうし、仲良くするッス！' },
      { who: 'hero', put: { hero: 'near' }, text: 'ああ、よろしく。……で、ここは<em>何の部隊</em>なんだ？' },
      { who: 'hirata', put: { hero: 'stand' }, face: { hirata: 'kiai' }, move: 'jump', text: 'よくぞ聞いてくれたッス！ <em>うちの部隊にようこそッス！</em>' },
      { who: 'hirata', face: { hero: 'shock' }, sign: '第一補給隊', text: 'その名も、<em>第一補給隊</em>ッス！' },
      { who: 'hero', face: { hero: 'base', hirata: 'smirk' }, text: '補給隊……。鉄砲より<em>米俵</em>をかつぐ隊か。' },
      { who: 'hirata', text: '米も弾も運ぶッス。それと、うちは<em>野球</em>もやるッスよ！' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '……<em>野球</em>？' },
      { who: 'hirata', text: '司令官の前で戦う<em>御前試合</em>ッス。最初の試合は、第16週でありますよ！' },
      { who: 'hirata', put: { hirata: 'close' }, face: { hirata: 'shock', hero: 'base' }, text: 'おっと、<em>黒田軍曹</em>が呼んでるッス。さっそく任務ッスよ！' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'kiai', hirata: 'smirk' }, text: '着いたその日にか。……よし、<em>行こう</em>！' },
    ],
    reward: { luck: 1, face: { hero: 'smirk' }, text: '相棒の<em>平田</em>と出会った！ ツキ +1' },
  },
];

// 平田が隊長を紹介する。黒田は「生きて戻れ」とだけ命じる
export const KURODA_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: { hero: 'back', hirata: 'near' }, face: { hirata: 'shock' }, text: '基地へ戻ると、平田が急に<em>背筋</em>を伸ばした。' },
      { who: 'hirata', put: { hero: 'stand', kuroda: 'far' }, text: 'き、来たッス！ うちの隊長、<em>黒田軍曹</em>ッスよ！' },
      { who: 'kuroda', put: { kuroda: 'stand' }, text: 'お前が新入りか。……<em>足は二本</em>、ついているな。' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: 'は？ ……はい、<em>二本</em>あります！' },
      { who: 'kuroda', text: 'ならいい。先月の新入りは、三日で<em>病院送り</em>だ。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: '（顔も話も<em>こわい</em>ッスけど、いつもこうなんスよ……）' },
      { who: 'kuroda', face: { kuroda: 'kiai', hirata: 'shock' }, move: 'jump', text: '<em>聞こえているぞ、平田！</em>' },
      { who: 'kuroda', face: { kuroda: 'base', hero: 'base' }, text: '上は『弾を運べ』としか言わん。だが、俺の命令は<em>一つ</em>だ。' },
      { who: 'kuroda', put: { kuroda: 'near' }, text: '<em>生きて戻れ</em>。荷は捨てても、また運べばいい。' },
      { who: 'hero', face: { hero: 'smirk', hirata: 'base' }, text: '……了解。<em>必ず</em>戻ります。' },
      { who: 'kuroda', put: { kuroda: 'stand' }, text: 'うむ。では、本題だ。……お前、<em>野球</em>はできるか？' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: 'そっちが<em>本題</em>ですか！？' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '軍曹は、うちの<em>捕手</em>なんスよ。鬼みたいにうまいッス！' },
      { who: 'kuroda', face: { kuroda: 'smirk' }, text: '明日から走り込みだ。今夜は、<em>腹いっぱい</em>食っておけ。' },
    ],
    reward: { morale: 5, face: { hero: 'smirk' }, text: '隊長の<em>黒田軍曹</em>と出会った！ 士気 +5' },
  },
];

// 部隊にいるガスパルを、平田が主人公に引き合わせる。平田は慣れていて、動揺するのは主人公だけ。
// ガスパルのせりふは、カタカナの短い言葉にする
export const GASPAR_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: { hero: 'back', hirata: 'back', gaspar: 'far' }, face: { gaspar: 'smirk' }, text: '基地へ戻ると、見慣れない<em>大きな帽子</em>の男が、米俵を運んでいた。' },
      { who: 'hirata', put: { hero: 'stand', hirata: 'near' }, face: { hirata: 'smirk' }, text: 'あ、紹介がまだだったッスね。うちの<em>ガスパル</em>ッス！' },
      { who: 'gaspar', put: { gaspar: 'stand' }, face: { gaspar: 'base' }, text: 'ハジメマシテ！ ワタシ、<em>ガスパル</em>。ニモツ ハコブ、トクイ デス！' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '……か、<em>カタコト</em>！？' },
      { who: 'hirata', face: { hirata: 'base' }, text: 'どうかしたッスか？ いつも<em>こんな感じ</em>ッスよ。' },
      { who: 'hero', text: 'いや、どこから来たんだ。その帽子、うちの<em>支給品</em>じゃないだろ。' },
      { who: 'gaspar', face: { gaspar: 'smirk' }, text: 'ボウシ、<em>オキニイリ</em>。アメモ ヒザシモ、ヘッチャラ デス。' },
      { who: 'hero', face: { hero: 'base' }, text: '……<em>答え</em>になってないぞ。平田、お前は気にならないのか？' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '気になるのは、最初の三日だけッス。米俵を<em>三つ</em>かつぐ、頼れる人ッスよ！' },
      { who: 'gaspar', put: { gaspar: 'near', hirata: 'back' }, face: { gaspar: 'kiai', hirata: 'smirk', hero: 'shock' }, move: 'jump', text: '<em>ヤキュウ</em>モ スキ！ タマ、トオクヘ トバシマス！' },
      { who: 'hero', face: { hero: 'base' }, text: '……もしかして、気にしてる<em>俺のほう</em>がおかしいのか？' },
      { who: 'gaspar', put: { gaspar: 'stand' }, face: { gaspar: 'smirk' }, text: 'シンパイ ナイ。ワタシタチ、モウ <em>ナカマ</em> デス。' },
      { who: 'hero', put: { hero: 'near', hirata: 'near' }, face: { hero: 'smirk' }, text: '……まあ、いいか。<em>二人とも</em>、よろしく頼む。' },
      { who: 'hirata', put: { hero: 'stand' }, face: { hirata: 'shock' }, move: 'jump', text: 'ヨロシク デスッス！ ……あれ、<em>うつった</em>ッス！？' },
    ],
    reward: { luck: 1, face: { hirata: 'smirk' }, text: '<em>ガスパル</em>と打ち解けた！ ツキ +1' },
  },
];

// 次の任務へ出る前に、佐伯が落とした家族の写真を拾う
export const SAEKI_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '次の任務へ<em>出発</em>する朝。平田と二人で、荷を確かめていた。' },
      { put: { saeki: 'stand' }, photo: 'ground', text: '荷をかついだ男が通りかかり、<em>何か</em>をひらりと落とした。' },
      { who: 'hero', put: { hero: 'near', hirata: 'back' }, photo: 'hero', text: 'おい、落としたぞ。……<em>写真</em>？' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '女の人と、小さい子が写ってるッス。<em>いい写真</em>ッスねえ。' },
      { who: 'saeki', face: { saeki: 'shock' }, move: 'jump', text: 'あっ……！ すまない、それは<em>大事なもの</em>なんだ。' },
      { who: 'hirata', text: '<em>佐伯</em>さんッス。うちの隊で、いちばん優しい人ッスよ！' },
      { who: 'saeki', put: { saeki: 'near' }, face: { saeki: 'smirk' }, photo: 'saeki', text: 'ありがとう。……<em>妻と娘</em>だ。この春で、三つになる。' },
      { who: 'hero', put: { hero: 'stand' }, text: 'いつも、<em>持ち歩いてる</em>のか。' },
      { who: 'saeki', face: { saeki: 'base' }, text: '毎朝、『<em>行ってきます</em>』と言うんだ。家を出る時みたいに。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: 'うう……。朝から<em>泣かせないで</em>ほしいッス……！' },
      { who: 'hero', face: { hero: 'smirk' }, text: 'なら、『<em>ただいま</em>』も言わないとな。みんなで帰るぞ。' },
      { who: 'saeki', put: { saeki: 'stand' }, face: { saeki: 'smirk' }, photo: null, text: 'ああ、必ず。……これ、俺の分の<em>乾パン</em>だ。食べてくれ。' },
    ],
    reward: { food: 10, face: { hirata: 'smirk' }, text: '<em>佐伯</em>と打ち解けた！ 食糧 +10' },
  },
];

// 平田と仲を深め、体力が回復する道具をもらう
export const BOND_SCENES = [
  {
    pages: [
      { put: { hero: 'stand' }, face: { hero: 'cry' }, text: '日が暮れた。荷運びで<em>くたくた</em>の腹が、大きく鳴った。' },
      { who: 'hirata', put: { hirata: 'meet' }, face: { hirata: 'smirk', hero: 'base' }, text: 'いい音ッスねえ。隣、<em>いいッスか</em>？' },
      { who: 'hirata', text: 'じゃーん！ 炊事場を手伝って、もらった<em>握り飯</em>ッス！' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '四つも！？ ……いいのか、<em>お前の分</em>だろ。' },
      { who: 'hirata', face: { hirata: 'base' }, text: '一人で食う飯は、<em>味がしない</em>んスよ。ほら、半分こッス！' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'smirk' }, text: '……うまい。形は、<em>ひどい</em>けどな。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: '失礼な！ 母ちゃん直伝の<em>三角</em>ッスよ！' },
      { who: 'hero', text: '<em>丸</em>だろ、これ。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: '……ここに来て、こんなに<em>笑った</em>の、初めてッス。' },
      { who: 'hero', put: { hero: 'stand' }, face: { hero: 'base' }, text: '帰ったら、本物の<em>三角</em>を食わせてくれ。二人で、必ずだ。' },
      { who: 'hirata', put: { hirata: 'close' }, face: { hirata: 'kiai', hero: 'shock' }, move: 'jump', text: '<em>約束</em>ッスよ、相棒！ 残りは道具袋に入れとくッス！' },
    ],
    reward: { item: { id: 'onigiri', count: 2 }, put: { hirata: 'meet' }, face: { hirata: 'smirk', hero: 'smirk' }, text: '<em>平田の握り飯</em>を2つもらった！' },
  },
];
