// 「鷲尾、四度目の空」の会話。3回続きで、鷲尾本人が強くなる。書き方は events.js の説明と同じ
// 撃墜された鷲尾を助けた3回（events.js の WASHIO_SCENES）と、1回ずつつながっている
// 1・2回目で能力値が上がり、3回目で、鷲尾だけの「起死回生」を覚える
// 「九死一生」の話はまだ起きていないこともあるので、ここでは触れない
const WASHIO = 'washio';

export const WINGS_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near', washio: 'stand' }, text: '打撃の稽古。鷲尾が、<em>手元で落ちる球</em>だけ空振りする。' },
      { who: 'hirata', face: { hirata: 'shock' }, text: '鷲尾さん、落ちる球だけ<em>体が固まってる</em>ッス！' },
      { who: WASHIO, text: '……落ちるものを見ると、<em>操縦席</em>を思い出してな。' },
      { who: WASHIO, face: { washio: 'cry' }, text: '一度目に落ちた時は、<em>生きてるか</em>も分からなかった。' },
      { who: 'hero', face: { washio: 'base' }, text: '俺が答えたな。『<em>生きてるさ</em>』って。' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '三回も落ちたんスから、<em>落ちる先</em>は一番くわしいッス！' },
      { who: WASHIO, face: { washio: 'shock', hero: 'shock' }, text: '……<em>ひどい</em>言い方だな、おい。' },
      { who: WASHIO, face: { washio: 'smirk', hero: 'base' }, text: 'だが、その通りだ。落ちる先で<em>待つ</em>か。' },
      { who: 'hero', face: { hero: 'kiai' }, text: 'いくぞ。……<em>落ちる球</em>だ！' },
      { face: { washio: 'kiai', hirata: 'shock', hero: 'shock' }, text: '<em>カーン！</em> 落ちかけた球が、空へ帰っていった。' },
      { who: WASHIO, face: { washio: 'smirk', hirata: 'smirk', hero: 'smirk' }, text: 'ほらな。落ちても、<em>終わり</em>じゃない。' },
    ],
    reward: { grows: { id: WASHIO, stats: { meet: 5 } }, face: { hero: 'smirk', hirata: 'smirk', washio: 'smirk' }, text: '<em>鷲尾</em>が強くなった！ 巧打 +5' },
  },
  {
    pages: [
      { put: { hero: 'stand', washio: 'stand' }, text: '草むらに、焼けた<em>戦闘機</em>の残がいがあった。' },
      { who: WASHIO, text: '俺の機体だ。<em>二度目</em>に落ちた時のな。' },
      { who: 'hero', text: '『<em>機体を失くすな</em>』と言われたやつか。' },
      { who: WASHIO, face: { washio: 'smirk' }, text: '見つけたと知らせたら、今度は『<em>返せ</em>』とさ。' },
      { who: 'hero', face: { hero: 'shock' }, text: '燃え残りは、<em>プロペラ</em>一枚だけだぞ。' },
      { who: 'saeki', put: { washio: 'mid', saeki: 'edge' }, face: { hero: 'base' }, text: 'いい木だ。<em>バット</em>になるな。俺に削らせてくれ。' },
      { who: 'saeki', face: { saeki: 'smirk' }, text: '娘に<em>木馬</em>を作ったことがある。丈夫にできるぞ。' },
      { face: { hero: 'base' }, text: '佐伯が一晩かけて、プロペラを<em>バット</em>に仕上げた。' },
      { who: WASHIO, face: { washio: 'kiai', saeki: 'base' }, move: 'jump', text: '機体の代わりに、<em>球</em>を空へ返す！' },
      { face: { hero: 'shock', saeki: 'shock' }, text: '<em>ブォン！ カキーン！！</em> 球は、雲の高さまで上がった。' },
      { who: WASHIO, face: { washio: 'smirk', hero: 'smirk', saeki: 'smirk' }, text: '……よく<em>飛ぶ</em>。いい機体だ。' },
    ],
    reward: { grows: { id: WASHIO, stats: { power: 6 } }, face: { hero: 'smirk', saeki: 'smirk', washio: 'smirk' }, text: '<em>鷲尾</em>が強くなった！ 長打力 +6' },
  },
  {
    pages: [
      { put: { hero: 'stand', washio: 'stand' }, text: '鷲尾に、海軍から<em>封筒</em>が届いた。' },
      { who: WASHIO, face: { washio: 'smirk' }, text: '見ろよ。俺の<em>戦死の知らせ</em>だ。今ごろ着いた。' },
      { who: 'hero', face: { hero: 'shock' }, text: '本人に<em>届いてる</em>ぞ……。' },
      { who: WASHIO, text: '階級も一つ上がった。<em>生きてるうち</em>は上がらんのにな。' },
      { who: WASHIO, face: { washio: 'cry', hero: 'base' }, text: '……続きに、<em>隊の連中</em>の名前もある。全員だ。' },
      { who: WASHIO, text: '生きてる俺が、<em>書き間違い</em>みたいだ。' },
      { who: 'kuroda', put: { washio: 'edge', kuroda: 'mid' }, text: '間違いは、その紙だ。<em>うちの名簿</em>には、生きて載っている。' },
      { who: 'hero', face: { hero: 'smirk' }, text: '<em>四度目</em>も、また拾いに行くさ。' },
      { who: WASHIO, face: { washio: 'shock' }, text: '……もう、<em>飛行機</em>はないぞ。' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'kiai' }, text: '試合の話だ。<em>二死</em>でも、試合は終わらない。' },
      { who: WASHIO, put: { hero: 'stand' }, face: { washio: 'kiai', hero: 'smirk' }, move: 'jump', text: '<em>二つ死んでから</em>が、俺の出番だ！' },
      { face: { washio: 'base', hero: 'base' }, text: '鷲尾は紙をたたみ、仲間の名を<em>バット</em>に書いた。' },
      { who: WASHIO, face: { washio: 'smirk', kuroda: 'smirk', hero: 'smirk' }, text: '……<em>全員</em>で、打ちに行くぞ。' },
    ],
    reward: {
      grows: { id: WASHIO, ability: 'kishi' },
      face: { hero: 'smirk', kuroda: 'smirk', washio: 'smirk' },
      text: '<em>鷲尾</em>は「<em>起死回生</em>」を覚えた！<br>二死からが、本当の勝負',
    },
  },
];
