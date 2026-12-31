// 怪異ルートの決まり（いまは1段目）。南方で拾う「三〇七札」を、鬼哭島の九つ目の棚に置くと、おかしなことが起き始める
// 会話は kaii_scenes.js、棚の見せ方は ui_kaii.js
// state.kaii は { isPlaced: 札が九つ目の棚にあるか, sense: 「気配」（0〜100。0の間は見えない）, leftWeek: 札を置いて島を出た週 }。前の版のセーブにはない
import { hasItem } from './items.js';
import { isAtShelf, isShelfKnown } from './island.js';

export const TAG = 'tag_307'; // 三〇七札（items.js）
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

const FIND_CAST = ['hirata', 'kuroda'];
const BODY_CAST = ['hirata', 'kuroda', 'saeki'];

const NO_KAII = { isPlaced: false, sense: 0, leftWeek: null };
const kaiiOf = (state) => ({ ...NO_KAII, ...state.kaii });
const countOf = ({ eventCounts }, id) => eventCounts?.[id] ?? 0;
const areHere = ({ team = [] }, ids) => ids.every((id) => team.some((member) => member.id === id));

export const hasTag = (state) => hasItem(state, TAG);
export const isTagPlaced = (state) => hasTag(state) && kaiiOf(state).isPlaced;
export const senseOf = (state) => kaiiOf(state).sense;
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

export function addSense(state, amount) {
  const { sense } = kaiiOf(state);
  state.kaii = { ...kaiiOf(state), sense: Math.max(0, Math.min(FULL_SENSE, sense + amount)) };
}

// 戦線が変わる直前に呼ぶ。札を置いたまま島を出たなら、その週を残す
export function noteDeparture(state, nextFront) {
  if (state.front === 'curse' && nextFront !== 'curse' && isTagPlaced(state)) state.kaii = { ...kaiiOf(state), leftWeek: state.week };
}

const isFindDue = (state) => state.front === 'south' && isShelfKnown(state) && !hasTag(state) && countOf(state, TAG_FIND) === 0
  && state.week <= TAG_FIND_LAST_WEEK && areHere(state, FIND_CAST);

// 亡くなるのは、赤井三兄弟と入れ替わりに、炊事隊へ移った補充兵。だから、三兄弟が1人は来たあと
function isBodyDue(state) {
  const { leftWeek } = kaiiOf(state);
  return isTagPlaced(state) && leftWeek !== null && state.front !== 'curse' && countOf(state, TAG_BODY) === 0 && countOf(state, 'akai') > 0
    && state.week >= leftWeek + TAG_BODY_GAP && state.week <= TAG_BODY_LAST_WEEK && areHere(state, BODY_CAST);
}

// 島に着いたときに、必ず起きる
export const isTwinDue = (state) => isAtShelf(state) && isTagPlaced(state) && countOf(state, TAG_BODY) > 0 && countOf(state, TAG_TWIN) === 0
  && areHere(state, ['hirata']);

// 任務や休養のあとに、たまに起きるもの。なければ null。起きる条件がそろうまでは、乱数を使わない
export function dueKaii(state, rng) {
  if (isFindDue(state) && rng() < TAG_FIND_CHANCE) return TAG_FIND;
  return isBodyDue(state) && rng() < TAG_BODY_CHANCE ? TAG_BODY : null;
}
