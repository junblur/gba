// 打ったあとの、守備と走者の動き。「打席の結果 → だれが、いつ、どこにいるか」だけを決める（描くのは fielding_view.js）。
// 結果は試合の計算（royal_match.js）で決まっているので、それに合う動きを作る。位置は field_positions.js と同じ座標、時間はミリ秒。
import { spotsOf } from './field_positions.js';
import { trajectoryOf } from './shift.js';

const HOME = [56, 87];
// 0 は本塁。4 は、1周して本塁
export const BASES = [HOME, [82, 61], [56, 37], [30, 61], HOME];
const CATCHER = [56, 92];
const OUTFIELD = ['左', '中', '右'];

const BASE_MS = 950; // 走者が1つの塁を進む時間
const FUMBLE_MS = 420; // 落球で、こぼした球を拾い直すまで
const ROLL_SPEED = 0.034; // トンネルや悪送球で、転がる球の速さ
const TUNNEL_ROLL = 26; // 股を抜けた球が、奥へ転がる長さ
const WILD_ROLL = 17; // それた送球が、塁の向こうへ転がる長さ
const START_MS = 120;
const LEFT_START_MS = 40; // 左打ちは1塁に近いので、少し早く走り出す
const FIELDER_SPEED = 0.028; // 1ミリ秒に進む量
const THROW_SPEED = 0.075;
const GRAB_MS = 170; // 捕ってから投げるまで
const MARGIN_MS = 140; // 送球と走者の、着く時刻の差
const AFTER_RESULT_MS = 1150; // 結果の札が消えるまで

// 打球の傾向ごとの、左・中・右への行きやすさ（右打ちの場合）
const SIDE_WEIGHTS = { normal: [4, 3, 3], pull: [7, 2, 1], slugger: [5, 3, 2], contact: [3, 4, 3], opposite: [1, 3, 6], ground: [5, 2, 3] };
const GROUND_SHARE = { normal: 0.5, pull: 0.5, slugger: 0.2, contact: 0.4, opposite: 0.4, ground: 0.85 };
const MAX_GROUND_SHARE = 0.88; // 弾道が低くても、フライは残す
// 落ちる所の候補。[x, y, 左0・中1・右2]
const SINGLES = [[29, 40, 0], [18, 36, 0], [41, 27, 0], [49, 31, 1], [56, 30, 1], [63, 31, 1], [71, 27, 2], [83, 40, 2], [94, 36, 2]];
const DOUBLES = [[13, 27, 0], [37, 9, 0], [56, 1, 1], [75, 9, 2], [99, 27, 2]];
const HOMERS = [[27, -7, 0], [56, -14, 1], [85, -7, 2]];
const GROUND_SIDES = [['三', '遊'], ['投', '遊', '二'], ['二', '一']];
const BUNT_SPOTS = { first: [68, 74], third: [44, 74], gap: [47, 68], push: [69, 57], pitcher: [56, 69], pop: [51, 77] };
const GROUND_LABELS = ['併殺打', 'ゴロの間に進塁', '内野ゴロ…'];
// 塁に入る選手。前から順に、手の空いている人
const COVERS = { 1: ['一', '二', '投'], 2: ['遊', '二', '中'], 3: ['三', '遊', '投'], 4: ['捕'] };

// 柵の手前まで。外野の柵は、中堅がいちばん奥
const insideFence = ([x, y]) => [x, Math.max(y, -4 + 43 * ((x - HOME[0]) / 57) ** 2)];
const distance = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay);

function pick(weights, r) {
  let rest = r * weights.reduce((sum, w) => sum + w, 0);
  const index = weights.findIndex((w) => (rest -= w) < 0);
  return index < 0 ? 0 : index;
}

// 走者がどこまで進むか。走る順番は変わらないので、前の走者から、得点・残った塁の順に当てはめる
function readRunners({ before, after, outAt, outs }, runs) {
  const isBatterOut = outs - (outAt === null ? 0 : 1) > 0;
  const goals = [...Array(runs).fill(4), ...[3, 2, 1].filter((base) => after[base - 1])];
  return [3, 2, 1, 0].filter((from) => from === 0 || before[from - 1]).map((from) => {
    const isOut = from === 0 ? isBatterOut : from - 1 === outAt;
    return { from, isOut, to: isOut ? Math.min(from + 1, 4) : Math.max(from, goals.shift() ?? from) };
  });
}

// 5人内野では、中堅も内野にいる
const isOutfieldError = ({ errorAt, shift }) => OUTFIELD.includes(errorAt) && !(shift === 'five' && errorAt === '中');

function chooseType(play, r) {
  const { kind, label, bunt, field } = play;
  if (kind === 'homerun') return 'homer';
  if (bunt) return 'bunt';
  if (kind === 'error') return isOutfieldError(field) ? 'fly' : 'grounder';
  if (kind !== 'out') return 'hit';
  if (label === '犠牲飛球') return 'fly';
  if (GROUND_LABELS.includes(label)) return 'grounder';
  if (label) return 'liner'; // 走打（エンドラン）の失敗
  // 1塁に走者がいて動いていなければ、ゴロではない
  if (field.before[0] && field.outsBefore < 2) return r < 0.7 ? 'fly' : 'popup';
  return r < Math.min(MAX_GROUND_SHARE, GROUND_SHARE[field.tendency] + trajectoryOf(field.trajectory).ground) ? 'grounder' : r < 0.9 ? 'fly' : 'popup';
}

// 守る人の少ない所に落とす
function chooseLanding(spots, players, weights, r) {
  const score = ([x, y, side], i) => {
    const near = Math.min(...players.map(([, spot]) => distance(spot, [x, y])));
    return near * Math.sqrt(weights[side]) * (0.6 + ((r * 97 * (i + 1)) % 1) * 0.8);
  };
  const scores = spots.map(score);
  return spots[scores.indexOf(Math.max(...scores))].slice(0, 2);
}

export function planField(play) {
  const { field, kind, runs, label } = play;
  const [r1, r2, r3] = field.roll;
  const spots = { ...spotsOf(field.shift, field.isLeft), 捕: CATCHER };
  const type = chooseType(play, r1);
  const usual = SIDE_WEIGHTS[field.tendency];
  const weights = field.isLeft ? [...usual].reverse() : usual; // 左打ちは、左右が逆になる
  const startMs = field.isLeft ? LEFT_START_MS : START_MS;
  const runners = readRunners(field, runs);
  const fielders = Object.fromEntries(Object.entries(spots).map(([name, spot]) => [name, [{ t: 0, at: spot }]]));
  const ball = [];
  const marks = [];
  const busy = new Set();
  const lastOf = (name) => fielders[name][fielders[name].length - 1];

  const move = (name, at, startMs, endMs) => {
    const from = lastOf(name);
    if (startMs > from.t) fielders[name].push({ t: startMs, at: from.at });
    fielders[name].push({ t: Math.max(endMs, startMs + 1), at });
    busy.add(name);
  };
  const nearest = (names, at) => names.reduce((best, name) => (distance(spots[name], at) < distance(spots[best], at) ? name : best));
  const runTime = (name, at) => distance(lastOf(name).at, at) / FIELDER_SPEED;
  const hit = (to, ms, arc, isGround = false) => ball.push({ t0: 0, t1: ms, from: HOME, to, arc, isGround });

  // name が at で捕り、base に入った選手へ投げる。着く時刻は notBefore より早くしない
  const throwTo = (name, base, grabbedMs, notBefore = 0) => {
    const at = lastOf(name).at;
    const target = BASES[base];
    const cover = COVERS[base].find((other) => other !== name && (other === lastCover(base) || !busy.has(other)));
    if (!cover) { // 自分で塁を踏む
      const endMs = Math.max(grabbedMs + runTime(name, target), notBefore);
      move(name, target, grabbedMs, endMs);
      ball.push({ t0: grabbedMs, t1: endMs, holder: name });
      return { name, atMs: endMs };
    }
    const flyMs = Math.max(distance(at, target) / THROW_SPEED, 160);
    const startMs = Math.max(grabbedMs + GRAB_MS, notBefore - flyMs, runTime(cover, target) - flyMs);
    if (lastCover(base) !== cover) move(cover, target, 0, Math.min(runTime(cover, target), startMs + flyMs));
    ball.push({ t0: grabbedMs, t1: startMs, holder: name }, { t0: startMs, t1: startMs + flyMs, from: at, to: target, arc: 3 + distance(at, target) / 9, thrower: name });
    covering[base] = cover;
    return { name: cover, atMs: startMs + flyMs };
  };
  // 球をこぼして、拾い直す。拾った時刻を返す
  const fumble = (name, at, atMs) => {
    const spilled = [at[0] + (at[0] < HOME[0] ? -5 : 5), at[1] - 4];
    ball.push({ t0: atMs, t1: atMs + FUMBLE_MS, from: at, to: spilled, arc: 1, isGround: true });
    move(name, spilled, atMs + FUMBLE_MS / 3, atMs + FUMBLE_MS);
    return atMs + FUMBLE_MS;
  };
  const rollBy = (from, toward, length) => { // from から、toward の先へ転がった球が止まる所
    const far = distance(toward, from) || 1;
    return insideFence([0, 1].map((i) => from[i] + ((from[i] - toward[i]) / far) * length));
  };
  const markMiss = (atMs, at) => marks.push({ atMs, isMiss: true, at });
  // 股を抜けた球を、近くの外野手が拾って2塁へ返す
  const letThrough = (name, at, atMs) => {
    const stop = rollBy(at, HOME, TUNNEL_ROLL);
    const chaser = nearest(OUTFIELD.filter((other) => other !== name && !(field.shift === 'five' && other === '中')), stop);
    const stopMs = atMs + distance(at, stop) / ROLL_SPEED;
    const pickedMs = Math.max(stopMs, runTime(chaser, stop));
    markMiss(atMs, at);
    ball.push({ t0: atMs, t1: pickedMs, from: at, to: stop, arc: 0, isGround: true });
    move(chaser, stop, 120, pickedMs);
    return throwTo(chaser, 2, pickedMs);
  };
  // 1塁への送球がそれ、塁に入った人が追いかけて2塁へ返す
  const throwAway = (name, at, atMs) => {
    const caught = throwTo(name, 1, atMs);
    const missed = ball[ball.length - 1];
    const stop = rollBy(BASES[1], at, WILD_ROLL).map((value, i) => Math.min(value, [106, 88][i]));
    const stopMs = caught.atMs + distance(BASES[1], stop) / ROLL_SPEED;
    const pickedMs = Math.max(stopMs, caught.atMs + 160 + distance(BASES[1], stop) / FIELDER_SPEED);
    missed.arc += 9;
    markMiss(caught.atMs, BASES[1]);
    ball.push({ t0: caught.atMs, t1: pickedMs, from: BASES[1], to: stop, arc: 0, isGround: true });
    move(caught.name, stop, caught.atMs + 160, pickedMs);
    return throwTo(caught.name, 2, pickedMs, arrivals.get(batter) + MARGIN_MS);
  };
  const covering = {};
  const lastCover = (base) => covering[base];

  const arrivals = new Map(); // 走者ごとの、着く時刻
  const leaveMs = new Map();
  const setRun = (runner, startMs, endMs) => { leaveMs.set(runner, startMs); arrivals.set(runner, endMs); };
  const natural = ({ from, to }, leaveAt = from === 0 ? startMs : 0) => leaveAt + (to - from) * BASE_MS;
  const batter = runners[runners.length - 1];
  const outRunner = runners.find(({ isOut, from }) => isOut && from > 0);
  for (const runner of runners) setRun(runner, runner.from === 0 ? startMs : 0, natural(runner));
  const lastScore = () => Math.max(0, ...runners.filter(({ to, isOut }) => to === 4 && !isOut).map((runner) => arrivals.get(runner)));
  const outOn = (runner, { atMs }, base) => {
    setRun(runner, leaveMs.get(runner), atMs + MARGIN_MS);
    runner.outMs = atMs;
    marks.push({ atMs, isOut: true, at: BASES[base] });
  };
  let resultMs = 0;

  if (type === 'homer') {
    const to = HOMERS[pick(weights, r2)].slice(0, 2);
    hit(to, 1500, 42);
    const chaser = nearest(OUTFIELD, to);
    move(chaser, insideFence(to), 0, Math.max(1200, runTime(chaser, to)));
    resultMs = 1450;
  } else if (type === 'hit') {
    const isDouble = kind === 'double';
    const free = Object.entries(spots).filter(([name]) => name !== '捕');
    const land = chooseLanding(isDouble ? DOUBLES : SINGLES, free, weights, r2);
    const reach = isDouble ? 1.05 : 1.22;
    const stop = insideFence([HOME[0] + (land[0] - HOME[0]) * reach, HOME[1] + (land[1] - HOME[1]) * reach]);
    const outfielders = field.shift === 'five' ? ['左', '右'] : OUTFIELD;
    const chaser = nearest(outfielders, stop);
    const landMs = isDouble ? 1000 : 650;
    const grabbedMs = Math.max(landMs + (isDouble ? 450 : 350), runTime(chaser, stop));
    hit(land, landMs, isDouble ? 22 : 9);
    ball.push({ t0: landMs, t1: grabbedMs, from: land, to: stop, arc: 0, isGround: true });
    move(chaser, stop, 0, grabbedMs);
    const scoring = runners.find(({ to }) => to === 4);
    const isPlayAtHome = Boolean(scoring) && scoring.from < 3;
    const base = isPlayAtHome ? 4 : 2;
    const rival = isPlayAtHome ? lastScore() : batter.to === 2 ? arrivals.get(batter) : 0;
    const thrown = throwTo(chaser, base, grabbedMs, rival + MARGIN_MS);
    if (rival) marks.push({ atMs: rival, isOut: false, at: BASES[base] });
    resultMs = runs > 0 ? lastScore() : isDouble ? thrown.atMs : grabbedMs;
  } else if (type === 'fly' || type === 'popup') {
    const names = type === 'popup' ? ['三', '遊', '二', '一'] : field.shift === 'five' ? ['左', '右'] : OUTFIELD;
    const name = field.errorAt ?? names[Math.min(names.length - 1, Math.floor((type === 'popup' || names.length < 3 ? r2 : pick(weights, r2) / 3 + 0.01) * names.length))];
    const to = [spots[name][0] + (r3 - 0.5) * 16, spots[name][1] + (((r3 * 7) % 1) - 0.6) * 10];
    const caughtMs = type === 'popup' ? 1350 : 1500;
    hit(to, caughtMs, type === 'popup' ? 34 : 40);
    move(name, to, 150, caughtMs - 150);
    if (field.errorAt) {
      markMiss(caughtMs, to);
      const thrown = throwTo(name, 2, fumble(name, to, caughtMs));
      resultMs = Math.max(thrown.atMs, lastScore());
    } else {
      batter.outMs = caughtMs;
      marks.push({ atMs: caughtMs, isOut: true, at: to });
      resultMs = caughtMs;
    }
    if (label === '犠牲飛球') {
      const scorer = runners.find(({ from }) => from === 3); // 捕ってから走り出す
      setRun(scorer, caughtMs, caughtMs + BASE_MS);
      resultMs = caughtMs + BASE_MS;
      throwTo(name, 4, caughtMs, resultMs + MARGIN_MS);
      marks.push({ atMs: resultMs, isOut: false, at: HOME });
    }
  } else if (type === 'liner') {
    const name = ['三', '遊', '二', '一'][Math.floor(r2 * 4)];
    const to = [spots[name][0] + (r3 - 0.5) * 6, spots[name][1]];
    hit(to, 520, 4);
    move(name, to, 0, 420);
    batter.outMs = 520;
    marks.push({ atMs: 520, isOut: true, at: to });
    resultMs = 520;
    if (outRunner) { // 飛び出した走者が戻れない
      const thrown = throwTo(name, outRunner.from, 520);
      outRunner.isBack = true;
      outOn(outRunner, thrown, outRunner.from);
      resultMs = thrown.atMs;
    }
  } else {
    const isBunt = type === 'bunt';
    const isPop = isBunt && play.bunt.ball === 'pop';
    let name;
    let to;
    if (isBunt) {
      to = BUNT_SPOTS[play.bunt.ball];
      name = isPop ? '捕' : nearest(['投', '三', '一', '捕', '二'], to);
    } else {
      const side = GROUND_SIDES[pick(weights, r2)];
      name = field.errorAt ?? side[Math.floor(r3 * side.length)];
      to = [spots[name][0] + (((r3 * 13) % 1) - 0.5) * 9, spots[name][1] + 1];
    }
    const reachedMs = Math.max(isBunt ? 750 : 640, runTime(name, to));
    hit(to, reachedMs, isPop ? 16 : 0, !isPop);
    move(name, to, 0, reachedMs);
    const grabbedMs = reachedMs;
    if (field.errorAt) {
      const last = field.errorKind === 'wild' ? throwAway(name, to, grabbedMs) : letThrough(name, to, grabbedMs);
      marks.push({ atMs: arrivals.get(batter), isOut: false, at: BASES[batter.to] });
      resultMs = Math.max(field.errorKind === 'wild' ? arrivals.get(batter) : Math.min(last.atMs, arrivals.get(batter)), lastScore());
    } else if (isPop) {
      batter.outMs = grabbedMs;
      marks.push({ atMs: grabbedMs, isOut: true, at: to });
      resultMs = grabbedMs;
    } else {
      let last = { name, atMs: grabbedMs };
      if (outRunner) {
        last = throwTo(name, outRunner.from + 1, grabbedMs);
        outOn(outRunner, last, outRunner.from + 1);
      }
      if (batter.isOut) {
        last = throwTo(last.name, 1, last.atMs);
        outOn(batter, last, 1);
      } else if (!outRunner) {
        last = throwTo(name, 1, grabbedMs, arrivals.get(batter) + MARGIN_MS);
        marks.push({ atMs: arrivals.get(batter), isOut: false, at: BASES[1] });
      }
      resultMs = Math.max(last.atMs, lastScore());
    }
  }

  const lastBallMs = ball[ball.length - 1].t1;
  return {
    fielders, ball, marks, resultMs,
    runners: runners.map((runner) => ({ ...runner, startMs: leaveMs.get(runner), endMs: arrivals.get(runner) })),
    endMs: Math.max(resultMs + AFTER_RESULT_MS, lastBallMs + 250),
  };
}

function between(keys, ms) {
  const next = keys.findIndex(({ t }) => t > ms);
  if (next <= 0) return { at: keys[next === 0 ? 0 : keys.length - 1].at, dx: 0, isMoving: false };
  const [a, b] = [keys[next - 1], keys[next]];
  const q = (ms - a.t) / (b.t - a.t);
  const dx = b.at[0] - a.at[0];
  return { at: [a.at[0] + dx * q, a.at[1] + (b.at[1] - a.at[1]) * q], dx, isMoving: distance(a.at, b.at) > 0.5 };
}

const OUT_STAY_MS = 500; // アウトになった走者が消えるまで

function runnerAt({ from, to, startMs, endMs, outMs, isBack }, ms) {
  if (outMs !== undefined && ms > outMs + OUT_STAY_MS) return null;
  if (to === 4 && outMs === undefined && ms > endMs + 200) return null; // 生還
  const q = Math.min(1, Math.max(0, (ms - startMs) / Math.max(1, endMs - startMs)));
  if (isBack) { // 塁を離れて、戻る
    const away = q < 0.45 ? q : 0.45 * (1 - (q - 0.45) / 0.55);
    const [a, b] = [BASES[from], BASES[from + 1]];
    return { at: [a[0] + (b[0] - a[0]) * away, a[1] + (b[1] - a[1]) * away], dx: (b[0] - a[0]) * (q < 0.45 ? 1 : -1), isMoving: q < 1 };
  }
  const passed = from + (to - from) * q;
  const leg = Math.min(3, Math.floor(passed));
  const [a, b] = [BASES[leg], BASES[leg + 1]];
  const share = passed - leg;
  return { at: [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share], dx: b[0] - a[0], isMoving: q > 0 && q < 1 };
}

const THROW_POSE_MS = 220;

// ある時刻の、全員と球の位置
export function fieldPose(plan, ms) {
  const flying = plan.ball.find(({ t1 }) => ms < t1) ?? null;
  const people = Object.entries(plan.fielders).map(([name, keys]) => {
    const state = between(keys, ms);
    const isThrowing = plan.ball.some(({ thrower, t0 }) => thrower === name && ms >= t0 - 60 && ms < t0 + THROW_POSE_MS);
    return { name, isFielder: true, isThrowing, ...state };
  });
  const last = plan.ball[plan.ball.length - 1];
  let ball;
  if (flying?.holder) ball = { at: people.find(({ name }) => name === flying.holder).at, height: 5 };
  else {
    const { from, to, t0, t1, arc = 0, isGround } = flying ?? { ...last, from: last.to ?? people.find(({ name }) => name === last.holder).at, to: last.to ?? people.find(({ name }) => name === last.holder).at };
    const q = flying ? Math.max(0, (ms - t0) / (t1 - t0)) : 1;
    const bounce = isGround ? Math.abs(Math.sin(q * Math.PI * 3)) * 4 * (1 - q) : 0;
    ball = { at: [from[0] + (to[0] - from[0]) * q, from[1] + (to[1] - from[1]) * q], height: arc * 4 * q * (1 - q) + bounce + (flying ? 0 : 4) };
  }
  const runners = plan.runners.map((runner) => runnerAt(runner, ms)).filter(Boolean);
  const marks = plan.marks.filter(({ atMs }) => ms >= atMs && ms < atMs + 800).map((mark) => ({ ...mark, sinceMs: ms - mark.atMs }));
  return { people, runners, ball, marks, ms };
}
