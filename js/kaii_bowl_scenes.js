// 怪異ルートの会話（5段目「赤井男が座らされる・みんなが来る・分離」）。四人の丼勝負の前と、一面と二面のあいだ。進む順は kaii_end.js
import { GATHER, SEATED, SPLIT } from './kaii.js';

const HIRATA = 'hirata';
const KURODA = 'kuroda';
const ELDEST = 'akai_1'; // 赤井男
const UMPIRE = 'umpire';
const FOX = 'fox';
const JUNGLE = 'south';
const NIGHT = { night: true, hush: true };
const LINE = { hero: 'line', hirata: 'line', kuroda: 'line', akai_1: 'line' };
const THREE = { hero: 'line', hirata: 'line', kuroda: 'line' }; // 赤井男が、取り込まれているとき
const TAKEN = { umpire: 'seated' };

const crimson = (word) => ({ who: UMPIRE, named: '審判擬キ', text: `『<span class="k-crimson">${word}</span>』` });

const voice = (word) => ({ who: UMPIRE, named: '赤井男の声', text: word }); // 一面のあいだ、審判擬キの中から聞こえる

// ===== 赤井男が、審判擬キに取り込まれる。幕の向こうの、すぐあと =====
const SEATED_PAGES = [
  { ...NIGHT, put: { ...LINE, akai_1: 'turned', umpire: 'right' }, face: { umpire: 'out' }, text: '審判擬キが、赤井男へ<em>手を上げた</em>。' },
  { marks: { akai_1: 'swallowed' }, face: { hirata: 'shock', kuroda: 'shock' }, text: '赤井男が、<em>赤い影</em>になって、ほどけていく。' },
  { marks: { akai_1: 'lost', umpire: 'seated' }, face: { umpire: 'base' }, text: '赤い影は、審判擬キに<em>吸い込まれた</em>。' },
  { ...crimson('タッロソ'), face: { hero: 'shock' } },
  { who: 'hero', text: '『<em>ソロッタ</em>』……。席が、<em>二つとも埋まった</em>！' },
  { ...voice('……<em>俺の、席だ</em>。'), move: 'still' },
  { who: HIRATA, face: { hirata: 'cry' }, text: '赤井さんの声ッス……。<em>あの中</em>に、いるッスか……？' },
  { who: KURODA, face: { kuroda: 'kiai' }, text: 'ああ。……<em>取り返すんだ</em>。' },
];

// ===== みんなが来る。このあと、仲間を選んで一面へ。うしろに並ぶのは、隊にいる人だけ。だれもいなければ、狐の言葉から =====
const COMERS = ['gaspar', 'unique_shortstop', 'unique_pitcher'];
const placeAt = (ids, spot) => Object.fromEntries(ids.map((id) => [id, spot]));
const comerPages = (ids) => [
  { ...NIGHT, put: { ...THREE, umpire: 'right', ...placeAt(ids, 'behind_off'), fox: 'air_off', bowl: 'off' }, marks: TAKEN, text: `幕のほうから、<em>足音</em>がした。${ids.length > 1 ? '……<em>たくさんの</em>。' : ''}` },
  { who: HIRATA, put: placeAt(ids, 'behind'), face: { hirata: 'shock', ...placeAt(ids, 'smirk') }, move: 'jump', text: ids.length > 1 ? '<em>みんな！？</em> ついて来たッスか！？' : '<em>えっ！？</em> ついて来たッスか！？' },
  { who: KURODA, text: `……寝ていろと、言ったはずだ。<em>${ids.length > 1 ? '全員、' : ''}命令違反</em>だな。` },
  { who: KURODA, face: { kuroda: 'smirk', hirata: 'smirk' }, text: '<em>帰ったら、叱る</em>。……赤井男もだ。<em>全員、帰るぞ</em>。' },
];
const bowlPages = (isAlone) => [
  { who: FOX, ...(isAlone && { ...NIGHT, marks: TAKEN }), put: { ...(isAlone && { ...THREE, umpire: 'right' }), fox: 'air', bowl: isAlone ? 'off' : 'front' }, face: { fox: 'smirk' }, text: isAlone ? 'では、<em>丼</em>を貸してやろう。' : 'ほう、<em>客が増えた</em>。……なら、<em>丼</em>を貸してやろう。' },
  { who: FOX, put: { bowl: 'front' }, face: { fox: 'base' }, text: '目の大きさで、斬り合え。<em>七は、胴元の総取り</em>だ。' },
  { who: FOX, face: { fox: 'shock' }, text: '今夜の七は、<em>客人に回してやる</em>。' },
  { who: KURODA, face: { kuroda: 'kiai', hero: 'kiai', hirata: 'kiai' }, move: 'jump', text: '飯の匂いのするほうへ、<em>目を覚まさせろ！</em>' },
  { who: 'hero', text: '<em>四人で、いく</em>。……前に出るのは。' },
];
const ALONE = 'alone';
// 来た人の id を「+」でつないで、結果の名前にする
const comersOf = ({ team = [] }) => COMERS.filter((id) => team.some((member) => member.id === id)).join('+') || ALONE;
const buildGather = ({ outcome }) => ({ pages: outcome === ALONE ? bowlPages(true) : [...comerPages(outcome.split('+')), ...bowlPages(false)], reward: [] });

// ===== 分離。赤井男が戻る。このあと、二面へ。真の姿は、勝負の画面でだけ見せる =====
const SPLIT_PAGES = [
  { ...NIGHT, put: { ...LINE, umpire: 'right' }, marks: { akai_1: 'lost', umpire: 'seated' }, text: '審判擬キの手が、<em>止まった</em>。' },
  { ...voice('……<em>オレが帰るのは、どっちだ</em>。'), move: 'still' },
  { who: HIRATA, face: { hirata: 'cry' }, move: 'jump', text: 'いまの……！ <em>いつもの赤井さん</em>ッス！！' },
  { who: 'hero', face: { hero: 'kiai' }, move: 'jump', text: '<em>赤井男！！</em> 帰るぞ！！' },
  { text: '闇の中で、<em>飯盒のふた</em>が開いた。……炊きたての、<em>飯の匂い</em>がした。' },
  { text: '飯盒の男の声『<em>こっちじゃ！！</em> 匂いのするほうへ、歩け！』' },
  voice('……うるさいな。<em>いま、帰る</em>。'),
  { dark: true, put: { akai_1: 'down' }, face: { akai_1: 'base' }, marks: { akai_1: null, umpire: null }, text: '審判擬キから、赤い影が<em>はがれた</em>。……影は、<em>赤井男</em>に戻った。' },
  { who: KURODA, face: { kuroda: 'base', hero: 'base' }, text: '……<em>寝ている</em>だけだ。いびきを、かいている。' },
  { who: HIRATA, text: 'こんな時に、<em>寝られるッスか</em>……。' },
  { who: 'hero', text: '赤井男の席が、<em>空いた</em>。……あとは、<em>炊飯係</em>だ。' },
  { face: { hero: 'shock', hirata: 'shock', kuroda: 'shock' }, text: '審判擬キは、<em>まだ立っていた</em>。……足元の影だけが、<em>ゆれている</em>。' },
  { text: '飯盒の男の声『<em>二の目</em>に、気をつけよ！ ここからは、<em>あれの目</em>じゃ！』' },
  { text: '飯盒の男の声『一口、<em>食うていけ</em>。……と、飯盒が言うておる。』' },
  crimson('セコヨ、メリタフ'),
  { who: 'hero', text: '『<em>フタリメ、ヨコセ</em>』……。' },
  { text: '審判擬キの顔が、ゆっくり、<em>平田のほう</em>を向いた。' },
  { who: 'hero', face: { hero: 'kiai' }, move: 'jump', text: '<em>渡して、たまるか！！</em>' },
  { who: KURODA, face: { kuroda: 'kiai', hirata: 'kiai' }, text: 'まだ、<em>九回の裏</em>だ。……全員、<em>前へ！</em>' },
];

export const BOWL_SCENES = {
  [GATHER]: [{ place: JUNGLE, outcomeOf: comersOf, build: buildGather }],
  [SEATED]: [{ place: JUNGLE, pages: SEATED_PAGES, reward: [] }],
  [SPLIT]: [{ place: JUNGLE, pages: SPLIT_PAGES, reward: [] }],
};
