// 北方の3回続きの話「雪だるまの見張り」。第2戦のあと、北方にいるあいだだけ起きる。書き方は events.js の説明と同じ
// 雪村が雪をかぶった姿は、looks で絵を入れ替える（snowman_yuki。表情が shock のときだけ、雪の下の目が開く）
// 3回目は、「春に届いた冬服」（snow_scenes.js）の最後の約束「次の冬服は、冬に頼む」の続き
const KURODA = 'kuroda';
const YUKIMURA = 'yukimura';
const COVERED = { yukimura: 'snowman_yuki' };
const UNCOVERED = { yukimura: 'yukimura' };

export const SNOWMAN_SCENES = [
  {
    pages: [
      { put: { hero: 'back', hirata: 'side' }, text: '北方の陣地。夜の見張りの<em>人手</em>が、足りない。' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: 'ひらめいたッス！ <em>雪だるま</em>を、見張りに立てるッス！' },
      { put: { snowman_1: 'left', snowman_2: 'middle', snowman_3: 'right' }, text: '日暮れまでかけて、帽子をかぶせた雪だるまを<em>九つ</em>作った。' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: 'これで<em>倍の人数</em>に見えるッス！' },
      { who: 'hero', face: { hero: 'smirk' }, text: '飯を食わないのが、<em>何より</em>だな。' },
      { put: { kuroda: 'mid', yukimura: 'edge' }, looks: COVERED, face: { hero: 'base', hirata: 'base' }, text: '翌朝。黒田軍曹が、雪だるまを<em>数えて</em>いた。' },
      { who: KURODA, text: '……<em>十</em>、ある。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'えっ？ 作ったのは<em>九つ</em>ッスよ！' },
      { who: 'hero', text: '一つだけ、<em>帽子</em>が暖かそうだな。' },
      { face: { yukimura: 'shock', hero: 'shock' }, text: '右端の雪だるまの<em>目</em>が、開いた。' },
      { text: '『……<em>交代</em>は、まだか。』' },
      { who: 'hirata', put: { hirata: 'back' }, face: { hirata: 'cry' }, move: 'jump', text: '<em>しゃべったッスーー！！</em>' },
      { who: YUKIMURA, looks: UNCOVERED, face: { yukimura: 'base' }, move: 'jump', text: '……<em>雪村</em>だ。応援の見張りに、来ている。' },
      { who: 'hero', face: { hero: 'base' }, text: '曹長殿！ いつから、<em>そこに</em>？' },
      { who: YUKIMURA, text: '昨日の、<em>日暮れ</em>からだ。' },
      { who: KURODA, face: { kuroda: 'shock' }, text: '……<em>一晩</em>、動かずに？' },
      { who: YUKIMURA, face: { yukimura: 'smirk', kuroda: 'base' }, text: '待つことなら、<em>負けん</em>。' },
      { who: 'hirata', put: { hirata: 'side' }, face: { hirata: 'base' }, text: '雪だるまより、<em>雪だるま</em>ッス……。' },
    ],
    reward: { morale: 5, face: { hero: 'smirk', hirata: 'smirk' }, text: '<em>最強の見張り</em>が、いてくれた！ 士気 +5' },
  },
  {
    pages: [
      { put: { hero: 'back', hirata: 'side', yukimura: 'edge' }, text: '雪晴れの朝。<em>北嶺守備隊</em>が、訪ねてきた。' },
      { who: 'hirata', put: { snowball: 'hirata' }, face: { hirata: 'kiai' }, move: 'jump', text: '待ってたッス！ <em>雪合戦</em>ッス！' },
      { who: YUKIMURA, text: '……<em>受けて立つ</em>。' },
      { put: { snowball: 'yukimura' }, text: '平田の雪玉が、曹長の<em>帽子</em>に当たった。' },
      { who: 'hirata', put: { snowball: 'away' }, face: { hirata: 'smirk' }, text: '当たったッス！ ……<em>投げ返さない</em>んスか？' },
      { who: YUKIMURA, text: '……<em>まだだ</em>。' },
      { who: 'hero', put: { hero: 'stand' }, face: { hero: 'kiai' }, move: 'jump', text: 'なら、<em>遠慮なく</em>いきますよ！' },
      { looks: COVERED, face: { hero: 'base', hirata: 'base' }, text: '一時間、二時間。曹長は<em>的になったまま</em>、動かない。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: 'も、もう<em>腕</em>が上がらないッス……。' },
      { who: 'hero', put: { hero: 'back' }, text: '日が暮れる。……<em>引き分け</em>にして、帰ろう。' },
      { put: { hero: 'leaving', hirata: 'leaving' }, face: { yukimura: 'shock', hirata: 'base' }, text: '二人が<em>帰りかけた</em>、その時だった。' },
      { who: YUKIMURA, put: { snowball: 'hero' }, looks: UNCOVERED, face: { yukimura: 'kiai' }, move: 'jump', text: '……<em>今だ</em>。' },
      { who: 'hero', put: { hero: 'back', hirata: 'side', snowball: 'fallen' }, face: { hero: 'shock', hirata: 'shock' }, move: 'jump', text: '<em>ぐはっ！</em>' },
      { who: YUKIMURA, face: { yukimura: 'smirk' }, text: '……<em>待った甲斐</em>があった。' },
      { who: 'hirata', face: { hirata: 'cry', hero: 'cry' }, text: 'たった<em>一球</em>で、負けたッス……。' },
    ],
    reward: { stamina: -5, points: 10, face: { hero: 'smirk', hirata: 'smirk' }, text: '<em>一球の重み</em>を、体で学んだ！ 体力 -5 経験点 +10' },
  },
  {
    place: 'north_night',
    pages: [
      { put: { hero: 'back', kuroda: 'side' }, text: '吹雪の夜。<em>冬服</em>の荷を背負い、北嶺守備隊の陣地へ急ぐ。' },
      { who: KURODA, move: 'shiver', text: '止まるな。……<em>今年は</em>、待たせん。' },
      { who: 'hero', face: { hero: 'kiai' }, move: 'jump', text: '軍曹、<em>灯り</em>です！ 陣地が見えました！' },
      { put: { yukimura: 'edge' }, looks: COVERED, face: { hero: 'base' }, text: '門の前に、<em>雪だるま</em>が一つ立っていた。' },
      { who: KURODA, put: { kuroda: 'facing' }, text: '<em>雪村曹長</em>。見張り、ご苦労さまです。' },
      { who: YUKIMURA, looks: UNCOVERED, face: { yukimura: 'base', hero: 'shock' }, move: 'jump', text: '……<em>よく</em>、分かったな。' },
      { who: KURODA, face: { hero: 'base' }, text: '冬服です。今度は、<em>冬に</em>届けました。' },
      { text: '曹長は、荷の<em>結び目</em>を、ゆっくりとほどいた。' },
      { who: YUKIMURA, face: { yukimura: 'smirk' }, text: '……まだ、<em>待っていない</em>ぞ。' },
      { who: KURODA, face: { kuroda: 'smirk' }, text: '<em>約束</em>、しましたから。' },
      { who: YUKIMURA, face: { yukimura: 'base' }, text: '若いの。礼に、<em>待ち方</em>を教えてやる。' },
      { put: { kuroda: 'side', hero: 'stand', snowball: 'yukimura' }, face: { kuroda: 'base', hero: 'base' }, text: '雪の中に立ち、曹長の<em>雪玉</em>を待つ。' },
      { who: YUKIMURA, put: { snowball: 'over' }, face: { yukimura: 'kiai' }, move: 'jump', text: '動くな。外れる球は、<em>勝手に</em>外れる。' },
      { who: 'hero', face: { hero: 'smirk' }, text: '……<em>見えた</em>。今のは、外れる球だ。' },
      { who: YUKIMURA, face: { yukimura: 'smirk' }, text: '……<em>合格</em>だ。' },
    ],
    reward: { ability: 'secchu', face: { hero: 'kiai' }, text: '「<em>雪中不動</em>」を覚えた！ 四球を選びやすく、与えにくくなる' },
  },
];
