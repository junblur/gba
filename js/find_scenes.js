// 「拾い物はなんですか？」の会話。拾うまで中身がわからないように、出だしは全部同じにする。書き方は events.js の説明と同じ
// 何かわかったところで、gift の絵を出す
// weeks: 見つかる週／onceFlag: 1プレイに1回だけの話。起きたら eventFlags にこの名前で残す
const LAST_WEEK = 200;
const AFTER_FIRST_MATCH = 17; // 手榴弾は体力が大きく減るので、最初の試合が終わるまでは出さない

const OPENING = [
  { put: { hero: 'stand', hirata: 'near' }, text: '道ばたに、<em>何か</em>が落ちている。' },
  { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '相棒、<em>お宝</em>かもしれないッス！ 拾ってみるッス！' },
];

export const FIND_SCENES = [
  {
    weeks: { from: 1, to: LAST_WEEK },
    pages: [
      ...OPENING,
      { who: 'hirata', face: { hirata: 'smirk' }, gift: 'kikoku_ball_good', text: 'これ……<em>野球の球</em>ッス！ まだ使えるッスよ！' },
      { who: 'kuroda', put: { kuroda: 'stand' }, text: '……球か。貸せ。<em>一球だけ</em>だ。' },
      { who: 'hirata', face: { hirata: 'shock' }, text: '隊長が一球で<em>やめたこと</em>、ないッスよね……。' },
    ],
    reward: { stamina: 10, luck: 1, face: { hero: 'smirk', hirata: 'smirk', kuroda: 'smirk' }, text: '<em>元気</em>が出た！ 体力 +10 ツキ +1' },
  },
  {
    weeks: { from: 1, to: LAST_WEEK },
    pages: [
      ...OPENING,
      { who: 'hirata', face: { hirata: 'smirk' }, gift: 'field_crop', text: '<em>イモ</em>ッス！ 丸々太った、立派なイモッス！' },
      { who: 'saeki', put: { saeki: 'stand' }, face: { saeki: 'smirk' }, text: '焼いて、みんなで<em>分けよう</em>。俺は端っこでいい。' },
      { who: 'hero', text: '佐伯、お前が<em>真ん中</em>を食え。いつも譲ってばかりだろ。' },
    ],
    reward: { stamina: 10, luck: 1, face: { hero: 'smirk' }, text: '<em>腹</em>が温まった！ 体力 +10 ツキ +1' },
  },
  {
    weeks: { from: 1, to: LAST_WEEK },
    pages: [
      ...OPENING,
      { who: 'hirata', face: { hirata: 'base' }, gift: 'leaflet', text: '紙ッスね。『<em>降伏</em>すれば、温かい飯が食える』……。' },
      { who: 'unique_shortstop', put: { unique_shortstop: 'stand' }, face: { unique_shortstop: 'kiai' }, text: '敵の<em>宣伝ビラ</em>っすね。誰が信じるんすか、こんなの！' },
      { who: 'hirata', text: '……<em>献立</em>まで書いてあるッス。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'shock' }, text: '……ちょ、<em>ちょっとだけ</em>見せてください。' },
      { who: 'hero', face: { hero: 'kiai' }, move: 'jump', text: '<em>信じるな</em>！ 焚きつけにするぞ！' },
    ],
    reward: { stamina: 5, luck: -1, gift: null, face: { hero: 'base', hirata: 'cry' }, text: '<em>ビラ</em>で暖まった。体力 +5 ツキ -1' },
  },
  {
    weeks: { from: AFTER_FIRST_MATCH, to: LAST_WEEK },
    onceFlag: 'hasFoundGrenade',
    pages: [
      ...OPENING,
      { who: 'hirata', face: { hirata: 'base' }, text: '丸くて、ずっしり重いッス。中で<em>音</em>がするッスよ？' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', gift: 'grenade', text: 'それは<em>手榴弾</em>だ！ 投げろ、平田！' },
      { who: 'hirata', face: { hirata: 'shock' }, move: 'jump', text: 'えっ、<em>野球</em>ッスか！？' },
      { who: 'hero', face: { hero: 'kiai' }, move: 'jump', text: 'いいから<em>遠投</em>だ！！' },
      { put: { hero: 'back', hirata: 'back' }, face: { hero: 'cry', hirata: 'cry' }, gift: null, text: '<em>ドカーン！</em> 爆風で、二人とも吹き飛ばされた。' },
    ],
    reward: { stamina: -30, luck: -1, points: -10, text: '命は<em>助かった</em>……。体力 -30 ツキ -1 経験点 -10' },
  },
];
