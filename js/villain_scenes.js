// 黒サソリの、「果たし状」（scorpion_scenes.js）のほかの話。「黒サソリ参上」（何度でも）・「約束の一球」と「悪党の頼みごと」（果たし状の3回目のあと）
// 書き方は events.js の説明と同じ。会話では、黒サソリにバットを持たせない（鉤の手で握れないため。海王団との試合では、鉤を外して打つ）。参上では影だけを見せ、話させない（果たし状の3回目で、初めて姿を見せるため）
const TEIM = 'teim';
const SCORPION = 'scorpion';
export const VILLAIN_GUESTS = [SCORPION, 'ball', 'letter'];
const SHADOW = { [SCORPION]: 'scorpion_shadow' };

// 約束の一球
export const REMATCH_SCENES = [
  {
    pages: [
      { put: { hero: 'back', hirata: 'side', [SCORPION]: 'far' }, looks: SHADOW, text: '夕暮れの空き地に、見覚えのある<em>影</em>が立っていた。' },
      { who: SCORPION, put: { [SCORPION]: 'duel' }, looks: { [SCORPION]: 'scorpion' }, face: { [SCORPION]: 'smirk', hirata: 'shock' }, text: '約束どおり、来てやったぜ。今度は<em>俺が投げる</em>。' },
      { who: TEIM, put: { [TEIM]: 'duel' }, face: { [TEIM]: 'smirk' }, text: 'やあ、サソリ。今日は<em>拳銃なし</em>だ。' },
      { who: SCORPION, put: { ball: 'glove' }, text: '打つのは……<em>そこのお前</em>だ。' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: 'お、<em>俺</em>！？' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '相棒！ <em>目をつぶっちゃダメ</em>ッス！' },
      { who: TEIM, face: { hero: 'kiai' }, text: '急がなくていい。<em>よく見て</em>、待つんだ。' },
      { who: SCORPION, face: { [SCORPION]: 'kiai' }, put: { [TEIM]: 'off', ball: 'pitched' }, move: 'jump', text: '<em>食らえ</em>！' },
      { text: '球は夕日の中から、<em>うなりを上げて</em>来た。' },
      { put: { ball: 'over' }, face: { hirata: 'shock' }, text: '<em>カキン！</em> 手がしびれた。球は、高く上がった。' },
      { who: SCORPION, face: { [SCORPION]: 'shock' }, move: 'jump', text: '……ハッ、<em>当てやがった</em>。' },
      { who: TEIM, put: { [TEIM]: 'duel', ball: 'off' }, face: { [TEIM]: 'smirk', hirata: 'smirk', hero: 'smirk' }, text: '言っただろう。<em>いい部隊</em>だって。' },
      { who: SCORPION, put: { [SCORPION]: 'far' }, looks: { [SCORPION]: 'scorpion_back' }, text: '……<em>腕を磨いて</em>、また来る。' },
      { who: 'hirata', face: { hirata: 'base' }, text: '<em>練習熱心な悪党</em>ッスね……。' },
    ],
    reward: { points: 20, put: { [SCORPION]: 'off' }, text: '悪党の球に、<em>食らいついた</em>！ 経験点 +20' },
  },
];

// 悪党の頼みごと
export const FAVOR_SCENES = [
  {
    place: 'depot_night',
    pages: [
      { put: { hero: 'stand' }, text: '夜の見張り。荷車のかげで、<em>何かが光った</em>。' },
      { who: SCORPION, put: { [SCORPION]: 'stand' }, face: { hero: 'shock' }, text: '……おい。<em>声を出すな</em>。' },
      { who: 'hero', move: 'jump', text: 'く、<em>黒サソリ</em>！？' },
      { who: SCORPION, looks: { [SCORPION]: 'scorpion_calm' }, text: 'その……<em>球を、受けてくれ</em>。' },
      { who: 'hero', face: { hero: 'base' }, text: '……<em>え</em>？' },
      { who: SCORPION, text: '悪党とは、<em>誰も投げ合わねえ</em>んだよ。' },
      { put: { ball: 'air' }, looks: { [SCORPION]: 'scorpion' }, face: { hero: 'smirk' }, text: '二人は月の下で、<em>黙って</em>投げ合った。' },
      { who: 'hero', text: '……<em>いい球</em>ですね。' },
      { who: SCORPION, face: { [SCORPION]: 'smirk' }, text: '<em>当たり前</em>だ。……もう一球。' },
      { who: TEIM, put: { [TEIM]: 'duel', ball: 'off' }, face: { [TEIM]: 'smirk' }, text: 'やあ。<em>混ぜてくれるかい</em>？' },
      { who: SCORPION, face: { [SCORPION]: 'shock' }, move: 'jump', text: '……<em>見てたのか</em>！' },
      { who: TEIM, text: '三人なら、<em>三角</em>に投げられるよ。' },
      { who: SCORPION, looks: { [SCORPION]: 'scorpion_calm' }, text: '……<em>朝まで</em>だぞ。' },
    ],
    reward: { morale: 5, luck: 1, looks: { [SCORPION]: 'scorpion' }, face: { [SCORPION]: 'smirk' }, text: '<em>球の音</em>が続いた。士気 +5 ツキ +1' },
  },
];

// 黒サソリ参上。出だしはいつも同じで、良い話か悪い話かは最後までわからない
const OPENING = [
  { put: { hero: 'back', hirata: 'side', [TEIM]: 'edge' }, gift: 'sting', text: '朝起きると、荷車に<em>サソリの絵</em>が描いてあった。' },
  { who: 'hirata', face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: '<em>また出た</em>ッス！！' },
  { who: TEIM, face: { [TEIM]: 'smirk' }, text: '黒サソリ、<em>参上</em>……か。やれやれ。' },
];

const VISITS = [
  { // グラブ
    pages: [
      { who: 'hirata', face: { hirata: 'cry' }, gift: null, text: '自分の<em>グラブ</em>が、ないッス！' },
      { gift: 'kikoku_glove_good', face: { hirata: 'shock' }, text: '次の朝。グラブは、<em>ぴかぴか</em>になって戻っていた。' },
      { who: TEIM, text: '悪党だけど、<em>道具には優しい</em>んだ。' },
      { who: 'hirata', face: { hirata: 'smirk', hero: 'smirk' }, text: '……<em>もう一回</em>、盗まれないッスかね。' },
    ],
    reward: { morale: 5, gift: null, text: 'みんな、<em>道具を磨いた</em>。士気 +5' },
  },
  { // 米俵
    pages: [
      { who: 'hirata', face: { hirata: 'cry' }, gift: null, text: '米が、<em>減ってる</em>ッス！' },
      { who: 'hero', put: { letter: 'ground' }, text: '手紙がある。……『<em>うまかった</em>』。' },
      { who: 'hirata', face: { hirata: 'kiai' }, move: 'jump', text: '<em>感想</em>は、いらないッス！' },
      { who: TEIM, text: '裏にもあるよ。『<em>少し固い</em>』。' },
    ],
    reward: { food: -5, face: { hero: 'cry', hirata: 'cry' }, text: '<em>米</em>を取られた……。食糧 -5' },
  },
  { // 干し肉
    pages: [
      { who: 'hirata', gift: 'jerky', text: '荷車に、<em>干し肉</em>が置いてあるッス。' },
      { who: 'hero', put: { letter: 'ground' }, face: { hero: 'base' }, text: '『練習を見た。<em>もっと食え</em>』。' },
      { who: 'hirata', face: { hirata: 'base' }, text: '悪党に、<em>心配されてる</em>ッス……。' },
      { who: TEIM, text: '弱い相手には、<em>勝ちたくない</em>のさ。' },
    ],
    reward: { food: 10, gift: null, face: { hero: 'smirk', hirata: 'smirk' }, text: '<em>ありがたく</em>食べた！ 食糧 +10' },
  },
  { // 落とし穴
    pages: [
      { put: { [SCORPION]: 'far', [TEIM]: 'off' }, looks: SHADOW, gift: null, text: '丘の上に、<em>黒い影</em>が立っていた。' },
      { who: 'hirata', face: { hirata: 'kiai', hero: 'kiai' }, move: 'jump', text: '<em>今日こそ</em>、捕まえるッス！' },
      { put: { hero: 'fallen', hirata: 'fallen', [TEIM]: 'fallen' }, face: { hero: 'shock', hirata: 'shock', [TEIM]: 'base' }, text: '<em>ドサドサッ！</em> 三人とも、穴に落ちた。' },
      { who: TEIM, put: { [SCORPION]: 'off' }, text: 'やあ。……<em>いい穴</em>だね。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: '<em>褒めてる場合</em>じゃないッス！' },
    ],
    reward: { stamina: -5, face: { hero: 'cry' }, text: '出るのに、<em>昼までかかった</em>……。体力 -5' },
  },
  { // 毒蛇
    pages: [
      { who: 'hirata', gift: null, text: '天幕の前に、<em>蛇</em>が転がってるッス……！' },
      { who: TEIM, face: { [TEIM]: 'shock' }, text: '<em>毒蛇</em>だ。寝ている間に、入る所だったね。' },
      { who: 'hero', face: { hero: 'base' }, text: '蛇に、<em>鉤の跡</em>がある……。' },
      { put: { [SCORPION]: 'far', [TEIM]: 'duel' }, looks: SHADOW, text: '遠くの丘で、<em>黒い影</em>が、こちらを見ていた。' },
      { who: TEIM, face: { [TEIM]: 'smirk', hirata: 'base' }, text: '……<em>借り</em>が、できたね。' },
    ],
    reward: { luck: 1, put: { [SCORPION]: 'off' }, face: { hero: 'smirk', hirata: 'smirk' }, text: '悪党に、<em>助けられた</em>。ツキ +1' },
  },
];

export const RAIDER_SCENES = VISITS.map(({ pages, ...visit }) => ({ weeks: { from: 1, to: 200 }, ...visit, pages: [...OPENING, ...pages] }));
