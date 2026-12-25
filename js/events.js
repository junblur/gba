// 会話の出来事。決まった週に起きる「撃墜された鷲尾を助ける」と、たまに起きる「鷲尾と死兵の意地」。
// 任務や休養の結果を閉じたとき（flow.js の closeMissionResult）に、dueEvent が起きるものを選ぶ。
// 途中の出来事は state.event = { id, step, page }。起きた回数は state.eventCounts に、出来事ごとに残す。
import { ABILITY_DEFS } from './abilities.js';
import { FULL_LUCK } from './config.js';
import { createWashio } from './characters.js';

const WASHIO = 'washio';
// 1〜3回目が起きる週。最初の試合（16週）に間に合い、まだ呪い島へ渡れない12週までに収める
export const WASHIO_WEEKS = [4, 8, 12];
const GAP_WEEKS = 4; // 途中のセーブで週を過ぎていても、続けては起こさない
const MAX_FOOD = 100;
const RESOLVE = 'resolve'; // 鷲尾と死兵の意地
export const RESOLVE_CHANCE = 0.05; // 任務や休養が1回終わるごとの確率

// 会話の場面。pages は上から順に見せ、最後に reward（もらえるもの）を見せる。
// who: 話す人（なければ地の文）／put: 立つ場所／face: 表情／move: 'jump' は大きく跳ねる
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

const SCENES = { [WASHIO]: WASHIO_SCENES, [RESOLVE]: RESOLVE_SCENES };
const sceneOf = ({ id, step }) => (SCENES[id] ?? WASHIO_SCENES)[step];

// 墜落した飛行機と煙が見えるのは、鷲尾を助ける出来事だけ
export const hasWreck = ({ event }) => event?.id !== RESOLVE;

const metCount = ({ eventCounts }) => eventCounts?.[WASHIO] ?? 0;

export function isEventDue(state) {
  const { week, front, team = [], eventFlags } = state;
  const met = metCount(state);
  return front !== 'curse' // 呪い島には飛行機が来ない
    && met < WASHIO_SCENES.length
    && week >= Math.max(WASHIO_WEEKS[met], eventFlags?.washioNextWeek ?? 0)
    && !team.some(({ id }) => id === WASHIO);
}

// 主人公の守備位置に関係なく起きる。鷲尾が入ってすぐには起きない
function canLearnResolve({ week, team = [], eventCounts, eventFlags }) {
  return !eventCounts?.[RESOLVE]
    && team.some(({ id }) => id === WASHIO)
    && week >= (eventFlags?.washioNextWeek ?? 0);
}

// いま起きる出来事の名前。なければ null
export function dueEvent(state, rng = Math.random) {
  if (isEventDue(state)) return WASHIO;
  return canLearnResolve(state) && rng() < RESOLVE_CHANCE ? RESOLVE : null;
}

export function openEvent(state, id = WASHIO) {
  const step = id === WASHIO ? Math.min(metCount(state), WASHIO_SCENES.length - 1) : 0;
  state.event = { id, step, page: 0 };
  state.screen = 'event';
  return state;
}

// いま見せるページ。put と face は、そのページまでに決まった全員分。最後のページは、もらえるもの
export function eventPage({ event }) {
  const { pages, reward } = sceneOf(event);
  const shown = [...pages, reward].slice(0, event.page + 1);
  const { who = null, move = 'hop', text } = shown[shown.length - 1];
  const gather = (key) => Object.assign({}, ...shown.map((page) => page[key]));
  return { who, move, text, put: gather('put'), face: gather('face'), isLast: event.page >= pages.length };
}

// 同じ能力は、二重に覚えない
const learn = (member, ability) => {
  const abilities = member.abilities ?? [];
  return abilities.some(({ id }) => id === ability) ? member : { ...member, abilities: [...abilities, ABILITY_DEFS[ability]] };
};

function giveReward(state, { food = 0, luck = 0, joins = false, ability = null }) {
  state.food = Math.min(MAX_FOOD, (state.food ?? 0) + food);
  if (luck) state.luck = Math.max(state.luck ?? 0, Math.min(FULL_LUCK, (state.luck ?? 0) + luck));
  if (joins) state.team = [...state.team, createWashio(state.team[0]?.name)];
  if (ability) state.team = state.team.map((member) => (member.id === 'hero' ? learn(member, ability) : member));
}

// 次のページへ進む。最後まで見たら、もらえるものを渡して true を返す
export function advanceEvent(state) {
  const { event } = state;
  if (!eventPage(state).isLast) {
    state.event = { ...event, page: event.page + 1 };
    return false;
  }
  const id = event.id ?? WASHIO;
  giveReward(state, sceneOf(event).reward);
  state.eventCounts = { ...state.eventCounts, [id]: event.step + 1 };
  if (id === WASHIO) state.eventFlags = { ...state.eventFlags, washioNextWeek: state.week + GAP_WEEKS };
  state.event = null;
  return true;
}
