// テイムと出会う3回の会話。西方だけで起き、3回目で部隊に入る。書き方は events.js の説明と同じ。
// 戦争そっちのけで、西部の宿敵「黒サソリ」を追ってきた男。どう見ても敵なのに、誰も強く言えない
const TEIM = 'teim';

export const TEIM_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', hirata: 'near' }, text: '荷を運ぶ途中、砂ぼこりの中から<em>見慣れない男</em>が現れた。' },
      { who: TEIM, put: { teim: 'stand', hirata: 'back' }, face: { teim: 'smirk' }, text: 'やあ、いい朝だね。<em>人</em>を探しているんだ。' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '金の髪に、青い目……。どう見ても、<em>敵</em>の……！' },
      { who: 'hirata', face: { hirata: 'shock' }, text: '相棒、<em>言っちゃ駄目</em>ッス！ 目を合わせるなッス！' },
      { face: { teim: 'kiai' }, text: '男の手が、腰の<em>拳銃入れ</em>へ伸びた。二人は息をのむ。' },
      { who: TEIM, face: { teim: 'base' }, text: 'この<em>人相書き</em>の男を知らないかい？ 宿敵の<em>黒サソリ</em>さ。' },
      { who: 'hero', face: { hero: 'base', hirata: 'base' }, text: '……今は、<em>戦争中</em>なんだが。' },
      { who: TEIM, face: { teim: 'smirk' }, text: 'おや、そうなのかい？ 僕は<em>テイム</em>。缶詰をどうぞ。' },
    ],
    reward: { food: 10, face: { hirata: 'smirk' }, text: '<em>テイム</em>に缶詰をもらった。 食糧 +10' },
  },
  {
    pages: [
      { put: { hero: 'stand', unique_pitcher: 'side' }, text: '荷をおろしていると、聞き覚えのある<em>口笛</em>が近づいてきた。' },
      { who: TEIM, put: { teim: 'stand' }, face: { teim: 'smirk' }, text: 'やあ、<em>また会った</em>ね。黒サソリは、この先の谷へ逃げたよ。' },
      { who: 'unique_pitcher', text: '……あの人、<em>敵</em>ですよね？ 放っておいていいんですか？' },
      { who: 'hero', text: '言うな。……<em>いい奴</em>なんだ。' },
      { who: TEIM, face: { teim: 'kiai' }, text: '二人とも、<em>動かないで</em>。' },
      { who: 'hero', face: { hero: 'shock', unique_pitcher: 'shock' }, move: 'jump', text: '<em>伏せろ</em>ーっ！' },
      { text: '目にも止まらぬ早撃ち。<em>野球の球</em>が、足元の毒蛇を払った。' },
      { who: TEIM, face: { teim: 'smirk', hero: 'base', unique_pitcher: 'base' }, text: '弾は、<em>黒サソリ</em>のために取ってあるんだ。' },
      { who: 'unique_pitcher', face: { unique_pitcher: 'smirk' }, text: '……敵ですけど、<em>いい人</em>ですね。' },
    ],
    reward: { luck: 1, face: { hero: 'smirk' }, text: '<em>テイム</em>に助けられた。 ツキ +1' },
  },
  {
    pages: [
      { put: { hero: 'back', gaspar: 'side', teim: 'edge' }, text: '基地の門に、<em>テイム</em>が帽子を押さえて立っていた。' },
      { who: TEIM, text: '黒サソリは<em>野球</em>に目がない。試合をすれば、必ず来る。' },
      { who: TEIM, face: { teim: 'kiai' }, text: '頼む。僕を、君たちの<em>隊</em>に入れてくれないか。' },
      { who: 'gaspar', face: { gaspar: 'smirk' }, text: 'テイム、<em>イイヒト</em>。ワタシト オナジ ニオイ スル。' },
      { who: 'kuroda', put: { kuroda: 'mid' }, text: '……書類だ。<em>出身</em>を書け。' },
      { who: TEIM, face: { teim: 'smirk' }, text: '<em>『西部』</em>、と。広くて、いい所ですよ。' },
      { who: 'hero', face: { hero: 'shock' }, text: '（軍曹、それは<em>西方</em>のことじゃ……！）' },
      { who: 'kuroda', text: '西部……<em>西方戦線</em>だな。よし、入れ。' },
      { who: 'hero', face: { hero: 'base' }, text: '軍曹、<em>わかってて</em>言ってますよね……？' },
    ],
    reward: { joins: TEIM, face: { hero: 'smirk' }, text: '<em>テイム</em>（投手・控え二塁手）が部隊に加わった！' },
  },
];
