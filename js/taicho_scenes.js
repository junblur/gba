// お助け犬「タイチョー」の会話。書き方は events.js の説明と同じ。起きる週や確率は taicho.js
// 口調の決まり: タイチョーは「ワフッ！」としか言わない。平田は「〜ッス」、堰口は「何言ってんすか！」「〜っす」
// 絵は、作者の6表情だけ。物をくわえた姿や、座った姿は描かないので、文でもそう書かず、もらう物は吹き出しに出す。「呆れ」は looks で taicho_calm に替える
import { PYO_GUIDE_ID, TAICHO_WEEKS, hasLearner } from './taicho.js';

const DOG = 'taicho';
const CALM = { [DOG]: 'taicho_calm' };
const NORMAL = { [DOG]: DOG };
export const TAICHO_GUESTS = [DOG]; // 部隊の人ではないので、隊にいるかを調べない

const TRIO = { hero: 'back', hirata: 'side', unique_shortstop: 'edge' };
const ALL = { ...TRIO, [DOG]: 'front' };
const GIFTS = ['onigiri', 'fruit', 'enemy_ration', 'brown_sugar', 'hardtack', 'sake', 'old_map', 'home_letter', 'bandage'];
const smiles = { hero: 'smirk', hirata: 'smirk', unique_shortstop: 'smirk', [DOG]: 'smirk' };

export const TAICHO_MEET_SCENES = [
  { // 名付け親
    pages: [
      { put: TRIO, text: '飯の支度中。足元で、<em>何か</em>が動いた。' },
      { who: DOG, put: { [DOG]: 'front' }, face: { hirata: 'shock', unique_shortstop: 'shock' }, move: 'jump', text: '<em>ワフッ！</em>' },
      { who: 'hirata', face: { hirata: 'smirk' }, move: 'jump', text: '<em>犬</em>ッス！ 白くて、ふわふわッス！' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'base' }, text: '首輪がある。……<em>迷子</em>っすかね。' },
      { who: 'hero', text: '札に<em>名前</em>は……。こすれて、読めないな。' },
      { who: 'hirata', face: { hirata: 'kiai' }, text: 'じゃあ、自分が付けるッス！ <em>「タイチョー」</em>ッス！' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'shock' }, text: '何言ってんすか！ 俺ら、<em>犬の部下</em>っすか！？' },
      { who: DOG, face: { [DOG]: 'smirk' }, move: 'jump', text: '<em>ワフッ！</em>' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: 'ほら、<em>返事した</em>ッス！ 決まりッスね！' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'cry' }, text: '……<em>俺も</em>、考えてたんすよ。名前。' },
      { who: 'hero', face: { hero: 'smirk' }, text: '顔に、<em>うらやましい</em>と書いてあるぞ。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'kiai' }, move: 'jump', text: 'か、書いてないっす！ この汗は、<em>ただの汗</em>っす！' },
    ],
    reward: { morale: 5, face: smiles, text: '<em>タイチョー</em>が、ついてくるようになった！<br>士気 +5' },
  },
];

const ALWAYS = TAICHO_WEEKS;
export const TAICHO_SCENES = [
  { // 物を持ってくる
    weeks: ALWAYS,
    randomItems: GIFTS,
    pages: [
      { put: TRIO, text: '朝から、<em>タイチョーの姿</em>が見えない。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: 'タイチョー……。<em>家出</em>ッスか……？' },
      { who: DOG, put: { [DOG]: 'front' }, face: { hirata: 'shock', [DOG]: 'smirk' }, move: 'jump', text: '<em>ワフッ！</em>' },
      { who: 'unique_shortstop', face: { hirata: 'smirk' }, text: '帰ってきたっす！ ……足元に、<em>何か置いた</em>っすよ？' },
      { who: 'hero', text: 'どこから<em>持ってきた</em>んだ、これ。' },
      { who: 'hirata', text: '<em>補給</em>ッス！ さすが、補給隊の隊長ッス！' },
    ],
    reward: { face: smiles, text: '<em>{item}</em>をもらった！' },
  },
  { // モフモフ
    weeks: ALWAYS,
    pages: [
      { put: ALL, face: { hirata: 'cry', unique_shortstop: 'cry' }, text: '任務続きで、みんな<em>くたくた</em>だ。' },
      { who: 'hirata', text: 'もう、一歩も動けないッス……。……<em>ん？</em>' },
      { who: DOG, face: { [DOG]: 'smirk' }, text: '<em>ワフ。</em>' },
      { who: 'hirata', put: { hirata: 'close', [DOG]: 'low' }, face: { hirata: 'smirk' }, move: 'jump', text: '<em>モフモフ</em>ッス！ あったかいッス！' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'base' }, text: '平田さん、<em>長い</em>っす。交代っすよ、交代！' },
      { who: 'unique_shortstop', put: { hirata: 'side', unique_shortstop: 'between', [DOG]: 'right' }, face: { unique_shortstop: 'smirk' }, text: '……はぁ。<em>これは</em>、だめになるっす。' },
      { who: 'hero', face: { hero: 'smirk' }, text: '次は、<em>俺の番</em>だからな。' },
    ],
    reward: { luck: 1, stamina: 5, face: smiles, text: '三人で<em>癒やされた</em>。ツキ +1 体力 +5' },
  },
  { // ピョーを拾ってくる
    weeks: ALWAYS,
    metEvent: PYO_GUIDE_ID,
    hasPyo: true,
    pages: [
      { put: ALL, text: 'タイチョーが、しきりに<em>地面を掘っている</em>。' },
      { who: 'hirata', text: '骨ッスか？ <em>芋</em>なら、うれしいッス！' },
      { who: DOG, face: { [DOG]: 'kiai' }, move: 'jump', text: '<em>ワフッ！ ワフッ！</em>' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'shock' }, move: 'jump', text: 'こ、これ……<em>ピョー</em>じゃないっすか！' },
      { who: 'hirata', face: { hirata: 'shock', [DOG]: 'smirk' }, text: '自分の<em>お給料</em>より、稼いでないッスか？' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'smirk' }, text: '本部に届けて、<em>隊の分</em>にしてもらうっす！' },
    ],
    reward: { face: smiles, text: '<em>ピョー +{pyo}</em><br>次に司令本部へ帰ると、受け取れる。' },
  },
  { // 能力を覚える。めったに起きない
    weeks: ALWAYS,
    isRare: true,
    isReady: hasLearner,
    hasLearner: true,
    pages: [
      { put: ALL, text: '夕方。球を持つと、タイチョーの<em>目が変わった</em>。' },
      { who: DOG, face: { [DOG]: 'kiai' }, move: 'jump', text: '<em>ワフッ！</em>' },
      { who: 'hirata', face: { hirata: 'shock' }, text: '<em>特訓</em>ッスか？ タイチョーが、教官ッスか？' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'kiai' }, text: 'なめないでくださいよ！ <em>犬には</em>負けないっす！' },
      { face: { hero: 'kiai', hirata: 'kiai' }, text: '投げる。追う。<em>日が暮れるまで</em>、くり返した。' },
      { who: 'hirata', face: { hirata: 'cry', unique_shortstop: 'cry' }, text: '一球も、<em>勝てなかった</em>ッス……。' },
      { who: 'hero', face: { hero: 'base' }, text: 'でも、今の動き……。<em>何か、つかんだ</em>ぞ。' },
    ],
    reward: { face: smiles, text: '{learner}が、特殊能力<br>「<em>{ability}</em>」を覚えた！' },
  },
  { // 群れの順番。凍司が隊にいるときだけ、1回だけ
    weeks: ALWAYS,
    onceFlag: 'hasBeenRanked',
    pages: [
      { put: { hero: 'back', hirata: 'side', unique_shortstop: 'between', [DOG]: 'low' }, text: '堰口が、タイチョーに<em>芸を教えている</em>。' },
      { who: 'unique_shortstop', text: 'タイチョー、<em>待て</em>っす！ ……待て。おーい？' },
      { who: DOG, looks: CALM, text: '……<em>ワフ。</em>' },
      { who: 'hirata', face: { hirata: 'kiai' }, text: '名付け親に任せるッス！ <em>お手</em>ッス！ ……お手！' },
      { who: 'touji', put: { touji: 'edge' }, text: '……<em>スタヤーチ（待て）</em>。' },
      { looks: NORMAL, face: { [DOG]: 'shock', hirata: 'shock', unique_shortstop: 'shock' }, text: 'タイチョーが、<em>ぴたりと</em>止まった。' },
      { who: 'hirata', move: 'jump', text: 'い、<em>一発</em>ッス！？' },
      { who: 'touji', face: { [DOG]: 'base' }, text: '……狼の匂いだ。<em>群れの順番</em>を、決めている。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'base' }, text: 'じゃあ、<em>俺たち</em>は何番目っすか？' },
      { who: 'touji', text: '……<em>そいつの、下</em>だ。' },
      { who: 'hirata', face: { hirata: 'cry', unique_shortstop: 'cry' }, move: 'jump', text: '自分ら、<em>犬より下</em>だったんスか！？' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'kiai' }, move: 'jump', text: '何言ってんすか！ <em>今日から</em>巻き返すっすよ！' },
      { who: 'touji', face: { touji: 'smirk' }, text: '……<em>ハラショー（いいぞ）</em>。' },
    ],
    reward: { luck: 1, morale: 5, face: { hirata: 'kiai', unique_shortstop: 'kiai', [DOG]: 'smirk' }, text: '二人が<em>奮起</em>した！ ツキ +1 士気 +5' },
  },
  { // 食料強奪
    weeks: ALWAYS,
    isReady: ({ food = 0 }) => food > 0,
    pages: [
      { put: { ...TRIO }, face: { hirata: 'shock' }, text: '朝。<em>米袋</em>が、軽くなっている。' },
      { who: 'hirata', move: 'jump', text: '<em>泥棒</em>ッス！ 食糧が、やられたッス！' },
      { who: 'unique_shortstop', text: '落ち着くっす。……<em>足跡</em>が、残ってるっすよ。' },
      { who: 'hero', text: '小さいな。丸くて、<em>肉球</em>が……。' },
      { who: DOG, put: { [DOG]: 'front' }, face: { hero: 'shock', unique_shortstop: 'shock', [DOG]: 'smirk' }, text: '<em>……ワフ。</em>' },
      { who: 'hero', face: { hero: 'kiai' }, text: '口の周りに、<em>米粒</em>が付いてるぞ！' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: 'まあまあ。<em>育ち盛り</em>ッスから！' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'smirk' }, text: 'そうっすよ。<em>育ち盛り</em>っすから！' },
      { who: 'hero', face: { hero: 'base' }, text: '……お前たち、<em>甘すぎる</em>ぞ。' },
    ],
    reward: { food: -8, text: '食糧を<em>食べられた</em>。食糧 -8' },
  },
  { // 敵前で「ワフッ！」
    weeks: ALWAYS,
    pages: [
      { put: { hero: 'duck', hirata: 'duck', unique_shortstop: 'duck' }, text: '任務の途中。物陰に伏せて、<em>敵が通る</em>のを待つ。' },
      { who: 'hirata', text: '……静かに。<em>息も</em>、止めるッス。' },
      { who: 'unique_shortstop', text: '……平田さん。<em>隣に</em>、何かいるっす。' },
      { put: { [DOG]: 'right' }, face: { hero: 'shock', hirata: 'shock', unique_shortstop: 'shock' }, text: '<em>タイチョー</em>だ。なぜか、ついてきていた。' },
      { who: 'hero', text: '……いい子だ。<em>頼むから</em>、静かに……。' },
      { who: DOG, face: { [DOG]: 'smirk' }, move: 'jump', text: '<em>ワフッ！</em>' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'cry' }, text: '……<em>見つかった</em>っす。' },
      { who: 'hirata', put: { hero: 'leaving', hirata: 'leaving', unique_shortstop: 'leaving' }, face: { hirata: 'cry' }, move: 'jump', text: '<em>走るッスーーっ！</em>' },
      { who: 'unique_shortstop', move: 'jump', text: 'タイチョー、<em>いちばん速い</em>っす！' },
    ],
    reward: { stamina: -5, face: { [DOG]: 'smirk' }, text: '走って<em>逃げきった</em>。体力 -5' },
  },
];

// 最後の命令のあと。連れて帰る姿は、結末の帰り道（homeward.js）で、文で見せる
export const TAICHO_HOME_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: ALL, text: '<em>帰れる日</em>が決まった、その次の夜。' },
      { who: 'hirata', face: { hirata: 'cry' }, text: '……自分のうち、<em>犬は飼えない</em>ッス。' },
      { who: 'hero', text: '<em>名付け親</em>なのにな。' },
      { who: DOG, face: { [DOG]: 'cry' }, text: '……<em>クゥン。</em>' },
      { who: 'unique_shortstop', text: '……<em>うちに</em>、来るっすか。' },
      { who: 'hirata', face: { hirata: 'shock', [DOG]: 'base' }, text: '<em>いいんスか！？</em>' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'smirk' }, text: '庭も広いし、<em>飯</em>も、たんとあるっす。' },
      { who: 'unique_shortstop', text: '名前は、<em>そのまま</em>っすよ。いい名前っすから。' },
      { who: 'hirata', face: { hirata: 'cry' }, move: 'jump', text: '<em>堰口さーーん！</em> 毎週、会いに行くッス！' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'shock' }, text: '何言ってんすか！ <em>毎週</em>は、多いっすよ！' },
      { who: DOG, face: { [DOG]: 'smirk', hero: 'smirk' }, move: 'jump', text: '<em>ワフッ！</em>' },
    ],
    reward: { morale: 5, face: smiles, text: 'タイチョーの<em>帰る家</em>が決まった！ 士気 +5' },
  },
];
