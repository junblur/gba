// 自操作式で投げるときの、配球。九分割のどこへ投げるかと、打者の待ち。場所の番号は course.js と同じ
import { courseSide, habitName } from './course.js';

const HINT_TRUE = 0.8; // 待ちのひとことが、当たっている割合
const REPEAT_LIMIT = 2; // 同じ場所へ、これだけ続けたあとにもう一度投げると、読まれる

// 打者の待ち。in・out は内角と外角、high・low は高めと低め
export const WAITS = {
  in: { hint: '内角を待っているようだ' }, out: { hint: '外角へ踏みこんできそうだ' },
  high: { hint: '高めをねらっているようだ' }, low: { hint: '低めをすくう構えだ' },
};
const TYPE_WAITS = { pull: { in: 2 }, slugger: { in: 1, high: 2 }, contact: { out: 2 }, opposite: { out: 2 }, ground: { low: 2 } };
const STANCE_WAITS = { open: { in: 2 }, closed: { out: 2 } }; // 開いた構えは内角、閉じた構えは外角を打ちやすい（player_forms.js）

function pick(weights, random) {
  const entries = Object.entries(weights);
  let rest = random() * entries.reduce((sum, [, weight]) => sum + weight, 0);
  return (entries.find(([, weight]) => (rest -= weight) < 0) ?? entries[0])[0];
}

// 打者の待ちと、画面に出すひとこと。型と構えに合う所を待ちやすい。ひとことは、ときどき外れる
export function rollWait({ tendency, stance } = {}, random = Math.random) {
  const weights = Object.fromEntries(Object.keys(WAITS).map((id) => [id, 1 + (TYPE_WAITS[tendency]?.[id] ?? 0) + (STANCE_WAITS[stance]?.[id] ?? 0)]));
  const wait = pick(weights, random);
  const { [wait]: _, ...others } = weights;
  return { wait, hint: WAITS[random() < HINT_TRUE ? wait : pick(others, random)].hint };
}

const rowOf = (cell) => ['high', 'mid', 'low'][Math.floor(cell / 3)];
const isWaited = (wait, cell, isLeftBatter) => wait === rowOf(cell) || wait === courseSide(cell, isLeftBatter);
export const isSpotRead = (spots, cell) => spots.length >= REPEAT_LIMIT && spots.slice(-REPEAT_LIMIT).every((spot) => spot === cell);

// 場所ごとの、赤い所の広さ（zone）と、三振・安打・本塁打の増え方
const PLACES = {
  corner: { zone: 0.72, strikeout: 1.08, hit: 0.84, homer: 0.75 },
  edge: { zone: 0.95, strikeout: 1, hit: 0.96, homer: 0.95 },
  middle: { zone: 1.35, strikeout: 0.85, hit: 1.2, homer: 1.45 },
};
const placeOf = (cell) => (cell === 4 ? 'middle' : cell % 2 === 1 ? 'edge' : 'corner');

// 球と場所の相性。good は合う場所、bad は甘くなる場所
const isGood = { fast: (row) => row === 'high', low: (row) => row === 'low', side: (_, side) => side === 'out', jam: (_, side) => side === 'in' };
const isBad = { fast: () => false, low: (row) => row === 'high', side: (row, side) => side === 'in' && row === 'high', jam: (row, side) => side === 'out' && row === 'high' };
const FITS = { good: { strikeout: 1.15, hit: 0.97, homer: 0.95 }, bad: { strikeout: 0.85, hit: 1.15, homer: 1.3 }, plain: { strikeout: 1, hit: 1, homer: 1 } };
export function fitOfSpot(ball, cell, { isLeftBatter = false, isLeftPitcher = false } = {}) {
  const habit = habitName(ball, isLeftBatter === isLeftPitcher);
  const [row, side] = [rowOf(cell), courseSide(cell, isLeftBatter)];
  return isGood[habit](row, side) ? 'good' : isBad[habit](row, side) ? 'bad' : 'plain';
}

// 初めに選んでおく場所。選ばずに投げても損をしないように、上下左右のマスから、読まれていない所を運で選ぶ
export function startSpot(spots, random = Math.random) {
  const edges = [1, 3, 5, 7].filter((cell) => !isSpotRead(spots, cell) && cell !== spots.at(-1));
  return edges[Math.floor(random() * edges.length)];
}

// 待ちの裏をかけば（fooled）打ち取りやすく、待っている所（waited）へ投げると打たれやすい
const WAIT_ODDS = { fooled: { strikeout: 1.08, hit: 0.96, homer: 0.9 }, waited: { strikeout: 0.85, hit: 1.2, homer: 1.35 } };
export const spotZone = (cell) => PLACES[placeOf(cell)].zone;

// 投げた場所の効き目。match_stage.js が腕前に付け、manual_rules.js の skillOdds が打席の確率に掛ける
export function spotEdge({ ball, cell, wait, sides }) {
  const isHit = isWaited(wait, cell, sides.isLeftBatter);
  const parts = [PLACES[placeOf(cell)], FITS[fitOfSpot(ball, cell, sides)], WAIT_ODDS[isHit ? 'waited' : 'fooled']];
  const product = (key) => parts.reduce((value, part) => value * part[key], 1);
  return { strikeout: product('strikeout'), hit: product('hit'), homer: product('homer'), isWaited: isHit };
}
