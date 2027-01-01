// 怪異ルートの会話（3段目「紅い幕の夢・密林の2つの顔」）。起きる条件は kaii.js。書き方は events.js の説明と同じ
// 審判は、「ヨシ」「ダメ」を告げる境界の役。言葉は、真紅の文字（k-crimson）の逆さ言葉。飯盒の男とは敵どうし
import { DEEP_CALL, DEEP_DREAM, DEEP_GUEST, DEEP_WALK, OMEN_TIN, TEA_LEAF } from './kaii.js';

const HIRATA = 'hirata';
const KURODA = 'kuroda';
const ELDEST = 'akai_1'; // 赤井男
const TIN_MAN = 'tin_man';
const TIN_VOICE = 'tin_voice';
const UMPIRE = 'umpire';
const DEN = 'den';
export const SPOKEN = 'spoken'; // 名前を言う
export const SILENT = 'silent'; // だまっている（飯盒の男の助言「赤い声に、返事をするな」のとおり）

const crimson = (word) => `『<span class="k-crimson">${word}</span>』`;

// 密林の静かな顔。時間が止まっている
const WALK_SCENES = [
  {
    pages: [
      { put: { hero: 'back', hirata: 'side', kuroda: 'stand' }, text: '命令書が届いた。『<em>密林ヲ、散歩セヨ</em>』。九条司の判がある。' },
      { who: HIRATA, face: { hirata: 'smirk' }, move: 'jump', text: '散歩が、<em>任務</em>ッスか！ 楽勝ッス！' },
      { hush: true, face: { hirata: 'base' }, text: '密林は、<em>しんと</em>していた。' },
      { who: HIRATA, text: '鳥も、虫も、<em>鳴いてない</em>ッス。' },
      { who: 'hero', text: '風もない。葉が、<em>一枚も</em>動いていない。' },
      { who: KURODA, text: '時計は、<em>三時</em>だ。……行くぞ。' },
      { text: '三人は、<em>一時間</em>歩いた。' },
      { who: KURODA, text: '……<em>三時</em>だ。' },
      { who: HIRATA, face: { hirata: 'shock' }, move: 'jump', text: '腹も、減ってないッス。<br>……<em>自分が</em>、ッスよ！？' },
      { who: 'hero', face: { hero: 'shock' }, text: '前に、足跡がある。三人分……。<em>俺たちの</em>だ。' },
      { who: KURODA, text: '踏むな。……<em>横を歩け</em>。' },
    ],
    reward: [
      { hush: false, item: { id: TEA_LEAF, count: 1 }, face: { hero: 'base', hirata: 'base' }, text: '命令書の封筒に、「<em>九条の茶葉</em>」が一包み、入っていた。' },
      { gift: null, sense: 5, stamina: 10, text: '陣地の飯は、<em>まだ温かかった</em>。出たときのままだ。<br>体力 +10' },
    ],
  },
];

// ===== 紅い幕の夢 =====
const DREAM_START = [
  { place: DEN, hush: true, curtain: 'closed', put: { hero: 'back', hirata: 'off', umpire: 'off' }, text: '休養の夜。眠りについたあと、気がつくと、賭場の<em>紅い幕の前</em>に立っていた。' },
  { curtain: 'opening', text: '<em>紅い幕</em>が、ひとりでに開いた。' },
  { text: 'いつもの賭場だ。<em>狐の声</em>だけが、しない。' },
  { put: { umpire: 'stand' }, text: '部屋の奥に、<em>審判</em>が立っていた。' },
  { who: 'hero', face: { hero: 'shock' }, text: '……審判？ なんで、<em>賭場に</em>。' },
  { who: UMPIRE, text: crimson('タキクヨ') },
  { who: 'hero', text: '後ろから読むと……<br>『<em>ヨクキタ</em>』。' },
  { who: UMPIRE, face: { hero: 'base' }, text: crimson('エイヲ、エマナ') },
  { who: 'hero', text: '『<em>ナマエヲ、イエ</em>』……。' },
  { face: { hero: 'shock' }, text: 'どこかで、飯盒が鳴った。<br>『カタ……<em>カタカタ</em>。』' },
  { choices: ['名前を言う', 'だまっている'], text: '審判が、<em>こちら</em>を見ている。' },
];
const CURTAIN_FALL = { curtain: 'closing', put: { umpire: 'off' }, text: '紅い幕が、<em>閉じた</em>。' };
const MORNING = { place: null, hush: false, put: { hirata: 'near' } }; // 目が覚めて、いまの戦線へ戻る

const DREAM_ENDS = {
  [SILENT]: {
    pages: [
      { face: { hero: 'base' }, text: '{hero}は、<em>何も言わなかった</em>。' },
      { face: { umpire: 'safe' }, text: '審判は、ゆっくりと、<em>両手を広げた</em>。' },
      { who: UMPIRE, text: crimson('シヨ') },
      { who: 'hero', face: { hero: 'shock', umpire: 'base' }, text: '『<em>ヨシ</em>』。<br>……あの夜の声は、<em>お前か</em>。' },
      CURTAIN_FALL,
      { ...MORNING, who: HIRATA, face: { hero: 'base' }, text: '相棒、よく寝てたッス。寝言も、<em>なかった</em>ッス。' },
    ],
    reward: { morale: 5, text: '手の中に、<em>紅い糸</em>が一本、残っていた。<br>士気 +5' },
  },
  [SPOKEN]: {
    pages: [
      { who: 'hero', face: { hero: 'base' }, text: '……<em>{hero}だ</em>。' },
      { face: { umpire: 'out' }, text: '審判は、<em>片手を上げた</em>。' },
      { who: UMPIRE, text: crimson('メダ') },
      { who: 'hero', face: { hero: 'shock', umpire: 'base' }, text: '『<em>ダメ</em>』……？<br>待て。<em>何が</em>だ。' },
      { who: UMPIRE, text: crimson('ダレダ') },
      { who: 'hero', text: '後ろから読んでも……<em>同じ</em>だ。' },
      CURTAIN_FALL,
      { ...MORNING, who: HIRATA, face: { hirata: 'shock', hero: 'base' }, text: 'あれ、寝てたッスか？ さっき、<em>外で</em>話したッスよね？' },
    ],
    reward: { sense: 10, morale: -5, face: { hero: 'shock' }, text: '枕もとの軍靴が、<em>朝露でぬれていた</em>。<br>士気 -5' },
  },
};

// 選ぶまでは、続きも、もらえるものもない
function buildDream({ answer }) {
  const end = DREAM_ENDS[answer];
  return end ? { pages: [...DREAM_START, ...end.pages], reward: end.reward } : { pages: DREAM_START, reward: [] };
}

// 密林のもう一つの顔。赤井男が呼ばれ、飯盒の男が止める
const CALL_SCENES = [
  {
    pages: [
      { night: true, put: { hero: 'back', hirata: 'side', akai_1: 'side' }, text: '夜の密林。昼に歩いた道が、<em>なくなっていた</em>。' },
      { who: HIRATA, face: { hirata: 'shock' }, text: '相棒、影が変ッス。<br>……<em>一人分、多い</em>ッス。' },
      { put: { cloth_alive: 'ground', toe: 'alive' }, text: '木の下に、<em>白い落下傘</em>。……布の端から、<em>軍靴</em>が出ていた。' },
      { who: HIRATA, face: { hirata: 'cry' }, text: '埋めたッスよ……。<em>自分らで、埋めた</em>ッスよ……！' },
      { who: ELDEST, put: { akai_1: 'lured' }, text: '……<em>呼んでいる</em>。' },
      { who: 'hero', face: { hero: 'kiai' }, move: 'jump', text: '行くな、<em>赤井男</em>！' },
      { dark: true, text: 'その時、闇から、<em>声</em>がした。' },
      { who: 'voice', named: '審判', dark: true, put: { cloth_alive: 'off', toe: 'off', tin_man: 'right', akai_1: 'held' }, text: crimson('ケイテイオ、リトヒ') },
      { who: TIN_MAN, face: { tin_man: 'kiai', hero: 'shock', akai_1: 'shock' }, move: 'jump', text: '<em>返事をするな！！</em>' },
      { who: 'hero', text: 'あんた……<em>飯盒の</em>。', unmet: { id: OMEN_TIN, text: 'あんた……<em>だれだ</em>。' } },
      { who: TIN_MAN, face: { tin_man: 'base' }, text: '密林には、<em>顔が二つ</em>ある。<br>待つ顔と、<em>呼ぶ顔</em>じゃ。' },
      { who: TIN_VOICE, shivers: [TIN_MAN], text: '『カタカタ……<em>カタン</em>。』' },
      { who: TIN_MAN, face: { tin_man: 'cry' }, text: 'わしらは、<em>待つほう</em>。帰る者に、飯を炊く。……と、<em>言うておる</em>。' },
      { who: 'hero', face: { hero: 'base' }, text: 'じゃあ、<em>あの声</em>は。' },
      { who: TIN_MAN, face: { tin_man: 'shock' }, text: '帰すか、帰さぬかを、<em>決めるほう</em>じゃ。' },
      { face: { hero: 'shock' }, text: '『ヒトリ、オイテイケ』。<br>……声は、<em>そう言っていた</em>。' },
      { put: { hero: 'reach', hirata: 'behind' }, face: { hero: 'base', akai_1: 'base' }, text: '{hero}は、何も答えず、<em>赤井男の腕</em>をつかんだ。' },
      { who: TIN_MAN, face: { tin_man: 'smirk' }, text: '……<em>それでよい</em>。' },
      { who: TIN_MAN, face: { tin_man: 'base' }, text: '<em>二の目</em>に気をつけよ。ここでは、<em>あれの目</em>じゃ。……と、飯盒がな。' },
      { who: HIRATA, night: false, put: { tin_man: 'off', hero: 'back', hirata: 'side', akai_1: 'stand' }, face: { hirata: 'smirk' }, text: '影、<em>三つ</em>ッス！ 全員いるッス！' },
      { who: ELDEST, text: '腹が減った。……<em>オレが帰るのは、どっちだ</em>。' },
      { who: HIRATA, move: 'jump', text: '<em>そっちは、海</em>ッス！' },
    ],
    reward: { sense: 10, stamina: -5, face: { hirata: 'base' }, text: '赤井男の軍靴には、<em>あの丘の土</em>が付いていた。<br>体力 -5' },
  },
];

// 本物の賭場にも、1回だけ出る。審判は、主人公と狐にだけ見える
const GUEST_SCENES = [
  {
    place: DEN,
    pages: [
      { put: { hero: 'back', hirata: 'near', umpire: 'wall' }, text: 'いつもの賭場。……壁ぎわに、<em>だれか</em>立っている。' },
      { who: 'hero', face: { hero: 'shock' }, text: 'おい。……<em>あれは、だれだ</em>。' },
      { who: HIRATA, text: '壁ッスか？ 壁は、<em>前からいる</em>ッスよ。' },
      { text: '『……ほう。客人にも、<em>見えるか</em>』' },
      { who: 'hero', text: '<em>あんたが</em>、呼んだのか。' },
      { text: '『呼んでおらぬ。あれは、<em>化かせぬ</em>』' },
      { text: 'サイコロが、<em>ひとりでに</em>転がった。' },
      { text: '『一と、一。……<em>二</em>だ。だれも、<em>振っておらぬ</em>ぞ』' },
      { who: UMPIRE, text: crimson('イオオ、リトヒ') },
      { who: 'hero', text: '……『<em>ヒトリ、オオイ</em>』。' },
      { text: '『<em>帰れ</em>。ここは、狐の家だ』' },
      { put: { umpire: 'wall_off' }, text: 'まばたきをすると、壁ぎわには、<em>だれもいなかった</em>。' },
      { who: HIRATA, face: { hirata: 'cry' }, move: 'shiver', text: '相棒……。<em>さっきの壁</em>、どこ行ったッスか。' },
    ],
    reward: { luck: 1, face: { hero: 'base', hirata: 'base' }, text: '『客人。……<em>油揚げ一枚</em>、貸しだぞ』<br>ツキ +1' },
  },
];

export const DEEP_SCENES = {
  [DEEP_WALK]: WALK_SCENES, [DEEP_DREAM]: [{ answers: [SPOKEN, SILENT], build: buildDream }], [DEEP_CALL]: CALL_SCENES, [DEEP_GUEST]: GUEST_SCENES,
};
