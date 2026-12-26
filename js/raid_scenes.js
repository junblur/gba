// 大空襲（149〜150週）の会話。南方への転戦命令（ALARM_SCENES）、爆撃の直前（SIREN_SCENES）、すぐあと（CLOCK_SCENES）に1回ずつ起きる
// 黒鉄大隊の氷室が初めて出る。「時計が遅れていた」が嘘だったことは、ここでは明かさない（第5戦のあとの話で明かす）
// 将校は名乗らない。黒田は背中を見ただけなので、名前もまだ知らない。書き方は events.js の説明と同じ
const KURODA = 'kuroda';
const HIMURO = 'himuro';
const RAID_ORDER_UNTIL = 152; // 命令で移っても、いつもの帰還の週は変えない

// もう南方にいるときにも通じるように、「移る」とは言わせない
export const ALARM_SCENES = [
  {
    place: 'depot_night',
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '夜ふけの補給基地に、<em>転戦命令</em>が届いた。次の任地は、南方だ。' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'こんな夜中に……。<em>ただごと</em>じゃないッス！' },
      { who: KURODA, put: { kuroda: 'stand' }, text: '南方の沖に、敵の<em>大編隊</em>が集まっている。' },
      { who: 'hero', face: { hero: 'shock' }, text: '……<em>大空襲</em>、ですか。' },
      { who: KURODA, face: { hero: 'base' }, text: '来週だ。防空壕へ、<em>水と薬</em>を運びこむ。' },
      { who: 'hirata', face: { hirata: 'base' }, text: 'みんなが<em>逃げる</em>所へ、俺らは<em>行く</em>んスね……。' },
      { who: KURODA, text: '補給隊とは、<em>そういうもの</em>だ。' },
      { who: 'hero', face: { hero: 'kiai' }, text: '一人でも多く、<em>壕に</em>入れましょう。' },
      { who: KURODA, text: '……その前に、<em>体を休めておけ</em>。全員だ。' },
      { who: 'hirata', face: { hirata: 'smirk' }, move: 'jump', text: '休むのも任務ッスね！ 俺、<em>得意</em>ッス！' },
      { who: KURODA, face: { hero: 'smirk', hirata: 'shock' }, text: 'お前は、<em>荷造り</em>が先だ。' },
    ],
    reward: { stamina: 30, marchesTo: 'south', until: RAID_ORDER_UNTIL, face: { hero: 'kiai', hirata: 'kiai' }, text: '支度を整え、<em>南方</em>へ！ 体力 +30' },
  },
];

export const SIREN_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near', kuroda: 'stand' }, face: { hero: 'shock', hirata: 'shock' }, text: 'ウゥーーッ！ <em>空襲警報</em>が鳴り響いた。' },
      { who: 'hirata', move: 'jump', text: '来たッス！ 空が、<em>真っ黒</em>ッス！' },
      { who: KURODA, face: { kuroda: 'kiai' }, text: '壕へ走れ！ 着いた者から、<em>名を言え</em>！' },
      { who: 'hirata', text: '平田！ 佐伯さん！ ……<em>一人</em>、足りないッス！' },
      { who: KURODA, text: '補充兵だ。<em>連れてくる</em>。お前たちは入れ。' },
      { who: 'hero', text: '<em>軍曹</em>！' },
      { put: { kuroda: 'off' }, text: '軍曹は、煙の中へ<em>引き返した</em>。' },
      { put: { himuro: 'edge' }, looks: { himuro: 'himuro_watch' }, face: { hero: 'base' }, text: '壕の前で、見知らぬ将校が<em>時計</em>を見ていた。' },
      { who: HIMURO, text: '壕は四つ。<em>定刻</em>に、すべての扉を閉める。' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '待つッス！ まだ<em>二人</em>、外にいるッス！' },
      { who: HIMURO, text: '二人を待てば、<em>百人</em>が死ぬ。計算は、済んでいる。' },
      { who: 'hero', face: { hero: 'kiai' }, text: 'それでも、<em>待ってください</em>！' },
      { who: HIMURO, looks: { himuro: 'himuro' }, face: { himuro: 'kiai' }, text: '……<em>例外はない</em>。早く、壕を選べ。' },
    ],
    reward: { face: { hero: 'shock', hirata: 'shock' }, text: '敵の<em>大編隊</em>が来た！<br>二度の爆撃を、生きのびろ！' },
  },
];

export const CLOCK_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '爆音がやんだ。残ったのは、<em>煙</em>だけだった。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: '軍曹……。<em>軍曹</em>ーっ！' },
      { put: { kuroda: 'stand', recruit: 'edge' }, face: { hero: 'shock' }, text: 'ギィ……。隣の壕の扉が開き、<em>二人</em>が出てきた。' },
      { who: KURODA, text: 'やかましい。……<em>一人も</em>、欠けておらんな。' },
      { who: 'hirata', face: { hirata: 'smirk', hero: 'smirk' }, move: 'jump', text: '<em>全員</em>いるッス！ 軍曹も、いるッス！' },
      { who: 'recruit', text: 'だめだと思いました。でも、扉が<em>まだ開いて</em>いて……。' },
      { who: 'hero', face: { hero: 'shock' }, text: '定刻は、<em>三分</em>も過ぎていたはずだ。' },
      { put: { recruit: 'off', hero: 'back', hirata: 'side', kuroda: 'mid', himuro: 'edge' }, looks: { himuro: 'himuro_watch' }, text: '将校が、<em>時計</em>のふたを閉じた。' },
      { who: HIMURO, text: '……<em>時計が、遅れていた</em>。それだけだ。' },
      { put: { himuro: 'off' }, text: '将校は、<em>振り返らずに</em>去っていった。' },
      { who: KURODA, face: { hero: 'base' }, text: '今の声。……<em>どこの隊</em>だ。' },
      { who: 'hirata', face: { hirata: 'base' }, text: '工兵ッス。壕に『<em>黒鉄大隊</em>』って書いてあったッス。' },
      { text: '軍曹は、煙の向こうを<em>いつまでも</em>見ていた。' },
    ],
    reward: { morale: 5, face: { hero: 'smirk', hirata: 'smirk' }, text: '<em>全員</em>で、生きのびた！ 士気 +5' },
  },
];
