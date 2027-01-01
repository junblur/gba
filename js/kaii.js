// 怪異ルートの決まり。南方で拾う「三〇七札」を、鬼哭島の九つ目の棚に置くと、おかしなことが起き始める
// 会話は kaii_scenes.js（1段目）と kaii_omen_scenes.js（2段目「兆しの話」）と kaii_deep_scenes.js（3段目）と kaii_end_scenes.js（4段目）と kaii_bowl_scenes.js（5段目）、棚の見せ方は ui_kaii.js。4・5段目の進む順は kaii_end.js
// state.kaii は { isPlaced: 札が九つ目の棚にあるか, sense: 「気配」（0〜100。0の間は見えない）, leftWeek: 札を置いて島を出た週,
//   night: 夜の鬼哭島で見ている所（NIGHT_VIEWS。夜でなければ null）, hasWon: 最後の勝負に勝ったか, lostBy: 負けたわけ（one・two・other）, bowl: 四人の丼勝負の段と、選んだ人と道具（勝負の外では null）, ending: 結末（ENDINGS。怪異の結末でなければ null） }。前の版のセーブにはない
import { hasItem } from './items.js';
import { isAtShelf, isShelfKnown } from './island.js';

export const TAG = 'tag_307'; // 三〇七札（items.js）
export const TEA_LEAF = 'kujo_tea'; // 九条の茶葉（rations.js）。棚の「気配」を減らす。冷めないお茶と、密林の散歩でもらう
export const TAG_FIND = 'tag_find'; // 名のない札。南方で拾う
export const TAG_SEAT = 'tag_seat'; // 九つ目の棚。はじめて札を置いたとき
export const TAG_BODY = 'tag_body'; // 白い落下傘。鬼哭島の外で起きる
export const TAG_TWIN = 'tag_twin'; // 二枚目。そのあと、初めて鬼哭島に来たとき
export const TAG_FIND_CHANCE = 0.01; // 任務や休養が1回終わるごとの確率（作者の指定で、とても低い）
export const TAG_BODY_CHANCE = 0.3; // 同じく
export const TAG_FIND_LAST_WEEK = 180;
export const TAG_BODY_LAST_WEEK = 195; // 最後の命令（196週）の前まで
export const TAG_BODY_GAP = 2; // 札を置いて島を出てから、あける週
export const FIRST_SENSE = 20; // 二枚目を見たときの「気配」
const FULL_SENSE = 100;

// 2段目「兆しの話」。二枚目を見たあとに、4週以上ずつあけて（events.js の GAP_BEFORE）、1回ずつ起きる
export const OMEN = 'omen'; // 次の話まで週をあけるための名前
export const OMEN_RADIO = 'omen_radio'; // 逆さの通信。南方。ラジオが直ったあと
export const OMEN_TIN = 'omen_tin'; // 飯盒の昔話。西方か北方
export const OMEN_TEA = 'omen_tea'; // 冷めないお茶。司令本部へ帰ると、必ず起きる
export const OMEN_ROAD = 'omen_road'; // 迷わない男。ここから3つは、この順に起きる
export const OMEN_REPLY = 'omen_reply'; // 早い返事
export const OMEN_NAME = 'omen_name'; // 名前を呼べ。三兄弟から、赤井男を選ぶ
export const OMENS = [OMEN_RADIO, OMEN_TIN, OMEN_TEA, OMEN_ROAD, OMEN_REPLY, OMEN_NAME];
export const OMEN_CHANCE = 0.15; // 任務や休養が1回終わるごとの確率。札を棚に置いているとき
export const OMEN_AWAY_CHANCE = 0.05; // 札を取っているとき
export const OMEN_LAST_WEEK = 195; // 最後の命令（196週）の前まで

// 3段目「紅い幕の夢・密林の2つの顔」。招かれない客のほかは、兆しの話と同じく、週をあけて起きる
export const DEEP_WALK = 'deep_walk'; // 密林の散歩。南方。冷めないお茶のあと
export const DEEP_DREAM = 'deep_dream'; // 紅い幕の夢。休養のあとに、必ず起きる
export const DEEP_CALL = 'deep_call'; // 呼ぶ密林。南方。散歩と夢のあと
export const DEEP_GUEST = 'deep_guest'; // 招かれない客。夢のあと、鬼哭島で賭場に入ると、必ず起きる
export const DEEPS = [DEEP_WALK, DEEP_DREAM, DEEP_CALL];
export const DEEP_CHANCE = 0.3; // 任務や休養が1回終わるごとの確率。呼ぶ密林は、札を棚に置いているとき
export const DEEP_AWAY_CHANCE = 0.1; // 呼ぶ密林で、札を取っているとき

// 4段目「終戦の夜」と、2つの結末。最後の点呼のあとに起きる
export const LAST_NIGHT = 'last_night'; // 終戦の夜。島へ寄るかを選ぶ
export const BEYOND = 'beyond'; // 幕の向こう
export const GATHER = 'gather'; // みんなが来る。仲間を選ぶ前
export const SEATED = 'seated'; // 赤井男が、座らされる。幕の向こうの、すぐあと
export const SPLIT = 'split'; // 分離。二面の前
export const RETURN = 'return'; // 生還
export const VANISH = 'vanish'; // 異界還リの、密林の場面
export const YEARS_LATER = 'years_later'; // 数十年後
export const NIGHT_VIEWS = ['base', 'den', 'sure', 'boat', 'battle']; // 島の拠点・だれもいない賭場・幕をくぐるかの確認・舟に戻るかの確認・最後の勝負
export const ENDINGS = { back: 'back', lost: 'lost' }; // 生還・異界還リ
export const FUTAE = 'futae'; // 固有の能力「二重人格」
export const IKAI = 'ikai'; // 固有の能力「異界還リ」
export const SENSE_LIMIT = 80; // 「気配」がこれ以上だと、勝っても帰れない
const ROLLCALL = 'rollcall'; // 最後の点呼（events.js の ROLLCALL と同じ。読みこみが輪にならないよう、名前だけを書く）
const LAST_CAST = ['hirata', 'kuroda', 'akai_1'];

const SURE = 1;
const AKAI_REUNION = 4; // 赤井三兄弟の話で、3人がそろう回

const FIND_CAST = ['hirata', 'kuroda'];
const BODY_CAST = ['hirata', 'kuroda', 'saeki'];
const ELDEST_CAST = ['hirata', 'akai_1'];
// 会話のズレが、気配といっしょに強まるように、fromSense から起きる
const ELDEST_TALES = [
  { id: OMEN_ROAD, fromSense: 20, cast: ELDEST_CAST },
  { id: OMEN_REPLY, fromSense: 30, cast: ELDEST_CAST },
  { id: OMEN_NAME, fromSense: 40, cast: ['hirata', 'kuroda', 'akai_1', 'akai_2', 'akai_3'] },
];

const NO_KAII = { isPlaced: false, sense: 0, leftWeek: null, night: null, hasWon: false, lostBy: null, ending: null, bowl: null };
const kaiiOf = (state) => ({ ...NO_KAII, ...state.kaii });
const countOf = ({ eventCounts }, id) => eventCounts?.[id] ?? 0;
const areHere = ({ team = [] }, ids) => ids.every((id) => team.some((member) => member.id === id));

export const hasTag = (state) => hasItem(state, TAG);
export const isTagPlaced = (state) => hasTag(state) && kaiiOf(state).isPlaced;
export const senseOf = (state) => kaiiOf(state).sense;
export const nightOf = (state) => kaiiOf(state).night;
export const endingOf = (state) => kaiiOf(state).ending;
export const withKaii = (state, changes) => ({ ...state, kaii: { ...kaiiOf(state), ...changes } });
export const hasSeenSeat = (state) => countOf(state, TAG_SEAT) > 0;

// 九つ目の棚に置く・取る。どちらも、鬼哭島でしかできない。できなければ false
export function placeTag(state) {
  if (!isAtShelf(state) || !hasTag(state) || isTagPlaced(state)) return false;
  state.kaii = { ...kaiiOf(state), isPlaced: true, leftWeek: null };
  return true;
}
export function liftTag(state) {
  if (!isAtShelf(state) || !isTagPlaced(state)) return false;
  state.kaii = { ...kaiiOf(state), isPlaced: false, leftWeek: null };
  return true;
}

// 「気配」を増やしたり減らしたりした、怪異ルートの記録
export const kaiiWithSense = (state, amount) => ({ ...kaiiOf(state), sense: Math.max(0, Math.min(FULL_SENSE, senseOf(state) + amount)) });

export function addSense(state, amount) {
  state.kaii = kaiiWithSense(state, amount);
}

// 「名前を呼べ」を見るまでは、湯が沸かず、茶葉を飲めない（先に気配を減らすと、その話が起きなくなるため）
export const canBrewTea = (state) => countOf(state, OMEN_NAME) > 0;

// 戦線が変わる直前に呼ぶ。札を置いたまま島を出たなら、その週を残す
export function noteDeparture(state, nextFront) {
  if (state.front === 'curse' && nextFront !== 'curse' && isTagPlaced(state)) state.kaii = { ...kaiiOf(state), leftWeek: state.week };
}

const isFindDue = (state) => state.front === 'south' && isShelfKnown(state) && !hasTag(state) && countOf(state, TAG_FIND) === 0
  && state.week <= TAG_FIND_LAST_WEEK && areHere(state, FIND_CAST);

// 死体で現れるのは、赤井三兄弟と入れ替わりに、炊事隊へ移った炊飯係……に見えるもの。だから、三兄弟が1人は来たあと
function isBodyDue(state) {
  const { leftWeek } = kaiiOf(state);
  return isTagPlaced(state) && leftWeek !== null && state.front !== 'curse' && countOf(state, TAG_BODY) === 0 && countOf(state, 'akai') > 0
    && state.week >= leftWeek + TAG_BODY_GAP && state.week <= TAG_BODY_LAST_WEEK && areHere(state, BODY_CAST);
}

// 島に着いたときに、必ず起きる
export const isTwinDue = (state) => isAtShelf(state) && isTagPlaced(state) && countOf(state, TAG_BODY) > 0 && countOf(state, TAG_TWIN) === 0
  && areHere(state, ['hirata']);

// 二枚目を見たあとで、前の怪異の話から、週があいているか
const isOmenTime = (state) => countOf(state, TAG_TWIN) > 0 && state.week <= OMEN_LAST_WEEK && state.week >= (state.eventFlags?.[`${OMEN}NextWeek`] ?? 0);

// 赤井男の話で、次に起きるもの。前の話を見るまで、次は起きない
function nextEldestTale(state) {
  const tale = ELDEST_TALES.find(({ id }) => countOf(state, id) === 0);
  return tale && countOf(state, 'akai') >= AKAI_REUNION && senseOf(state) >= tale.fromSense && areHere(state, tale.cast) ? tale.id : null;
}

// いま起きてよい「兆しの話」。なければ null（確率は含めない）。戦線が決まっている話を先にする
export function nextOmen(state) {
  const { front } = state;
  if (front === 'curse' || !isOmenTime(state)) return null;
  if (front === 'south' && countOf(state, OMEN_RADIO) === 0 && countOf(state, 'radio') > 0 && areHere(state, ['hirata', 'saeki'])) return OMEN_RADIO;
  if (['west', 'north'].includes(front) && countOf(state, OMEN_TIN) === 0 && areHere(state, ['hirata', 'kuroda'])) return OMEN_TIN;
  return nextEldestTale(state);
}

// 司令本部へ帰ったときに、「お茶を一杯」の代わりに必ず起きる
export const isOmenTeaDue = (state) => isOmenTime(state) && countOf(state, OMEN_TEA) === 0 && areHere(state, ['hirata']);

const isDone = (state, ...ids) => ids.every((id) => countOf(state, id) > 0);
const isWaiting = (state, id, cast) => countOf(state, id) === 0 && areHere(state, cast);

// いま起きてよい3段目の話と、その確率。なければ null
export function nextDeep(state) {
  const { front, lastMission } = state;
  if (front === 'curse' || !isOmenTime(state)) return null;
  if (lastMission?.riskId === 'rest' && isDone(state, OMEN_NAME, 'well') && isWaiting(state, DEEP_DREAM, ['hirata'])) return { id: DEEP_DREAM, chance: SURE };
  if (front !== 'south') return null;
  if (isDone(state, OMEN_TEA) && isWaiting(state, DEEP_WALK, ['hirata', 'kuroda'])) return { id: DEEP_WALK, chance: DEEP_CHANCE };
  if (isDone(state, DEEP_WALK, DEEP_DREAM) && isWaiting(state, DEEP_CALL, ELDEST_CAST)) return { id: DEEP_CALL, chance: isTagPlaced(state) ? DEEP_CHANCE : DEEP_AWAY_CHANCE };
  return null;
}

// 終戦の夜。「呼ぶ密林」まで見て、最後の点呼を終えた人だけに、結末の前に必ず起きる
export const isLastNightDue = (state) => hasTag(state) && isDone(state, DEEP_CALL, ROLLCALL) && isWaiting(state, LAST_NIGHT, LAST_CAST);

// 賭場に入る前に、必ず起きる。前の怪異の話から、週はあけなくてよい
export const isGuestDue = (state) => state.front === 'curse' && state.week <= OMEN_LAST_WEEK && isDone(state, DEEP_DREAM) && isWaiting(state, DEEP_GUEST, ['hirata']);

// 任務や休養のあとに、たまに起きるもの。なければ null。起きる条件がそろうまでは、乱数を使わない
export function dueKaii(state, rng) {
  if (isFindDue(state) && rng() < TAG_FIND_CHANCE) return TAG_FIND;
  if (isBodyDue(state) && rng() < TAG_BODY_CHANCE) return TAG_BODY;
  const deep = nextDeep(state);
  if (deep && (deep.chance === SURE || rng() < deep.chance)) return deep.id;
  const omen = nextOmen(state);
  return omen && rng() < (isTagPlaced(state) ? OMEN_CHANCE : OMEN_AWAY_CHANCE) ? omen : null;
}

// 丼勝負の途中で閉じていたら、夜の鬼哭島から始める。途中の様子は残さない
export const REOPEN_MESSAGE = '幕が、<em>閉じている</em>。……まだ、<em>夜は明けていない</em>。';
export const reopenNight = (state) => (state.kaii?.bowl ? { ...withKaii(state, { night: 'base', bowl: null }), screen: 'base', event: null, message: REOPEN_MESSAGE } : state);
