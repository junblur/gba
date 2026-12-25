// 会話の出来事。始まりの「平田との出会い」と、決まった週に起きる「ガスパルとの初対面」・「撃墜された鷲尾を助ける」・「泉水・堰口と一服」と、
// たまに起きる「鷲尾と死兵の意地」。
// 任務や休養の結果を閉じたとき（flow.js の closeMissionResult）に、dueEvent が起きるものを選ぶ。
// 途中の出来事は state.event = { id, step, page }。起きた回数は state.eventCounts に、出来事ごとに残す。
import { ABILITY_DEFS } from './abilities.js';
import { FULL_LUCK } from './config.js';
import { createWashio } from './characters.js';

export const INTRO = 'intro'; // 平田との出会い。入隊届を出した直後に、1回だけ
const GASPAR = 'gaspar'; // ガスパルとの初対面
export const GASPAR_WEEKS = { from: 2, to: 15 }; // 最初の任務か休養のあとに、必ず起きる。途中のセーブでも、最初の試合（16週）までに起きる
const WASHIO = 'washio';
// 1〜3回目が起きる週。最初の試合（16週）に間に合い、まだ呪い島へ渡れない12週までに収める
export const WASHIO_WEEKS = [4, 8, 12];
const GAP_WEEKS = 4; // 途中のセーブで週を過ぎていても、続けては起こさない
const MAX_FOOD = 100;
const MAX_MORALE = 100;
const SMOKE = 'smoke'; // 泉水・堰口と一服
export const SMOKE_WEEKS = { from: 6, to: 15 }; // 1回目。最初の試合（16週）までに、必ず起きる
export const SMOKE_AGAIN_CHANCE = 0.1; // 2回目。任務や休養が1回終わるごとの確率
export const SMOKE_ABILITY_CHANCE = 0.1; // 一服で、能力も覚える確率
const RESOLVE = 'resolve'; // 鷲尾と死兵の意地
export const RESOLVE_CHANCE = 0.05; // 任務や休養が1回終わるごとの確率

// 会話の場面。pages は上から順に見せ、最後に reward（もらえるもの）を見せる。
// who: 話す人（なければ地の文）／put: 立つ場所／face: 表情／move: 'jump' は大きく跳ねる
// lit: 煙草をくわえている人（変わるページにだけ、全員分を書く）
// sign: 出したままにする部隊の看板の文字／place: 戦線とは別の景色の名前（場面ごと）
// put と face は、変わる人だけを書く。場所と表情の名前は ui_event.js の SPOTS と FACES
export const WASHIO_SCENES = [
  {
    pages: [
      { put: { hero: 'stand' }, text: '煙を上げて、<em>戦闘機</em>が落ちてきた。操縦席に人がいる！' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'shock' }, move: 'jump', text: 'まだ動いてるッス！ 引っ張り出すッスよ！' },
      { who: 'washio', put: { washio: 'far', hirata: 'back' }, face: { washio: 'shock', hirata: 'base' }, text: '……生きてる？ おい、俺はまだ<em>生きてる</em>のか！？' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'smirk' }, text: '生きてるさ。立てるか？' },
      { who: 'washio', put: { washio: 'stand', hero: 'stand' }, face: { washio: 'base', hero: 'base' }, text: '海軍の<em>鷲尾</em>だ。礼に、焼け残った糧食を持っていけ。' },
    ],
    reward: { food: 15, face: { washio: 'smirk', hirata: 'smirk', hero: 'smirk' }, text: '<em>鷲尾</em>を助けた！ 食糧 +15' },
  },
  {
    pages: [
      { put: { hero: 'stand', washio: 'far' }, face: { washio: 'smirk' }, text: 'また煙だ。近づくと、見覚えのある顔が手を振っている。' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: 'あの人、<em>また落ちてる</em>ッスよ！？' },
      { who: 'washio', put: { washio: 'stand', hirata: 'back' }, face: { hirata: 'base', hero: 'base' }, text: 'よう、また会ったな。上は『機体を失くすな』とさ。俺の<em>命</em>の話は、出なかったよ。' },
      { who: 'hero', put: { hero: 'near' }, text: 'ひどい話だ。……よく生きてたな。' },
      { who: 'washio', put: { washio: 'near', hero: 'stand' }, face: { washio: 'base' }, text: '二度落ちて、二度助かった。この<em>運</em>、少し分けてやる。' },
    ],
    reward: { luck: 1, put: { washio: 'stand' }, face: { washio: 'smirk', hirata: 'smirk', hero: 'smirk' }, text: '<em>鷲尾</em>を助けた！ ツキ +1' },
  },
  {
    pages: [
      { put: { hero: 'stand' }, text: '三度目の<em>墜落</em>。煙の上がる方へ、急いで駆けつけた。' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'shock' }, move: 'jump', text: 'あの飛行機、<em>鷲尾</em>さんッスよ！ また落ちたッス！' },
      { who: 'washio', put: { washio: 'far', hirata: 'back' }, face: { washio: 'cry', hero: 'shock', hirata: 'base' }, text: '……隊の連中は、誰も帰ってこなかった。書類じゃ、俺ももう<em>戦死</em>だとよ。' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'smirk' }, text: '行く当てがないなら、<em>うちの隊</em>に来い。' },
      { who: 'washio', put: { washio: 'stand', hero: 'stand' }, face: { washio: 'smirk' }, text: '死人に帰る隊はない、か。三度も拾ってくれた所で生きるのも、悪くないな。' },
      { who: 'hirata', put: { hirata: 'near' }, face: { hirata: 'smirk', hero: 'base' }, text: '人手が増えるのは大歓迎でありますよ！' },
      { who: 'washio', put: { washio: 'near', hirata: 'back', hero: 'back' }, face: { washio: 'kiai', hirata: 'shock', hero: 'shock' }, move: 'jump', text: '<em>海軍航空兵、鷲尾</em>！ 今日から世話になる！' },
    ],
    reward: { joins: true, put: { washio: 'stand', hero: 'stand' }, face: { washio: 'smirk', hirata: 'smirk', hero: 'smirk' }, text: '<em>鷲尾</em>（外野手）が部隊に加わった！' },
  },
];

// 鷲尾が部隊に入ったあとの話。主人公が「死兵の意地」を覚える
export const RESOLVE_SCENES = [
  {
    pages: [
      { put: { hero: 'stand', washio: 'far' }, text: '任務の帰り道。<em>鷲尾</em>が立ち止まって、空を見上げている。' },
      { who: 'hero', put: { hero: 'near' }, text: 'どうした。空が恋しいか。' },
      { who: 'washio', put: { washio: 'stand' }, text: 'いや。三度落ちて、なぜ<em>俺だけ</em>生きてるのか、考えてた。' },
      { who: 'hero', text: '……答えは出たか？' },
      { who: 'washio', face: { washio: 'smirk' }, text: 'さあな。ただ、落ちるたびに『<em>まだだ</em>』と思った。それだけだ。' },
      { who: 'washio', put: { washio: 'near', hero: 'stand' }, face: { washio: 'kiai', hero: 'shock' }, move: 'jump', text: '野球も同じだろ。<em>もう動けない</em>と思ってからの、一球だ！' },
      { who: 'hero', put: { hero: 'near', washio: 'stand' }, face: { hero: 'kiai', washio: 'smirk' }, text: '……ああ。まだ、<em>降りる</em>わけにはいかないな。' },
    ],
    reward: { ability: 'shihei', put: { hero: 'stand' }, face: { hero: 'smirk' }, text: '「<em>死兵の意地</em>」を覚えた！ 力尽きる爆撃を、1度だけ耐える' },
  },
];

const SMOKE_REWARD = { morale: 5, luck: 1, text: '三人で<em>一服</em>した。 士気 +5／ツキ +1' };
const SMOKE_BONUS = { ability: 'shien', text: '煙の向こうで、呼吸が整った。「<em>紫煙の間合い</em>」を覚えた！' };

// 泉水・堰口と一服する。1回目は2人の愚痴に居合わせ、2回目は向こうから誘われる。
// bonus は、能力も覚えたときだけ、reward のあとに見せる
export const SMOKE_SCENES = [
  {
    pages: [
      { put: { hero: 'back', unique_pitcher: 'stand', unique_shortstop: 'stand' }, face: { unique_pitcher: 'smirk' }, lit: ['unique_pitcher', 'unique_shortstop'], text: '物陰から、煙と話し声が流れてくる。<em>泉水</em>と<em>堰口</em>だ。' },
      { who: 'unique_shortstop', text: '『戦争は<em>もうすぐ終わる</em>』って、ここへ来る前から聞いてるんすけど。' },
      { who: 'unique_pitcher', text: 'ええ。その『もうすぐ』が、ずいぶん<em>長い</em>んですよ。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'smirk' }, text: '弾も米も足りないのに、<em>書類</em>だけは山ほど来るんすよ。' },
      { who: 'unique_pitcher', text: '紙で腹がふくれるなら、うちの隊は<em>満腹</em>ですよ。' },
      { who: 'hero', put: { hero: 'stand' }, face: { hero: 'smirk' }, text: '……<em>面白い話</em>をしてるな。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'shock' }, move: 'jump', text: '何言ってんすか！ 今のは<em>天気</em>の話っすよ！' },
      { who: 'unique_pitcher', text: '<em>汗</em>、すごいですよ。……聞いたからには仲間です。一本どうぞ。' },
      { who: 'hero', put: { hero: 'near' }, face: { unique_shortstop: 'base' }, lit: ['hero', 'unique_pitcher', 'unique_shortstop'], text: 'もらおう。<em>天気</em>の話なら、俺にも山ほどある。' },
    ],
    reward: SMOKE_REWARD,
    bonus: SMOKE_BONUS,
  },
  {
    pages: [
      { put: { hero: 'stand', unique_pitcher: 'stand', unique_shortstop: 'stand' }, face: { unique_pitcher: 'smirk' }, lit: ['unique_pitcher'], text: '任務のあと。物陰で、<em>泉水</em>と<em>堰口</em>がひと休みしている。' },
      { who: 'unique_pitcher', text: 'あ、いいところに。<em>一本</em>、どうです？ 軍曹には内緒ですよ。' },
      { who: 'unique_shortstop', face: { unique_shortstop: 'shock' }, move: 'jump', text: '内緒って、声でかいっすよ！ ……ほら、<em>遠慮なく</em>どうぞ。' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'smirk', unique_shortstop: 'base' }, lit: ['hero', 'unique_pitcher', 'unique_shortstop'], text: '悪いな。<em>火</em>、借りるぞ。' },
      { who: 'unique_shortstop', put: { hero: 'stand' }, face: { unique_shortstop: 'smirk' }, text: 'はぁ……。やっと<em>冷や汗</em>が引いたっす。' },
      { who: 'unique_pitcher', text: '明日のことは、明日考えましょう。……<em>朝</em>は、苦手ですけど。' },
      { who: 'hero', text: '試合が終わったら、また<em>三人</em>で吸おう。' },
    ],
    reward: SMOKE_REWARD,
    bonus: SMOKE_BONUS,
  },
];

// ゲームの始まり。平田と出会い、部隊の名前を知って、最初の任務へ向かう
export const INTRO_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: { hero: 'back', hirata: 'away' }, text: '一枚の<em>召集令状</em>を手に、たどり着いたのは、前線近くの補給基地。' },
      { who: 'hero', put: { hero: 'stand' }, text: '……ここで合ってるのか？ 誰も出てこないぞ。' },
      { who: 'hirata', put: { hirata: 'meet' }, face: { hirata: 'shock', hero: 'shock' }, move: 'jump', text: 'あーっ！ <em>新入りさん</em>ッスね！？ 待ってたッスよ！' },
      { who: 'hirata', face: { hirata: 'smirk', hero: 'base' }, text: '自分は二等兵の<em>平田</em>であります！ 下っ端どうし、仲良くするッス！' },
      { who: 'hero', put: { hero: 'near' }, text: 'ああ、よろしく。……で、ここは<em>何の部隊</em>なんだ？' },
      { who: 'hirata', put: { hero: 'stand' }, face: { hirata: 'kiai' }, move: 'jump', text: 'よくぞ聞いてくれたッス！ <em>うちの部隊にようこそッス！</em>' },
      { who: 'hirata', face: { hero: 'shock' }, sign: '第一補給隊', text: 'その名も、<em>第一補給隊</em>ッス！' },
      { who: 'hero', face: { hero: 'base', hirata: 'smirk' }, text: '補給隊……。鉄砲より<em>米俵</em>をかつぐ隊か。' },
      { who: 'hirata', text: '米も弾も運ぶッス。それと、うちは<em>野球</em>もやるッスよ！' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '……<em>野球</em>？' },
      { who: 'hirata', text: '司令官の前で戦う<em>御前試合</em>ッス。最初の試合は、第16週でありますよ！' },
      { who: 'hirata', put: { hirata: 'close' }, face: { hirata: 'shock', hero: 'base' }, text: 'おっと、<em>黒田軍曹</em>が呼んでるッス。さっそく任務ッスよ！' },
      { who: 'hero', put: { hero: 'near' }, face: { hero: 'kiai', hirata: 'smirk' }, text: '着いたその日にか。……よし、<em>行こう</em>！' },
    ],
    reward: { luck: 1, face: { hero: 'smirk' }, text: '相棒の<em>平田</em>と出会った！ ツキ +1' },
  },
];

// 部隊にいるガスパルを、平田が主人公に引き合わせる。平田は慣れていて、動揺するのは主人公だけ。
// ガスパルのせりふは、カタカナの短い言葉にする
export const GASPAR_SCENES = [
  {
    place: 'depot',
    pages: [
      { put: { hero: 'back', hirata: 'back', gaspar: 'far' }, face: { gaspar: 'smirk' }, text: '基地へ戻ると、見慣れない<em>大きな帽子</em>の男が、米俵を運んでいた。' },
      { who: 'hirata', put: { hero: 'stand', hirata: 'near' }, face: { hirata: 'smirk' }, text: 'あ、紹介がまだだったッスね。うちの<em>ガスパル</em>ッス！' },
      { who: 'gaspar', put: { gaspar: 'stand' }, face: { gaspar: 'base' }, text: 'ハジメマシテ！ ワタシ、<em>ガスパル</em>。ニモツ ハコブ、トクイ デス！' },
      { who: 'hero', face: { hero: 'shock' }, move: 'jump', text: '……か、<em>カタコト</em>！？' },
      { who: 'hirata', face: { hirata: 'base' }, text: 'どうかしたッスか？ いつも<em>こんな感じ</em>ッスよ。' },
      { who: 'hero', text: 'いや、どこから来たんだ。その帽子、うちの<em>支給品</em>じゃないだろ。' },
      { who: 'gaspar', face: { gaspar: 'smirk' }, text: 'ボウシ、<em>オキニイリ</em>。アメモ ヒザシモ、ヘッチャラ デス。' },
      { who: 'hero', face: { hero: 'base' }, text: '……<em>答え</em>になってないぞ。平田、お前は気にならないのか？' },
      { who: 'hirata', face: { hirata: 'smirk' }, text: '気になるのは、最初の三日だけッス。米俵を<em>三つ</em>かつぐ、頼れる人ッスよ！' },
      { who: 'gaspar', put: { gaspar: 'near', hirata: 'back' }, face: { gaspar: 'kiai', hirata: 'smirk', hero: 'shock' }, move: 'jump', text: '<em>ヤキュウ</em>モ スキ！ タマ、トオクヘ トバシマス！' },
      { who: 'hero', face: { hero: 'base' }, text: '……もしかして、気にしてる<em>俺のほう</em>がおかしいのか？' },
      { who: 'gaspar', put: { gaspar: 'stand' }, face: { gaspar: 'smirk' }, text: 'シンパイ ナイ。ワタシタチ、モウ <em>ナカマ</em> デス。' },
      { who: 'hero', put: { hero: 'near', hirata: 'near' }, face: { hero: 'smirk' }, text: '……まあ、いいか。<em>二人とも</em>、よろしく頼む。' },
      { who: 'hirata', put: { hero: 'stand' }, face: { hirata: 'shock' }, move: 'jump', text: 'ヨロシク デスッス！ ……あれ、<em>うつった</em>ッス！？' },
    ],
    reward: { luck: 1, face: { hirata: 'smirk' }, text: '<em>ガスパル</em>と打ち解けた！ ツキ +1' },
  },
];

const SCENES = { [INTRO]: INTRO_SCENES, [GASPAR]: GASPAR_SCENES, [SMOKE]: SMOKE_SCENES, [WASHIO]: WASHIO_SCENES, [RESOLVE]: RESOLVE_SCENES };
const sceneOf = ({ id, step }) => (SCENES[id] ?? WASHIO_SCENES)[step];

// 墜落した飛行機と煙が見えるのは、鷲尾を助ける出来事だけ
export const hasWreck = ({ event }) => (event?.id ?? WASHIO) === WASHIO;

// 戦線とは別の景色で話すときの、その名前
export const placeOf = ({ event }) => sceneOf(event).place;

// 出来事に出てくる人
export const castOf = ({ event }) => [...new Set(sceneOf(event).pages.flatMap(({ put = {} }) => Object.keys(put)))];

const countOf = ({ eventCounts }, id) => eventCounts?.[id] ?? 0;
const metCount = (state) => countOf(state, WASHIO);

export function isEventDue(state) {
  const { week, front, team = [], eventFlags } = state;
  const met = metCount(state);
  return front !== 'curse' // 呪い島には飛行機が来ない
    && met < WASHIO_SCENES.length
    && week >= Math.max(WASHIO_WEEKS[met], eventFlags?.washioNextWeek ?? 0)
    && !team.some(({ id }) => id === WASHIO);
}

function isGasparDue({ week, team = [], eventCounts }) {
  return !eventCounts?.[GASPAR] && week >= GASPAR_WEEKS.from && week <= GASPAR_WEEKS.to && team.some(({ id }) => id === GASPAR);
}

// 主人公の守備位置に関係なく起きる。鷲尾が入ってすぐには起きない
function canLearnResolve({ week, team = [], eventCounts, eventFlags }) {
  return !eventCounts?.[RESOLVE]
    && team.some(({ id }) => id === WASHIO)
    && week >= (eventFlags?.washioNextWeek ?? 0);
}

// 1回目は決まった週に必ず、2回目は1回目から4週以上あけて、たまに起きる
function isSmokeDue({ week, team = [], eventCounts, eventFlags }, rng) {
  const met = eventCounts?.[SMOKE] ?? 0;
  const isTime = met === 0
    ? week >= SMOKE_WEEKS.from && week <= SMOKE_WEEKS.to
    : met < SMOKE_SCENES.length && week >= (eventFlags?.smokeNextWeek ?? 0) && rng() < SMOKE_AGAIN_CHANCE;
  return isTime && ['unique_pitcher', 'unique_shortstop'].every((id) => team.some((member) => member.id === id));
}

// いま起きる出来事の名前。なければ null
export function dueEvent(state, rng = Math.random) {
  if (isEventDue(state)) return WASHIO;
  if (state.eventFlags?.lastEventWeek === state.week) return null; // 同じ週に、続けては起こさない
  if (isGasparDue(state)) return GASPAR;
  if (isSmokeDue(state, rng)) return SMOKE;
  return canLearnResolve(state) && rng() < RESOLVE_CHANCE ? RESOLVE : null;
}

// 能力も覚えるかは始めに決めて残し、途中で読み込み直しても変わらないようにする
export function openEvent(state, id = WASHIO, rng = Math.random) {
  const step = Math.min(countOf(state, id), SCENES[id].length - 1);
  const isLearnt = state.team?.some(({ abilities }) => abilities?.some((ability) => ability.id === SMOKE_BONUS.ability));
  const isBonus = id === SMOKE && !isLearnt && rng() < SMOKE_ABILITY_CHANCE;
  state.event = { id, step, page: 0, ...(isBonus && { isBonus }) };
  state.screen = 'event';
  return state;
}

const rewardsOf = (event) => {
  const { reward, bonus } = sceneOf(event);
  return event.isBonus ? [reward, bonus] : [reward];
};

// いま見せるページ。put と face は、そのページまでに決まった全員分。最後のページは、もらえるもの
export function eventPage({ event }) {
  const all = [...sceneOf(event).pages, ...rewardsOf(event)];
  const shown = all.slice(0, event.page + 1);
  const { who = null, move = 'hop', text } = shown[shown.length - 1];
  const gather = (key) => Object.assign({}, ...shown.map((page) => page[key]));
  const lit = shown.filter((page) => page.lit).pop()?.lit ?? [];
  const sign = shown.find((page) => page.sign)?.sign ?? null;
  return { who, move, text, lit, sign, put: gather('put'), face: gather('face'), isLast: event.page >= all.length - 1 };
}

// 同じ能力は、二重に覚えない
const learn = (member, ability) => {
  const abilities = member.abilities ?? [];
  return abilities.some(({ id }) => id === ability) ? member : { ...member, abilities: [...abilities, ABILITY_DEFS[ability]] };
};

function giveReward(state, { food = 0, luck = 0, morale = 0, joins = false, ability = null }) {
  state.food = Math.min(MAX_FOOD, (state.food ?? 0) + food);
  if (luck) state.luck = Math.max(state.luck ?? 0, Math.min(FULL_LUCK, (state.luck ?? 0) + luck));
  if (morale) state.morale = Math.min(MAX_MORALE, (state.morale ?? 0) + morale);
  if (joins) state.team = [...state.team, createWashio(state.team[0]?.name)];
  if (ability) state.team = state.team.map((member) => (member.id === 'hero' ? learn(member, ability) : member));
}

// もらえるもののページに着いたら、もう飛ばすものがない
export const canSkipEvent = ({ event }) => Boolean(event) && event.page < sceneOf(event).pages.length;

// 残りの会話を飛ばして、もらえるもののページへ進む
export function skipToReward(state) {
  if (canSkipEvent(state)) state.event = { ...state.event, page: sceneOf(state.event).pages.length };
  return state;
}

// 次のページへ進む。最後まで見たら、もらえるものを渡して true を返す
export function advanceEvent(state) {
  const { event } = state;
  if (!eventPage(state).isLast) {
    state.event = { ...event, page: event.page + 1 };
    return false;
  }
  const id = event.id ?? WASHIO;
  rewardsOf(event).forEach((reward) => giveReward(state, reward));
  state.eventCounts = { ...state.eventCounts, [id]: event.step + 1 };
  state.eventFlags = {
    ...state.eventFlags,
    lastEventWeek: state.week,
    ...(![INTRO, GASPAR, RESOLVE].includes(id) && { [`${id}NextWeek`]: state.week + GAP_WEEKS }),
  };
  state.event = null;
  return true;
}
