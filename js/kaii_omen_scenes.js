// 怪異ルートの会話（2段目「兆しの話」）。起きる条件は kaii.js。書き方は events.js の説明と同じ
// 真紅の文字（k-crimson）は、審判の言葉だけに使う。2段目では、姿も名前も出さない
// 飯盒の男は、密林の善の顔。怪しい見た目だが味方で、飯盒の話を訳して助言をくれる
import { OMEN_NAME, OMEN_RADIO, OMEN_REPLY, OMEN_ROAD, OMEN_TEA, OMEN_TIN, TEA_LEAF } from './kaii.js';

const HIRATA = 'hirata';
const KURODA = 'kuroda';
const TSUKASA = 'kujo_tsukasa';
const TIN_MAN = 'tin_man';
const TIN_VOICE = 'tin_voice'; // 飯盒の声。絵は、男が抱えている飯盒
const ELDEST = 'akai_1'; // 赤井男。「名前を呼べ」の答え
export const BROTHERS = [ELDEST, 'akai_2', 'akai_3'];
const NOISE = { noise: 'static' };

const RADIO_SCENES = [
  {
    pages: [
      { ...NOISE, night: true, put: { hero: 'back', hirata: 'side', radio: 'ground', signaler: 'stand' }, shivers: ['radio'], text: '夜。切ってあるはずの<em>ラジオ</em>が、鳴りだした。' },
      { ...NOISE, who: 'radio', move: 'shiver', text: '『ザザッ……<em>ルメサガシメ</em>。<br><em>レエカクヤハ</em>。』' },
      { who: HIRATA, text: '……<em>どこの言葉</em>ッスか？' },
      { who: 'signaler', text: 'わかりません。さっきから、<em>同じ声</em>です。' },
      { put: { signaler: 'corner', saeki: 'near' }, text: '佐伯は黙って、音を<em>手帳</em>に書き取った。' },
      { who: 'saeki', text: '……<em>後ろから</em>、読んでみろ。' },
      { who: 'hero', text: 'ハヤクカエレ。<br>……<em>メシガ、サメル</em>。' },
      { who: HIRATA, face: { hirata: 'smirk' }, move: 'jump', text: 'なんだ、<em>飯</em>ッスか！ いい人ッス！' },
      { who: HIRATA, face: { hirata: 'base' }, text: '……<em>だれが</em>、炊いたッスか？' },
      { text: 'だれも、答えなかった。' },
      { who: 'signaler', put: { saeki: 'off', signaler: 'stand' }, text: '……炊事隊とは、昼に<em>無線</em>がつながりました。' },
      { who: 'signaler', text: '炊飯係が、倒れたそうです。<em>息はあるのに、目を覚まさない</em>と。' },
      { who: 'hero', face: { hero: 'shock' }, text: '……<em>いつから</em>だ。' },
      { who: 'signaler', text: 'あの電報の日です。<em>飯を炊いて、そのまま</em>。' },
      { who: HIRATA, face: { hirata: 'cry' }, text: '自分らが、炊飯係の<em>死体っぽいの</em>を、丘に埋めた日ッス……。' },
      { who: 'signaler', face: { signaler: 'shock', hirata: 'shock', hero: 'shock' }, text: 'あの……このラジオ、<em>電池が入ってません</em>。' },
    ],
    reward: { ...NOISE, sense: 10, shivers: ['radio'], text: 'ラジオは、<em>まだ鳴っていた</em>。' },
  },
];

const TIN_SCENES = [
  {
    pages: [
      { night: true, put: { hero: 'stand', hirata: 'near', tin_man: 'stand' }, text: '寝ずの番。知らない<em>老兵</em>が、飯盒を抱えて立っていた。' },
      { who: HIRATA, text: '新しい炊事の人ッスか？ ……<em>おやすみ</em>ッス。' },
      { who: TIN_VOICE, put: { hirata: 'off' }, shivers: [TIN_MAN], text: '『カタ……<em>カタカタ</em>。』' },
      { who: TIN_MAN, text: '昔々、<em>補給隊</em>が、おったそうな。……と、<em>言うておる</em>。' },
      { who: 'hero', face: { hero: 'shock' }, text: '……<em>飯盒が</em>、ですか。' },
      { who: TIN_MAN, looks: { tin_man: 'tin_man_calm' }, text: 'ほかに、<em>だれがおる</em>。' },
      { who: TIN_MAN, looks: { tin_man: 'tin_man' }, face: { hero: 'base' }, text: '長い戦いが終わって、<em>全員で帰った</em>そうな。' },
      { who: TIN_VOICE, shivers: [TIN_MAN], text: '『カタカタ……<em>カタン</em>。』' },
      { who: TIN_MAN, face: { tin_man: 'cry' }, text: '数は、合っておった。<br>……<em>顔が、一つ</em>ちがった。' },
      { who: 'hero', face: { hero: 'shock' }, text: '<em>だれの</em>顔だ。' },
      { who: TIN_MAN, face: { tin_man: 'shock' }, text: '……いかん。<em>赤い声</em>が、来る。' },
      { who: TIN_MAN, face: { tin_man: 'kiai' }, move: 'jump', text: '赤い声に、<em>返事をするな！！</em>' },
      { who: TIN_MAN, face: { tin_man: 'smirk', hero: 'base' }, text: '迷うたら、<em>頭を見よ</em>。<br>……と、飯盒が言うておる。' },
      { dark: true, put: { tin_man: 'off' }, text: '火が、<em>消えた</em>。' },
      { night: false, put: { tin_rice: 'ground' }, text: '朝。男はいない。飯盒には、<em>炊きたての飯</em>が入っていた。' },
      { who: HIRATA, put: { hirata: 'side', hero: 'back' }, face: { hirata: 'smirk' }, move: 'jump', text: '<em>ごちそう</em>ッス！ 相棒が炊いたッスか？' },
      { who: KURODA, put: { kuroda: 'edge' }, face: { hirata: 'shock' }, text: '食うな。番は、お前一人だ。<br>……<em>だれも、炊いていない</em>。' },
    ],
    reward: { stamina: 10, face: { hirata: 'base' }, text: '{hero}は、一口だけ食べた。<br>……<em>温かかった</em>。 体力 +10' },
  },
];

const TEA_SCENES = [
  {
    place: 'hq',
    pages: [
      { who: TSUKASA, put: { hero: 'back', hirata: 'side', kujo_tsukasa: 'stand' }, text: 'やあ、ご苦労さま。<em>お茶でも、一杯</em>どうです？' },
      { who: HIRATA, unmet: { id: 'tea', text: '大本営の<em>九条少佐</em>ッス。……今日は、何を持っていかれるッスか。' }, text: '出たッス……。今日は、<em>何を</em>持っていかれるッスか。' },
      { who: TSUKASA, gift: 'ledger', text: '数字の上では、君の隊は、<em>一人多い</em>。' },
      { who: 'hero', gift: null, face: { hero: 'shock' }, text: '……<em>だれが</em>、多いんですか。' },
      { who: TSUKASA, face: { kujo_tsukasa: 'smirk' }, text: 'さあ。では、<em>一人、消して</em>おきましょうか。' },
      { who: 'hero', face: { hero: 'kiai', hirata: 'shock' }, text: '<em>消さないでください</em>。' },
      { looks: { kujo_tsukasa: 'kujo_tsukasa_calm' }, face: { kujo_tsukasa: 'base' }, text: '九条司は、<em>笑うのをやめた</em>。' },
      { who: TSUKASA, face: { hero: 'base' }, text: '……よろしい。それが、<em>正しい答え</em>です。' },
      { who: TSUKASA, gift: 'ledger', text: '『三〇七』は、消しても、<em>翌朝また書いてある</em>。' },
      { who: 'hero', gift: null, text: '少佐。……<em>何を</em>、ご存じなんですか。' },
      { who: TSUKASA, text: 'お茶が<em>温かいうち</em>は、まだ、こちら側です。' },
      { who: HIRATA, face: { hirata: 'smirk' }, move: 'jump', text: 'うまいッス！ <em>熱々</em>ッス！' },
      { who: 'hero', face: { hero: 'shock' }, text: '……俺のは、<em>冷たい</em>。' },
      { who: TSUKASA, gift: TEA_LEAF, text: '……おや。<em>これを、どうぞ</em>。' },
      { who: TSUKASA, unmet: { id: OMEN_NAME, text: 'まだ、<em>飲まないように</em>。名前を呼べるように、なってからです。' }, text: '名前は、呼べたようですね。では、<em>温かいうちに</em>。' },
      { who: TSUKASA, gift: null, looks: { kujo_tsukasa: TSUKASA }, face: { hero: 'base' }, text: 'では、次は<em>密林の散歩</em>を。数字の上では、安全です。' },
    ],
    reward: { sense: 10, morale: 5, item: { id: TEA_LEAF, count: 1 }, text: '「<em>九条の茶葉</em>」をもらった。茶菓子<em>だけは</em>、甘かった。<br>士気 +5' },
  },
];

const ROAD_SCENES = [
  {
    pages: [
      { night: true, put: { hero: 'back', hirata: 'side', akai_1: 'away' }, text: '夜の帰り道。先頭は、<em>赤井男</em>だった。' },
      { who: HIRATA, face: { hirata: 'shock' }, move: 'jump', text: 'なんで、<em>この人が</em>先頭ッスか！？' },
      { who: ELDEST, put: { akai_1: 'near' }, face: { akai_1: 'smirk' }, text: '道なら、<em>任せろ</em>。' },
      { put: { akai_1: 'away' }, text: '赤井男は、<em>一度も</em>、迷わなかった。' },
      { who: HIRATA, face: { hirata: 'smirk' }, move: 'jump', text: '着いたッス！ <em>一回で</em>着いたッス！' },
      { who: 'hero', face: { hirata: 'base' }, text: '待て。……ここは、<em>陣地じゃない</em>。' },
      { face: { hirata: 'shock' }, text: '<em>炊飯係擬キ</em>を埋めた丘に、<em>そっくり</em>だった。' },
      { who: ELDEST, put: { akai_1: 'near' }, face: { akai_1: 'base' }, text: '陣地は、<em>ここ</em>だろう。' },
      { who: 'hero', face: { hero: 'shock' }, text: '……<em>だれに</em>、道を聞いた。' },
      { who: ELDEST, text: '<em>前を歩いていた男</em>だ。' },
      { text: '先頭は、<em>赤井男</em>だった。' },
    ],
    reward: { night: false, sense: 5, stamina: -5, face: { hero: 'base', hirata: 'base' }, text: '陣地に戻ると、<em>朝</em>だった。<br>体力 -5' },
  },
];

const REPLY_SCENES = [
  {
    pages: [
      { put: { hero: 'back', hirata: 'side', akai_1: 'away' }, text: '朝飯の支度。赤井男が、<em>空</em>を見ていた。' },
      { who: ELDEST, text: '<em>北だ</em>。' },
      { who: HIRATA, text: '……まだ、<em>何も聞いてない</em>ッス。' },
      { who: HIRATA, text: 'えーと、今日の風は、<em>どっち</em>からッスか？' },
      { who: ELDEST, text: '<em>一人分、多い</em>。' },
      { who: HIRATA, face: { hirata: 'shock' }, text: '飯は、これで<em>足りる</em>ッスか？ ……あれ？' },
      { who: 'hero', face: { hero: 'shock' }, text: '……返事が、<em>先に</em>来ている。' },
      { put: { akai_1: 'near' }, text: '赤井男が、ゆっくり<em>こちら</em>を見た。' },
      { who: ELDEST, text: 'それは、<em>聞くな</em>。' },
      { text: '{hero}は、まだ<em>何も言っていない</em>。' },
    ],
    reward: { sense: 5, text: '聞こうとしたのは、<em>「お前は、誰だ」</em>だった。' },
  },
];

// ===== 名前を呼べ =====
const LINE = ['trio_left', 'trio_middle', 'trio_right']; // 三兄弟が並ぶ所
const MASK = { named: '赤井' }; // だれの声か、わからないようにする

// 闇からの声。put は、暗い間に決めておく、次のページの立ち位置
const voice = (word, put = {}) => [
  { dark: true, text: 'その時、だれもいない闇から、<em>声</em>がした。' },
  { who: 'voice', dark: true, put, text: `『<span class="k-crimson">${word}</span>』` },
];

const askName = (order) => [
  { night: true, put: { hero: 'off', kuroda: 'off', hirata: 'first', ...Object.fromEntries(order.map((id, index) => [id, LINE[index]])) }, text: '真夜中。三兄弟が、<em>並んで</em>立っていた。' },
  { who: order[0], ...MASK, text: '後方の、<em>炊事隊</em>です。' },
  { who: order[1], ...MASK, text: '毎日、<em>温かい飯</em>だそうで。' },
  { who: order[2], ...MASK, text: '……<em>入れ替わり</em>、ですから。' },
  { who: HIRATA, face: { hirata: 'shock' }, text: 'それ……<em>炊飯係の</em>言葉ッス。' },
  { who: KURODA, put: { kuroda: 'beside' }, text: '長男が、<em>連れていかれる</em>。名前を呼んでやれ。' },
  { who: HIRATA, face: { hirata: 'cry' }, text: '三人とも、<em>同じ顔</em>ッスよ！？' },
  { who: KURODA, text: '隊員の頭は、毎日<em>数えている</em>。……お前も、見てきたはずだ。' },
  { choices: ['左', '真ん中', '右'], text: '赤井男は、<em>どれだ</em>。' },
];
const CALL = { who: 'hero', put: { hirata: 'off', kuroda: 'off', hero: 'stand' }, face: { hero: 'kiai' }, move: 'jump', text: '<em>赤井男！！</em>' };
const FORGOTTEN = { text: '弟たちは、<em>何も覚えていなかった</em>。' };
const ALONE = { akai_2: 'off', akai_3: 'off', akai_1: 'stand', hero: 'back' }; // 弟たちがいなくなり、赤井男だけが残る

const RIGHT_END = {
  pages: [
    CALL,
    FORGOTTEN,
    { who: ELDEST, put: ALONE, face: { akai_1: 'shock', hero: 'base' }, text: '……うるさいな。<em>飯を炊いて</em>いたのに。' },
    { who: HIRATA, put: { hirata: 'side' }, text: '戻ったッス……！ 陣地は、<em>どっち</em>ッスか！？' },
    { who: ELDEST, face: { akai_1: 'kiai' }, text: 'あっちだ。' },
    { who: HIRATA, face: { hirata: 'smirk' }, move: 'jump', text: '<em>逆</em>ッス！ 本物ッス！！' },
    ...voice('シヨ'),
  ],
  reward: { sense: -20, morale: 5, face: { akai_1: 'base', hirata: 'base' }, text: '「気配」が、遠のいた。……<em>今は</em>。<br>士気 +5' },
};

const wrongEnd = (called) => ({
  pages: [
    CALL,
    { who: called, text: called === 'akai_3' ? '……はい。<em>俺じゃ、ない</em>です。' : '……<em>俺じゃ、ない</em>。' },
    FORGOTTEN,
    { who: KURODA, put: { ...ALONE, kuroda: 'beside' }, face: { kuroda: 'kiai', hero: 'shock' }, text: 'こっちだ。……起きろ、<em>赤井男</em>。' },
    { who: ELDEST, face: { akai_1: 'shock' }, text: '……俺は、<em>誰だ</em>。' },
    { who: KURODA, face: { kuroda: 'base' }, text: '赤井男だ。……<em>忘れるな</em>。' },
    { who: HIRATA, put: { hero: 'off', hirata: 'first' }, text: '前は、<em>笑えた</em>のに……ッス。' },
    ...voice('メダ', { hirata: 'off', kuroda: 'off', hero: 'back' }),
  ],
  reward: { sense: 10, morale: -5, shivers: [ELDEST], text: '赤井男は、<em>朝まで</em>震えていた。<br>士気 -5' },
});

// 並ぶ順番（order）と、呼んだ人（answer）で、続きが決まる。選ぶまでは、続きも、もらえるものもない
function buildNameScene({ order = BROTHERS, answer }) {
  if (!answer) return { pages: askName(order), reward: [] };
  const { pages, reward } = answer === ELDEST ? RIGHT_END : wrongEnd(answer);
  return { pages: [...askName(order), ...pages], reward };
}

export const OMEN_SCENES = {
  [OMEN_RADIO]: RADIO_SCENES, [OMEN_TIN]: TIN_SCENES, [OMEN_TEA]: TEA_SCENES, [OMEN_ROAD]: ROAD_SCENES, [OMEN_REPLY]: REPLY_SCENES,
  [OMEN_NAME]: [{ lineup: BROTHERS, build: buildNameScene }],
};
