// 「戦車隊参上！」の会話。序盤に西方を選ぶと、轟が1〜3台目の戦車を失うところに居合わせる。書き方は events.js の説明と同じ
// どの回も、轟は誰かを助けて戦車を失い、真っ先に「全員いるか」と叫ぶ。第3戦のあとに明かす「死なせた部下、零」の伏線なので、消さない
const TODOROKI = 'todoroki';

export const TANK_SCENES = [
  {
    pages: [
      { put: { hero: 'stand' }, noise: 'far', text: '西方の街道。<em>地ひびき</em>が、近づいてくる。' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'shock' }, move: 'jump', noise: 'near', text: 'せ、<em>戦車</em>ッス！ 戦車が来たッス！' },
      { who: TODOROKI, put: { todoroki: 'stand', hirata: 'side', hero: 'back' }, face: { todoroki: 'kiai', hirata: 'base' }, tank: 'whole', noise: 'come', move: 'jump', text: '<em>戦車隊、参上</em>！ どけどけ、新品だぞ！' },
      { who: TODOROKI, face: { todoroki: 'smirk' }, text: '鉄甲連隊、伍長の<em>轟</em>だ。どうだ、この<em>つや</em>！' },
      { who: 'hero', text: '第一補給隊です。……<em>ぴかぴか</em>ですね。' },
      { text: 'その先に、古い<em>木の橋</em>が一本。荷車と戦車が、かち合った。' },
      { who: TODOROKI, face: { todoroki: 'base' }, text: '荷が先だ。米が届かなきゃ、<em>戦</em>にならん。' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: 'いい人ッス！ <em>お先に</em>失礼するッス！' },
      { text: '荷車が渡りきり、戦車が橋に乗った、<em>その時</em>。' },
      { face: { hero: 'shock', hirata: 'shock', todoroki: 'shock' }, tank: 'wreck', noise: 'bridge', text: 'バキバキバキッ！ ……<em>橋ごと</em>、落ちた。' },
      { who: TODOROKI, face: { todoroki: 'kiai' }, move: 'jump', text: '<em>全員いるか</em>！ 返事をしろ！' },
      { face: { hero: 'base', hirata: 'base' }, text: '川の中から、<em>三人分</em>の返事が聞こえた。' },
      { who: TODOROKI, face: { todoroki: 'cry' }, text: 'よし。……よくない！ <em>俺の新品</em>が！' },
      { who: 'hirata', text: '出来たてが、<em>水浸し</em>ッス……。' },
    ],
    reward: { morale: 5, face: { hero: 'smirk' }, text: '戦車は沈んだが、<em>荷は無事</em>だ！ 士気 +5' },
  },
  {
    pages: [
      { put: { hero: 'stand', todoroki: 'far' }, face: { todoroki: 'smirk' }, tank: 'whole', noise: 'come', text: 'また<em>地ひびき</em>だ。二台目の前で、轟が手を振っている。' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'smirk' }, text: '轟さん！ <em>新しいの</em>、もらえたッスか！' },
      { who: TODOROKI, put: { todoroki: 'stand', hirata: 'side', hero: 'back' }, text: 'おう！ 今度のは<em>水にも強い</em>ぞ。……たぶんな。' },
      { face: { hirata: 'base' }, text: 'そこへ、林から兵が出てきた。<em>けが人</em>を五人連れている。' },
      { who: TODOROKI, face: { todoroki: 'base' }, text: '……弾を<em>全部おろせ</em>。空けた所に、乗せる。' },
      { who: 'hero', face: { hero: 'shock' }, text: '弾なしで、<em>戦える</em>んですか？' },
      { who: TODOROKI, face: { todoroki: 'smirk' }, text: '戦えん！ だから、<em>飛ばす</em>ぞ！' },
      { face: { hirata: 'shock' }, noise: 'shell', text: '走り出してすぐ、敵に見つかった。<em>砲弾</em>が後ろに落ちる。' },
      { who: TODOROKI, face: { todoroki: 'kiai' }, move: 'jump', text: '降りろ！ <em>けが人が先</em>だ、林へ走れ！' },
      { tank: 'wreck', noise: 'blaze', text: '最後の一人が降りた直後、戦車は<em>火を噴いた</em>。' },
      { who: TODOROKI, move: 'jump', text: '<em>全員いるか</em>！ けが人もだ、数えろ！' },
      { who: 'hero', face: { hero: 'kiai', hirata: 'base' }, text: 'けが人五人、戦車の三人。……<em>全員います</em>！' },
      { who: TODOROKI, face: { todoroki: 'cry', hero: 'base' }, text: 'なら、よし。……<em>俺の二台目</em>は、いないがな！' },
      { who: 'hirata', face: { hirata: 'cry' }, text: '目の前で、<em>よく燃えてる</em>ッス……。' },
    ],
    reward: { stamina: 10, face: { hero: 'smirk', hirata: 'base' }, text: '衛生兵が<em>手当て</em>をしてくれた。 体力 +10' },
  },
  {
    pages: [
      { put: { hero: 'back', hirata: 'side', gaspar: 'mid' }, noise: 'far', text: '三度目の<em>地ひびき</em>。もう、誰も驚かない。' },
      { who: 'hirata', put: { todoroki: 'edge' }, face: { hirata: 'smirk', todoroki: 'smirk' }, tank: 'whole', noise: 'come', text: '<em>三台目</em>ッスね！ 今度は、大事にするッスよ！' },
      { who: TODOROKI, text: '任せろ！ ここは平らな一本道だ。<em>壊しようがない</em>！' },
      { who: 'gaspar', text: 'ア。<em>ウシ</em> イマス。' },
      { face: { hirata: 'shock', hero: 'shock' }, text: '道のまん中に、<em>牛の親子</em>。子牛が座りこんでいる。' },
      { who: TODOROKI, face: { todoroki: 'shock' }, move: 'jump', text: '<em>よけろーっ</em>！！' },
      { tank: 'wreck', noise: 'tree', text: 'ドゴォン！ ……戦車は<em>大木</em>に、めりこんだ。' },
      { who: TODOROKI, face: { todoroki: 'kiai' }, move: 'jump', text: '<em>全員いるか</em>！ 牛もだ！' },
      { who: 'gaspar', face: { gaspar: 'smirk', hirata: 'base', hero: 'base' }, text: 'ウシ、ニトウ。ヒト、サンニン。<em>ゲンキ</em>デス。' },
      { who: 'hero', text: 'よけた先に、木が<em>一本だけ</em>……。' },
      { who: TODOROKI, face: { todoroki: 'cry' }, text: 'もう三台だぞ。隊に、<em>なんて言えば</em>いいんだ。' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '『<em>牛は無事</em>』でいいッスよ！' },
      { who: TODOROKI, face: { todoroki: 'smirk', hero: 'smirk' }, text: '……それも<em>そうだな</em>！ はっはっは！' },
    ],
    reward: { luck: 1, text: '子牛に<em>なつかれた</em>！ ツキ +1' },
  },
];
