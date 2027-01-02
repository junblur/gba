// 打ったあとの、守備と走者の動き。「打席の結果 → だれが、いつ、どこにいるか」だけを決める（描くのは fielding_view.js）。
// 結果は試合の計算（royal_match.js）で決まっているので、それに合う動きを作る。位置は field_positions.js と同じ座標、時間はミリ秒。
import { ICES } from './snow_ground.js';
import { fenceFar, hitSpot, homerSpot, leapSpot, offWallSpot, pick } from './batted_spots.js';
import { insideFence as keepInside, sideWeights, traitsOf } from './park_traits.js';
import { spotsOf } from './field_positions.js';
import { BROKEN_LABEL, trajectoryOf } from './shift.js';

const HOME = [56, 87];
// 0 は本塁。4 は、1周して本塁
export const BASES = [HOME, [82, 61], [56, 37], [30, 61], HOME];
const CATCHER = [56, 92];
const FENCE_GAP = 4; // 深く守るときの、柵とのすき間
const REBOUND = 11; // 柵に当たって、跳ね返る長さ
const HOLES = [[38, 50], [74, 49]]; // 内野の、埋めた爆弾の穴（fielding_view.js の FILLED）
const LOST_LEAD_MS = 350;
const GROUND_STYLES = { ice: 'slick', lost: 'lost', dust: 'lost', bough: 'lost', sway: 'sway' }; // 地面や雪のせいで安打になった球の飛び方（batted_spots.js）
const HOP = { ms: 480, arc: 20 }; // 穴ではねてから、外野に落ちるまで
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

const GROUND_SHARE = { normal: 0.5, pull: 0.5, slugger: 0.2, contact: 0.4, opposite: 0.4, ground: 0.85 };
const MAX_GROUND_SHARE = 0.88; // 弾道が低くても、フライは残す
const GROUND_SIDES = [['三', '遊'], ['投', '遊', '二'], ['二', '一']];
const BUNT_SPOTS = { first: [68, 74], third: [44, 74], gap: [47, 68], push: [69, 57], pitcher: [56, 69], pop: [51, 77] };
const BOUGH = { height: 34, dropMs: 420 }; // 枝の高さと、当たってから落ちるまで
const GROUND_LABELS = ['併殺打', '本塁併殺', '三重殺', BROKEN_LABEL, 'ゴロの間に進塁', '内野ゴロ…'];
// 塁に入る選手。前から順に、手の空いている人
const COVERS = { 1: ['一', '二', '投'], 2: ['遊', '二', '中'], 3: ['三', '遊', '投'], 4: ['捕'] };

// 2塁に入る人。打球が左側なら二塁手、右側なら遊撃手
const secondCover = ([x]) => (x < HOME[0] ? '二' : '遊');
// 外野からの返球の中継（カットマン）。左と中は遊撃手、右は二塁手。いなければ、その次の人
const RELAYS = { 左: ['遊', '三'], 中: ['遊', '二'], 右: ['二', '一'] };
const RELAY = { minFar: 40, share: 0.55, holdMs: 130 }; // これより遠い送球に、途中で1人が入る

const distance = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay);

// 走者がどこまで進むか。走る順番は変わらないので、前の走者から、得点・残った塁の順に当てはめる
function readRunners({ before, after, outAt, outs, isCutHome }, runs) {
  const gone = [outAt ?? []].flat(); // アウトになった走者のいた塁。三重殺では2人
  const isBatterOut = outs - gone.length > 0;
  const goals = [...Array(runs).fill(4), ...[3, 2, 1].filter((base) => after[base - 1])];
  return [3, 2, 1, 0].filter((from) => from === 0 || before[from - 1]).map((from) => {
    const isOut = from === 0 ? isBatterOut : gone.includes(from - 1);
    return { from, isOut, to: isOut ? (isCutHome && from > 0 ? 4 : Math.min(from + 1, 4)) : Math.max(from, goals.shift() ?? from) };
  });
}

// 5人内野では、中堅も内野にいる
const isOutfieldError = ({ errorAt, shift }) => OUTFIELD.includes(errorAt) && !(shift === 'five' && errorAt === '中');

function chooseType(play, r) {
  const { kind, label, bunt, field } = play;
  if (field.dive?.result === 'catch') return 'dive';
  if (kind === 'homerun' && traitsOf(field.park).isOpen) return 'hit'; // 柵のない球場。転がる球を追うあいだに、走って返る
  if (kind === 'homerun' || field.wall) return 'homer';
  if (field.foul) return 'foul';
  if (field.infieldFly) return 'popup';
  if (field.fly) return 'fly'; // 3塁の走者の勝負（third_runner.js）
  if (field.choice) return 'grounder';
  if (bunt) return 'bunt';
  if (kind === 'error') return isOutfieldError(field) ? 'fly' : 'grounder';
  if (label === '内野安打') return 'grounder';
  if (kind !== 'out') return 'hit';
  if (label === '犠牲飛球') return 'fly';
  if (GROUND_LABELS.includes(label)) return 'grounder';
  if (label) return 'liner'; // 走打（エンドラン）の失敗
  // 1塁に走者がいて動いていなければ、ゴロではない
  if (field.before[0] && field.outsBefore < 2) return r < 0.7 || field.before[1] ? 'fly' : 'popup'; // 一・二塁が埋まっていれば、内野への高いフライは内野飛球になる
  return r < Math.min(MAX_GROUND_SHARE, GROUND_SHARE[field.tendency] + trajectoryOf(field.trajectory).ground) ? 'grounder' : r < 0.9 ? 'fly' : 'popup';
}

const MUD_MS = 560; // ゴロが、ぬかるみで止まる時刻
const CRASH_NEAR = 9; // 柵からこれより近くに落ちる長打なら、外野手が土嚢に突っこむ
// 穴ではねた球が落ちる所。内野手の頭の上を越えて、左か右へそれる
const hopTo = ([x, y], r2, r3) => {
  const angle = ((13 + 17 * ((r2 * 7) % 1)) * Math.PI) / 180;
  const far = 15 + 4 * ((r3 * 11) % 1);
  return [x + (r3 < 0.5 ? -1 : 1) * Math.sin(angle) * far, y - Math.cos(angle) * far];
};
// 本塁から land への道の上で、spot にいちばん近い所と、そこからの離れ具合
function alongTo(land, spot) {
  const q = ((spot[0] - HOME[0]) * (land[0] - HOME[0]) + (spot[1] - HOME[1]) * (land[1] - HOME[1])) / distance(HOME, land) ** 2;
  const at = [0, 1].map((i) => HOME[i] + (land[i] - HOME[i]) * q);
  return { at, off: distance(at, spot) };
}
// 船の揺れで曲がるゴロ。内野手の正面へまっすぐ転がり、目の前で向きを変える。by は抜かれる野手、side は曲がる向き（1 は画面の右）
const SWAY_FRONT = 13; // 野手のどれだけ手前で曲がるか
const SWAY_TURN = 0.2; // 野手と落ちる所の、本塁から見た向きの差（約11度）より大きく曲げる
function swayOf(spots, land, landMs) {
  const angle = ([x, y]) => Math.atan2(x - HOME[0], HOME[1] - y);
  const offOf = (name) => Math.abs(angle(spots[name]) - angle(land));
  const near = ['一', '二', '三', '遊'].filter((name) => spots[name]).sort((a, b) => offOf(a) - offOf(b));
  const by = near.find((name) => offOf(name) > SWAY_TURN) ?? near.at(-1); // ほとんど曲がらないと、見て分からない
  const far = distance(HOME, spots[by]);
  const at = [0, 1].map((i) => HOME[i] + ((spots[by][i] - HOME[i]) * (far - SWAY_FRONT)) / far);
  return { kind: 'sway', by, at, atMs: landMs * 0.5, side: angle(land) >= angle(spots[by]) ? 1 : -1 };
}

const OPEN_WIDE = 33; // 転がった球が、天気の札に隠れない幅
const onScreen = ([x, y]) => { const q = Math.min(1, OPEN_WIDE / (Math.abs(x - HOME[0]) || 1)); return [HOME[0] + (x - HOME[0]) * q, HOME[1] + (y - HOME[1]) * q]; };
const OPEN_GRAB_MS = { triple: 1900, homerun: 2500 }; // 追いついて拾う時刻
const OPEN_ROLL = { triple: 1.3, homerun: 1.5 }; // 落ちた所の、何倍の遠さまで転がるか

export function planField(play) {
  const { field, kind, runs, label } = play;
  const [r1, r2, r3] = field.roll;
  const insideFence = (at) => keepInside(field.park, at);
  const traits = traitsOf(field.park);
  const spots = { ...Object.fromEntries(Object.entries(spotsOf(field.shift, field.isLeft)).map(([name, [x, y]]) => [name, [x, Math.max(y, insideFence([x, y - FENCE_GAP])[1] + FENCE_GAP)]])), 捕: CATCHER }; // 深く守っても、柵の手前まで
  const type = chooseType(play, r1);
  const weights = sideWeights(field.tendency, field.isLeft);
  const by = (rates) => weights.map((weight, i) => weight * rates[i]); // 球場の形による、飛びやすい向き
  const fenceAt = (angle) => fenceFar(angle, field.park);
  const startMs = field.isLeft ? LEFT_START_MS : START_MS;
  const runners = readRunners(field, runs);
  const fielders = Object.fromEntries(Object.entries(spots).map(([name, spot]) => [name, [{ t: 0, at: spot }]]));
  const ball = [];
  const marks = [];
  const dives = []; // 飛びつく人と、その時刻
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
  // isDirect なら、中継をはさまずに投げる
  const throwTo = (name, base, grabbedMs, notBefore = 0, isDirect = false) => {
    const at = lastOf(name).at;
    const target = BASES[base];
    const ready = COVERS[base].filter((other) => other !== name && (other === lastCover(base) || !busy.has(other)));
    // 2塁は、打球と反対側の内野手。1塁は、一塁手がゴロを捕ったときは投手
    const first = base === 2 ? secondCover(at) : base === 1 && name === '一' && type !== 'bunt' ? '投' : null;
    const cover = [lastCover(base), first].find((other) => ready.includes(other)) ?? ready[0];
    const relay = !isDirect && OUTFIELD.includes(name) && distance(at, target) > RELAY.minFar ? RELAYS[name].find((other) => other !== cover && !busy.has(other)) : null;
    if (cover && relay) return relayTo({ name, relay, cover, base, at, target, grabbedMs, notBefore });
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
  // 外野手 → 中継の人 → 塁
  const relayTo = ({ name, relay, cover, base, at, target, grabbedMs, notBefore }) => {
    const spot = [0, 1].map((i) => target[i] + (at[i] - target[i]) * RELAY.share);
    const [firstMs, secondMs] = [distance(at, spot), distance(spot, target)].map((far) => Math.max(far / THROW_SPEED, 160));
    const startMs = Math.max(grabbedMs + GRAB_MS, notBefore - firstMs - RELAY.holdMs - secondMs, runTime(relay, spot) - firstMs, runTime(cover, target) - firstMs - secondMs);
    const caughtMs = startMs + firstMs;
    const againMs = caughtMs + RELAY.holdMs;
    move(relay, spot, 0, Math.min(runTime(relay, spot), caughtMs));
    if (lastCover(base) !== cover) move(cover, target, 0, Math.min(runTime(cover, target), againMs + secondMs));
    ball.push(
      { t0: grabbedMs, t1: startMs, holder: name }, { t0: startMs, t1: caughtMs, from: at, to: spot, arc: 3 + distance(at, spot) / 9, thrower: name },
      { t0: caughtMs, t1: againMs, holder: relay }, { t0: againMs, t1: againMs + secondMs, from: spot, to: target, arc: 3 + distance(spot, target) / 9, thrower: relay },
    );
    covering[base] = cover;
    return { name: cover, atMs: againMs + secondMs };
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
  const catches = []; // 捕る姿勢をする人と、その時刻（isHigh は、上へ手を伸ばす）
  const lastCover = (base) => covering[base];

  const arrivals = new Map(); // 走者ごとの、着く時刻
  const leaveMs = new Map();
  const setRun = (runner, startMs, endMs) => { leaveMs.set(runner, startMs); arrivals.set(runner, endMs); };
  const natural = ({ from, to }, leaveAt = from === 0 ? startMs : 0) => leaveAt + (to - from) * BASE_MS;
  const batter = runners[runners.length - 1];
  if (field.extra?.isGoing) batter.to = field.extra.base; // 刺されるときも、そこまでは走る
  const outRunner = runners.find(({ isOut, from }) => isOut && from > 0);
  for (const runner of runners) setRun(runner, runner.from === 0 ? startMs : 0, natural(runner));
  const lastScore = () => Math.max(0, ...runners.filter(({ to, isOut }) => to === 4 && !isOut).map((runner) => arrivals.get(runner)));
  const outOn = (runner, { atMs }, base) => {
    setRun(runner, leaveMs.get(runner), atMs + MARGIN_MS);
    runner.outMs = atMs;
    marks.push({ atMs, isOut: true, at: BASES[base] });
  };
  let resultMs = 0;
  let quirk = null; // 地面のくせで、球の向きが変わった所。{ kind, by: 抜かれる野手, at, atMs, side }
  let boughMs = null; // 打球が枝に当たった時刻
  let splash = null; // 海へ落ちた本塁打の、水しぶき
  let askMs = BASE_MS * 0.96; // 自分で選ぶ時刻。ふつうは、2塁の走者が三塁を回るころ
  let show = null; // 好守備の大写し（fine.js）。{ startMs, skipMs（大写しで見せた分、とばす時間） }
  const { fine } = field;
  let pivot = null; // 併殺の大写し（dp_view.js）。{ from（捕った人）, at（2塁に入る人）, first（1塁で受ける人）, startMs, skipMs（大写しで見せた分、とばす時間） }

  if (type === 'homer') {
    const { wall } = field; // 柵ぎわで跳ぶ外野手（wall_catch.js）
    const far = wall ? leapSpot(OUTFIELD.indexOf(wall.at), fenceAt) : homerSpot(pick(by(traits.homer), r2), r3, fenceAt, traits.overSea);
    if (traits.overSea && !wall) splash = { at: far.at, atMs: far.ms };
    const to = far.at;
    const isCaught = wall?.result === 'catch';
    const edge = insideFence(to);
    hit(isCaught ? edge : to, far.ms, far.arc);
    const chaser = wall?.at ?? nearest(OUTFIELD, to);
    move(chaser, edge, 0, wall ? 1150 : Math.max(1200, runTime(chaser, to)));
    resultMs = isCaught ? 1500 : splash ? far.ms + SPLASH_MS : 1450;
    if (isCaught) {
      batter.outMs = 1500;
      marks.push({ atMs: 1500, isOut: true, at: edge });
      const scorer = runs > 0 && runners.find(({ from }) => from === 3);
      if (scorer) { // 捕ってから走り出す
        setRun(scorer, 1500, 1500 + BASE_MS);
        resultMs = 1500 + BASE_MS;
        throwTo(chaser, 4, 1500, resultMs + MARGIN_MS);
        marks.push({ atMs: resultMs, isOut: false, at: HOME });
      }
    }
  } else if (type === 'hit' || type === 'dive') {
    const { dive } = field; // 自操作式で飛びついたとき。from は、捕れなければなったはずの当たり
    const { extra } = field; // 欲張リ走塁（extra_base.js）。球の落ちる所は、走る前の当たりで決まる
    const chaseAt = dive ? null : extra?.at ?? field.chaseAt; // 球を追う外野手が、先に決まっているとき
    const isDouble = ['double', 'triple', 'homerun'].includes(dive?.from ?? extra?.from ?? kind); // 三塁打も、外野の奥まで飛ぶ
    const isRunning = traits.isOpen && isDouble && !dive && !extra && kind !== 'double'; // 柵がないので、どこまでも転がる
    const free = Object.entries(spots).filter(([name]) => name !== '捕');
    const isOffWall = field.offWall != null && isDouble && !dive; // 柵に当たって、跳ね返る
    const shot = isOffWall ? offWallSpot(field.offWall, r2, fenceAt, traits.offWall?.at) : hitSpot(isDouble, free, chaseAt ? OUTFIELD.map((at) => Number(at === chaseAt)) : isDouble ? by(traits.long) : weights, r2, GROUND_STYLES[field.ground]);
    const hole = field.ground === 'hole' ? HOLES[Number(shot.at[0] > HOME[0])] : null; // 埋めた穴で、急にはねる
    const land = insideFence(hole ? hopTo(hole, r2, r3) : shot.at);
    const reach = isRunning ? OPEN_ROLL[kind] : isDouble ? 1.05 : shot.roll ?? 1.18;
    const stopped = isOffWall ? (traits.offWall?.isStuck ? land : traits.offWall?.at ? [land[0] + (r3 - 0.5) * 34, land[1] + 13] : [0, 1].map((i) => land[i] + ((HOME[i] - land[i]) / distance(HOME, land)) * REBOUND)) : insideFence([HOME[0] + (land[0] - HOME[0]) * reach, HOME[1] + (land[1] - HOME[1]) * reach]);
    const stop = isRunning ? onScreen(stopped) : stopped;
    const outfielders = field.shift === 'five' ? ['左', '右'] : OUTFIELD;
    const chaser = chaseAt ?? nearest(outfielders, stop);
    const holeMs = 420;
    const landMs = hole ? holeMs + HOP.ms : dive ? (isDouble ? 1000 : 650) : shot.ms; // 飛びつく守備は、いつも同じ間合いにする
    const isStopped = dive?.result === 'stop';
    const rest = isStopped ? rollBy(land, HOME, STOP_ROLL) : stop; // 球が止まる所
    if (dive) {
      const far = distance(spots[chaser], land) || 1;
      move(chaser, [0, 1].map((i) => land[i] + ((spots[chaser][i] - land[i]) / far) * DIVE_REACH), 0, landMs);
      dives.push({ name: chaser, atMs: landMs, dx: land[0] - spots[chaser][0] });
    }
    if (hole) {
      quirk = { kind: 'hop', by: nearest(['一', '二', '三', '遊'].filter((name) => spots[name]), hole), at: hole, atMs: holeMs, side: land[0] >= hole[0] ? 1 : -1 };
      move(quirk.by, spots[quirk.by], 0, landMs);
      hit(hole, holeMs, 0, true);
      ball.push({ t0: holeMs, t1: landMs, from: hole, to: land, arc: HOP.arc });
    } else if (field.ground === 'sway') { // 船が揺れて、途中から曲がるゴロ
      quirk = swayOf(spots, land, landMs);
      hit(quirk.at, quirk.atMs, 0, true);
      ball.push({ t0: quirk.atMs, t1: landMs, from: quirk.at, to: land, arc: 0, isGround: true });
      move(quirk.by, spots[quirk.by], 0, landMs); // 正面で待っていた野手は、その場で立ちつくす
    } else if (field.ground === 'bough') { // 高い打球が枝に当たり（大写しは bough_view.js）、真下へ落ちる
      boughMs = landMs - BOUGH.dropMs;
      const at = [0, 1].map((i) => land[i] + (land[i] - HOME[i]) * 0.04);
      ball.push({ t0: 0, t1: boughMs, from: HOME, to: at, arc: 10, endHeight: BOUGH.height }, { t0: boughMs, t1: landMs, from: at, to: land, arc: 0, height: BOUGH.height });
    } else hit(land, landMs, dive ? (isDouble ? 22 : 9) : shot.arc, shot.isGround && !dive);
    if (['lost', 'dust'].includes(field.ground)) { // 見上げたまま、球を見失う
      markMiss(landMs - LOST_LEAD_MS, spots[chaser]);
      quirk = { kind: 'lost', by: chaser, at: land, atMs: landMs - 120, side: land[0] >= spots[chaser][0] ? 1 : -1, isFront: land[1] >= spots[chaser][1], isDusty: field.ground === 'dust' };
    }
    if (field.ground === 'ice') { // 氷の上で球が速くなり、追った内野手はすべって転ぶ
      const at = ICES.slice(0, 3).map(([x, y]) => alongTo(land, [x, y])).reduce((best, one) => (one.off < best.off ? one : best)).at;
      const by = nearest(['一', '二', '三', '遊'].filter((name) => spots[name]), at);
      const side = spots[by][0] >= at[0] ? 1 : -1; // 転ぶ野手は、球のどちら側にいるか
      quirk = { kind: 'slip', by, at, atMs: (landMs * distance(HOME, at)) / distance(HOME, land), side };
      move(by, [at[0] + side * 6, at[1]], 0, quirk.atMs);
    }
    if (isDouble && !dive && !isOffWall && traits.wall === 'sandbag' && distance(land, insideFence([land[0], -99])) < CRASH_NEAR) { // 柵ぎわまで追って、土嚢に突っこむ
      const by = nearest(outfielders, land);
      const side = land[0] >= spots[by][0] ? 1 : -1;
      quirk = { kind: 'crash', by, at: land, atMs: landMs - 330, side };
      move(by, insideFence([land[0] + side * 7, -99]), 0, quirk.atMs);
    }
    if (type === 'dive') {
      batter.outMs = landMs;
      marks.push({ atMs: landMs, isOut: true, at: land });
      throwTo(chaser, 2, landMs + DIVE_STAY_MS);
      ball.splice(1, 1, { ...ball[1], t0: landMs });
      resultMs = landMs;
    } else {
      const grabbedMs = Math.max(isRunning ? OPEN_GRAB_MS[kind] : 0, landMs + (dive ? DIVE_STAY_MS : isDouble ? 450 : 350), (dive ? landMs + DIVE_STAY_MS / 2 : 0) + runTime(chaser, rest));
      if (isRunning) { // 速く転がり出し、草にとられて、だんだん遅くなる
        const mid = [0, 1].map((i) => land[i] + (rest[i] - land[i]) * 0.62);
        const midMs = landMs + (grabbedMs - landMs) * 0.36;
        ball.push({ t0: landMs, t1: midMs, from: land, to: mid, arc: 0, isGround: true }, { t0: midMs, t1: grabbedMs, from: mid, to: rest, arc: 0, isGround: true });
      } else ball.push({ t0: landMs, t1: grabbedMs, from: land, to: rest, arc: 0, isGround: true });
      if (field.home?.kind === 'throw') askMs = Math.min(askMs, grabbedMs - 120); // 投げる前にきく
      move(chaser, rest, dive ? landMs + DIVE_STAY_MS / 2 : 0, grabbedMs);
      if (isOffWall && traits.offWall?.isStuck) { // 雪にうまった球。外野手が両手を上げて知らせ、試合が止まる。だれも投げない
        for (let ms = grabbedMs; ms < grabbedMs + 1200; ms += 150) catches.push({ name: chaser, atMs: ms, isHigh: true });
        marks.push({ atMs: arrivals.get(batter), isOut: false, at: BASES[2] });
        resultMs = Math.max(grabbedMs, arrivals.get(batter), lastScore());
      } else if (field.isCutHome) { // 本塁へ走った2塁の走者を、外野からの返球で刺す（曳光弾）
        const thrown = throwTo(chaser, 4, grabbedMs, arrivals.get(outRunner) - CUT_LEAD_MS, !field.home);
        outOn(outRunner, thrown, 4);
        resultMs = Math.max(thrown.atMs, lastScore());
      } else if (extra?.isGoing) { // 打者が、もう1つ先の塁をねらう。送球との競争
        askMs = BASE_MS * (extra.base - 1) * 0.94;
        const rival = arrivals.get(batter);
        const thrown = throwTo(chaser, extra.base, grabbedMs, rival + (extra.isSafe ? MARGIN_MS : -MARGIN_MS));
        if (extra.isSafe) marks.push({ atMs: rival, isOut: false, at: BASES[extra.base] });
        else outOn(batter, thrown, extra.base);
        resultMs = Math.max(extra.isSafe ? rival : thrown.atMs, lastScore());
      } else {
        if (extra) askMs = BASE_MS * (extra.base - 1) * 0.94;
        const scoring = runners.find(({ to }) => to === 4);
        const isPlayAtHome = Boolean(scoring) && scoring.from < 3 && !field.home?.isConceded;
        const base = isPlayAtHome ? 4 : Math.max(2, batter.to);
        const rival = isPlayAtHome ? lastScore() : batter.to >= 2 ? arrivals.get(batter) : 0;
        const thrown = throwTo(chaser, base, grabbedMs, rival + MARGIN_MS);
        if (rival) marks.push({ atMs: rival, isOut: false, at: BASES[base] });
        resultMs = runs > 0 ? lastScore() : isDouble ? thrown.atMs : grabbedMs;
      }
    }
  } else if (type === 'foul') { // 線の外へ上がった球を、追いかけて捕る（out_play.js）
    const { at: name, isWall } = field.foul;
    const [near, far] = FOUL_SPOTS[name][name === '捕' ? Number(r2 > 0.5) : 0];
    const to = isWall ? FOUL_WALLS[name] : [0, 1].map((i) => near[i] + (far[i] - near[i]) * r3);
    const caughtMs = isWall ? 1500 : 1450;
    hit(to, caughtMs, 38);
    move(name, to, 200, caughtMs - (isWall ? 320 : 90));
    batter.outMs = caughtMs;
    marks.push({ atMs: caughtMs, isOut: true, at: to });
    resultMs = caughtMs;
  } else if (type === 'fly' || type === 'popup') {
    const names = type === 'popup' ? ['三', '遊', '二', '一'] : field.shift === 'five' ? ['左', '右'] : OUTFIELD;
    const name = field.errorAt ?? names[Math.min(names.length - 1, Math.floor((type === 'popup' || names.length < 3 ? r2 : pick(weights, r2) / 3 + 0.01) * names.length))];
    const deep = field.fly ? (0.5 - field.fly.depth) * 22 - 2 : (((r3 * 7) % 1) - 0.6) * (type === 'popup' ? 10 : 18); // 深いフライほど、走者は返りやすい
    const isSlide = fine?.kind === 'slide'; // 前へ落ちそうな、低いフライ。グラブをはめた手の側へすべりこむ
    const to = fine?.kind === 'lost' ? [spots[name][0] + fine.side * 5, spots[name][1] + 3] : isSlide ? [spots[name][0] + (fine.isLeft ? -5 : 5), spots[name][1] + 13] : insideFence([spots[name][0] + (r3 - 0.5) * (type === 'popup' ? 14 : 24), spots[name][1] + deep]);
    const caughtMs = type === 'popup' ? 1350 : isSlide ? 1200 : 1500;
    hit(to, caughtMs, type === 'popup' ? 34 : isSlide ? 17 : 40);
    move(name, to, fine?.kind === 'lost' ? caughtMs - 240 : 150, caughtMs - (isSlide || fine?.kind === 'lost' ? 0 : 150));
    if (fine?.kind === 'lost') { // 見失って立ちつくし、落ちる寸前に手を伸ばす
      markMiss(caughtMs - LOST_LEAD_MS, spots[name]);
      quirk = { kind: 'lost', by: name, at: to, atMs: caughtMs - 120, side: fine.side, isFront: true, isDusty: fine.isDusty };
      show = { startMs: caughtMs - 120, skipMs: 110 };
    }
    if (isSlide) show = { startMs: caughtMs - FINE_LEAD_MS * 2, skipMs: FINE_LEAD_MS * 2 - 10 };
    if (field.infieldFly) { // 審判が宣告した時に、打者はアウトになる。落としても変わらない
      batter.outMs = CALL_MS;
      marks.push({ atMs: CALL_MS, isOut: true, isCall: true, at: [HOME[0] + 9, HOME[1] - 6] });
      if (field.infieldFly.isDropped) {
        markMiss(caughtMs, to);
        fumble(name, to, caughtMs);
      }
      resultMs = caughtMs;
    } else if (field.errorAt) {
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
    } else if (field.fly) {
      if (field.isCutHome) { // 返球が先に着く
        setRun(outRunner, caughtMs, caughtMs + BASE_MS);
        const thrown = throwTo(name, 4, caughtMs, caughtMs + BASE_MS - CUT_LEAD_MS, true);
        outOn(outRunner, thrown, 4);
        resultMs = thrown.atMs;
      } else throwTo(name, 4, caughtMs, caughtMs + BASE_MS); // 走者は止まった
    }
    if (field.fly) askMs = caughtMs - ASK_LEAD_MS;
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
      name = field.errorAt ?? (label === '三重殺' ? '三' : side[Math.floor(r3 * side.length)]);
      to = [spots[name][0] + (((r3 * 13) % 1) - 0.5) * 12, spots[name][1] + 1 + (((r3 * 29) % 1) - 0.5) * 5];
    }
    if (fine) to = fineSpot(fine.kind, spots[name]) ?? to;
    const turn = fine && turnOf(fine, spots[name]); // 球場のくせで、球の向きが変わる所
    if (turn) to = turn.to;
    const isStuck = (field.ground === 'mud' && !field.errorAt) || fine?.kind === 'stuck'; // ぬかるみにうまって、内野手の前で止まる
    if (isStuck) to = [0, 1].map((i) => HOME[i] + (spots[name][i] - HOME[i]) * 0.6);
    const reachedMs = turn ? turn.atMs + turn.ms : isStuck ? Math.max(1150, runTime(name, to)) : Math.max(isBunt ? 750 : fine ? FINE_REACH[fine.kind] ?? 640 : 640, runTime(name, to));
    if (turn) {
      quirk = { kind: fine.kind, by: name, at: turn.at, atMs: turn.atMs, side: fine.side }; // 船の傾きや球の跡も、安打になるときと同じに出す
      hit(turn.at, turn.atMs, 0, true);
      ball.push({ t0: turn.atMs, t1: reachedMs, from: turn.at, to, arc: turn.arc, isGround: !turn.arc });
    } else hit(to, isStuck ? MUD_MS : reachedMs, isPop ? 16 : 0, !isPop);
    if (isStuck) {
      ball.push({ t0: MUD_MS, t1: reachedMs, from: to, to, arc: 0, isGround: true });
      quirk = { kind: 'stuck', by: name, at: to, atMs: MUD_MS, side: 1 };
    }
    move(name, to, turn?.waitMs ?? 0, reachedMs);
    const grabbedMs = reachedMs;
    if (field.choice) askMs = grabbedMs - 40;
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
      const outRunners = runners.filter(({ isOut, from }) => isOut && from > 0);
      if (outRunners.length > 1) { // 三重殺。三塁手が自分で塁を踏み、二塁、一塁とわたす
        const stepMs = Math.max(grabbedMs + 120, grabbedMs + runTime(name, BASES[3]));
        move(name, BASES[3], grabbedMs, stepMs);
        ball.push({ t0: grabbedMs, t1: stepMs, holder: name });
        covering[3] = name;
        outOn(outRunners[0], { atMs: stepMs }, 3);
        last = throwTo(name, 2, stepMs);
        outOn(outRunners[1], last, 2);
        pivot = { from: name, at: last.name, startMs: Math.max(stepMs + 60, last.atMs - PIVOT_LEAD_MS) };
      } else if (outRunner) {
        last = throwTo(name, outRunner.from + 1, grabbedMs);
        outOn(outRunner, last, outRunner.from + 1);
        if (field.forced) pivot = { from: name, at: last.name, isHome: outRunner.from === 3, startMs: Math.max(grabbedMs + 60, last.atMs - PIVOT_LEAD_MS) };
      }
      if (outRunner && label === BROKEN_LABEL) { // 1塁へも投げるが、打者の足が先に着く
        last = throwTo(last.name, 1, last.atMs, arrivals.get(batter) + MARGIN_MS);
        marks.push({ atMs: arrivals.get(batter), isOut: false, at: BASES[1] });
      }
      const steppedMs = last.atMs;
      if (batter.isOut) {
        last = throwTo(last.name, 1, last.atMs);
        outOn(batter, last, 1);
      } else if (field.choice > 1 && !outRunner) { // 野選。前の走者をねらったが、間に合わない
        const aimed = runners.find(({ from }) => from === field.choice - 1);
        last = throwTo(name, field.choice, grabbedMs, arrivals.get(aimed) + MARGIN_MS);
        marks.push({ atMs: arrivals.get(aimed), isOut: false, at: BASES[field.choice] });
      } else if (!outRunner) {
        last = throwTo(name, 1, grabbedMs, arrivals.get(batter) + MARGIN_MS);
        marks.push({ atMs: arrivals.get(batter), isOut: false, at: BASES[1] });
      }
      resultMs = Math.max(last.atMs, lastScore());
      if (fine) { // 素手捕りと跳び投げは、投げるまで。トスは、受けた人が1塁へ投げるまでを、大写しで見せる
        const thrown = ball.find(({ thrower }) => thrower === (fine.mate ?? name));
        const startMs = turn ? turn.atMs : isStuck ? MUD_MS : grabbedMs - FINE_LEAD_MS; // くせの場面は、安打になるときと同じ所から始める
        show = { startMs, skipMs: thrown.t0 + 20 - startMs };
        pivot = null;
      }
      if (pivot) pivot = { ...pivot, first: last.name, skipMs: Math.max(0, (pivot.isHome ? steppedMs + GRAB_MS + 30 : last.atMs - 40) - pivot.startMs) }; // 本塁併殺の大写しは、捕手が投げるまで
    }
  }

  // 球を捕る瞬間。打球・送球・拾い直しの、受ける人
  for (const { t1, holder, thrower, from, arc = 0 } of ball) {
    if (holder || !from) continue;
    const next = ball.find((other) => other.t0 === t1 && (other.holder || other.thrower));
    const taker = next?.holder ?? next?.thrower ?? nearestAt(fielders, t1, ball.find((other) => other.t1 === t1 && other.from === from).to);
    if (taker) catches.push({ name: taker, atMs: t1, isHigh: !thrower && arc > HIGH_ARC, isThrown: Boolean(thrower) });
  }
  sendHelpers({ type, fielders, busy, covering, runners, ...landingOf(ball), endMs: resultMs, insideFence });

  const lastBallMs = ball[ball.length - 1].t1;
  const cut = field.isCutHome && !field.home ? ball.findLast(({ thrower }) => thrower) : null; // 曳光弾の返球。まっすぐ飛ぶ
  if (cut) cut.arc = 1;
  return {
    type, show, fielders, ball, marks, catches, dives, resultMs, splash, quirk, park: field.park,
    diveMs: dives[0]?.atMs ?? null,
    missMs: field.errorAt ? marks.find(({ isMiss }) => isMiss)?.atMs ?? null : quirk?.atMs ?? null, // 失策した時刻。笑いの場面（comic_view.js）をはさむ
    homeAskMs: askMs,
    pivot,
    callMs: field.infieldFly ? CALL_MS : null, // 内野飛球の宣告
    clashMs: show ? show.startMs : boughMs ? boughMs : pivot ? pivot.startMs : field.wall || field.foul?.isWall ? WALL_CLASH_MS : field.home?.isShown ? (field.home.isSafe ? arrivals.get(runners.find(({ from }) => from === (field.home.from ?? 2))) : (outRunner ?? batter).outMs) - CLASH_LEAD_MS : null, // 本塁の勝負（home_play.js）の大写しが始まる時刻
    cut: cut && { startMs: cut.t0, endMs: cut.t1, from: cut.from, to: cut.to },
    runners: runners.map((runner) => ({ ...runner, startMs: leaveMs.get(runner), endMs: arrivals.get(runner) })),
    endMs: Math.max(resultMs + AFTER_RESULT_MS + (kind === 'homerun' && type === 'homer' ? FAR_MS : 0), lastBallMs + 250),
  };
}

const FINE_LEAD_MS = 90; // 好守備の大写しは、捕る少し前から
const FINE_REACH = { bare: 950, jump: 780 }; // 捕るまでの、いちばん短い時間。素手捕りは、ゆるいゴロ
// 好守備で、捕る所。素手捕りは前へ走って、跳び投げは三遊間の深い所、トスは2塁のそば
const fineSpot = (kind, [x, y]) => ({ bare: [HOME[0] + (x - HOME[0]) * 0.66, HOME[1] + (y - HOME[1]) * 0.6], jump: [x - 7, y - 3], flip: [47, 42], back: [65, 42] })[kind];
// くせで球の向きが変わり、それでも捕る打球。at で曲がり（はね）、to で捕る
function turnOf({ kind, side }, spot) {
  const far = distance(HOME, spot);
  const [dx, dy] = [0, 1].map((i) => (spot[i] - HOME[i]) / far);
  if (kind === 'sway') return { at: [HOME[0] + dx * (far - SWAY_FRONT), HOME[1] + dy * (far - SWAY_FRONT)], atMs: 340, to: [spot[0] - dy * side * 8, spot[1] + dx * side * 8], ms: 330, arc: 0, waitMs: 340 };
  if (kind === 'hop') return { at: HOLES[side > 0 ? 0 : 1], atMs: 420, to: [spot[0] + side, spot[1]], ms: 360, arc: 9, waitMs: 420 };
  if (kind !== 'slip') return null;
  const at = ICES.map(([x, y]) => [x, y]).reduce((best, one) => (distance(one, spot) < distance(best, spot) ? one : best));
  return { at, atMs: 560, to: [at[0] + side * 5, at[1]], ms: 380, arc: 8, waitMs: 0 };
}
const SPLASH_MS = 800; // 海へ落ちた水しぶきを見せてから、結果の札を出す
const FAR_MS = 1300; // 本塁打は、飛距離（homer_far.js）を読む分だけ、長く見せる
const CALL_MS = 720; // 内野へ高く上がったのを見て、審判が宣告する時刻
// 邪飛の落ちる所。[始まり, 終わり] のあいだ。捕手は、本塁の左右どちらか
const FOUL_SPOTS = { 捕: [[[30, 88], [41, 92]], [[71, 92], [82, 88]]], 一: [[[95, 72], [104, 62]]], 三: [[[17, 72], [8, 62]]] };
const FOUL_WALLS = { 一: [109, 63], 三: [3, 63] };
const CLASH_LEAD_MS = 330;
const ASK_LEAD_MS = 120; // フライを捕る少し前に、走らせるかをきく
const PIVOT_LEAD_MS = 220; // 2塁へ球が届く、少し前から大写しにする
const WALL_CLASH_MS = 1180; // 外野手が柵に着いて、跳ぶ大写し（wall_view.js）に変わる時刻
const CUT_LEAD_MS = 260; // 本塁で刺すとき、走者が着くはずの時刻より、これだけ早く球が届く
const DIVE_REACH = 3; // 飛びつく人は、球の落ちる所の、これだけ手前まで来る
const DIVE_STAY_MS = 520; // 飛びついてから、起き上がるまで
const STOP_ROLL = 5; // 体で止めた球が、転がる長さ
const HIGH_ARC = 12; // これより高く上がった打球は、上へ手を伸ばして捕る
const nearestAt = (fielders, ms, at) => {
  const near = Object.entries(fielders).map(([name, keys]) => [name, distance(between(keys, ms).at, at)]).sort((a, b) => a[1] - b[1])[0];
  return near[1] < 4 ? near[0] : null;
};

// 球に関わらない人の役割。空いた塁に入る（ベースカバー）・中継に立つ・捕る人や送球先のうしろへ回る（バックアップ）。
// 見た目だけで、結果には関わらない
const HELP = { startMs: 180, speed: FIELDER_SPEED * 0.9, minMs: 260, gap: 6 };
const BEHIND = 9; // 捕る人の、これだけうしろへ回る
// 塁のうしろへ回る人と場所。内野への打球のとき
const BASE_BACKUPS = { 1: { 右: [96, 48], 捕: [76, 77] }, 2: { 中: [56, 26] }, 3: { 左: [19, 70], 投: [38, 62] }, 4: { 投: [56, 97] } };
function landingOf(ball) { // 打球の落ちる所と、止まる所
  const first = ball[1] && !ball[1].isGround && !ball[1].holder && !ball[1].thrower ? 1 : 0; // 穴ではねた球
  return { target: ball[first].to, stop: ball[first + 1]?.isGround ? ball[first + 1].to : ball[first].to };
}
function sendHelpers({ type, fielders, busy, covering, runners, target, stop, endMs, insideFence }) {
  const free = new Set(Object.keys(fielders).filter((name) => !busy.has(name)));
  const startOf = (name) => fielders[name][0].at;
  const endOf = (name) => fielders[name][fielders[name].length - 1].at;
  const go = (name, at, limit = Infinity) => {
    if (!free.has(name)) return;
    const from = startOf(name);
    const far = distance(from, at);
    if (far < 2) return;
    const share = Math.min(1, limit / far, ((Math.max(endMs, HELP.minMs + HELP.startMs) - HELP.startMs) * HELP.speed) / far);
    const to = [0, 1].map((i) => from[i] + (at[i] - from[i]) * share);
    if (Object.keys(fielders).some((other) => other !== name && distance(endOf(other), to) < HELP.gap)) return; // ほかの人とぶつかるなら、動かない
    free.delete(name);
    fielders[name].push({ t: HELP.startMs, at: from }, { t: HELP.startMs + (far * share) / HELP.speed, at: to });
  };
  if (type === 'homer') { // 見上げて、何歩か追う
    OUTFIELD.forEach((name) => go(name, target, 9));
    return;
  }
  const isToOutfield = target[1] < 34;
  const wanted = [...new Set([...runners.map(({ to }) => to), 1, 2, 3])].filter((base) => base < 4 && !covering[base]);
  for (const base of wanted) {
    const order = base === 2 ? [secondCover(target), ...COVERS[2]] : COVERS[base];
    const name = order.find((other) => free.has(other) && (isToOutfield || other !== '投') && other !== '中');
    if (name) go(name, BASES[base]);
  }
  const thrownTo = Object.keys(covering).map(Number);
  if (isToOutfield) {
    // となりの外野手が、捕る人のうしろへ。残った内野手が、中継の所へ
    const far = distance(stop, HOME) || 1;
    const behind = insideFence([0, 1].map((i) => stop[i] + ((stop[i] - HOME[i]) / far) * BEHIND));
    const [helper, ...others] = OUTFIELD.filter((name) => free.has(name)).sort((a, b) => distance(startOf(a), behind) - distance(startOf(b), behind));
    if (helper) go(helper, behind);
    others.forEach((name) => go(name, target, 13));
    const side = stop[0] < HOME[0] - 12 ? '左' : stop[0] > HOME[0] + 12 ? '右' : '中';
    const relay = RELAYS[side].find((name) => free.has(name));
    if (relay) go(relay, [0, 1].map((i) => stop[i] + (BASES[2][i] - stop[i]) * 0.55));
    go('投', BASE_BACKUPS[thrownTo.includes(4) ? 4 : 3].投);
  } else {
    for (const base of thrownTo) Object.entries(BASE_BACKUPS[base]).forEach(([name, at]) => {
      if (name !== '捕' || !runners.some(({ from }) => from > 1)) go(name, at); // 本塁へ来る走者がいれば、捕手は残る
    });
    OUTFIELD.forEach((name) => go(name, target, 8));
  }
  ['三', '遊', '二', '一'].forEach((name) => go(name, target, 5));
}

const soften = (q) => q * 0.55 + q * q * (3 - 2 * q) * 0.45; // 走り出しと止まりぎわを、ゆっくりにする
function between(keys, ms) {
  const next = keys.findIndex(({ t }) => t > ms);
  if (next <= 0) return { at: keys[next === 0 ? 0 : keys.length - 1].at, dx: 0, isMoving: false };
  const [a, b] = [keys[next - 1], keys[next]];
  const q = soften((ms - a.t) / (b.t - a.t));
  const [dx, dy] = [b.at[0] - a.at[0], b.at[1] - a.at[1]];
  return { at: [a.at[0] + dx * q, a.at[1] + dy * q], dx, dy, isMoving: distance(a.at, b.at) > 0.5 };
}

const OUT_STAY_MS = 500; // アウトになった走者が消えるまで
const SLIDE = { beforeMs: 300, afterMs: 260, nearMs: 520 }; // すべりこむ時間と、「きわどい」とみなす判定との差
const BULGE = 3.2; // 塁を回るとき、外へふくらむ量
const OVERRUN = { far: 9, outMs: 330, backMs: 900 }; // 1塁を駆け抜けて、歩いて戻る
const LEAD = { far: 3.2, outMs: 500, backMs: 450 }; // 進まない走者も、塁を少し離れて打球を見る

// 塁を回る道。次の塁へ続けて走るときだけ、外へふくらむ
function pathAt(from, to, passed) {
  const leg = Math.min(3, Math.floor(passed));
  const share = passed - leg;
  const [a, b] = [BASES[leg], BASES[leg + 1]];
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const isTurning = (share > 0.5 && leg + 1 < to) || (share <= 0.5 && leg > from);
  const swell = isTurning ? Math.sin(Math.PI * share) * BULGE : 0;
  const far = Math.hypot(dx, dy);
  return { at: [a[0] + dx * share - (dy / far) * swell, a[1] + dy * share + (dx / far) * swell], dx, dy };
}

function runnerAt({ from, to, startMs, endMs, outMs, isBack }, ms, marks, resultMs) {
  if (outMs !== undefined && ms > outMs + OUT_STAY_MS) return null;
  if (to === 4 && outMs === undefined && ms > endMs + 200) return null; // 生還
  const q = Math.min(1, Math.max(0, (ms - startMs) / Math.max(1, endMs - startMs)));
  if (isBack) { // 塁を離れて、戻る
    const away = q < 0.45 ? q : 0.45 * (1 - (q - 0.45) / 0.55);
    const [a, b] = [BASES[from], BASES[from + 1]];
    return { at: [a[0] + (b[0] - a[0]) * away, a[1] + (b[1] - a[1]) * away], dx: (b[0] - a[0]) * (q < 0.45 ? 1 : -1), isMoving: q < 1 };
  }
  if (from === to) { // 進まない走者
    const lead = Math.max(0, Math.min(1, ms / LEAD.outMs, (resultMs - ms) / LEAD.backMs));
    const [a, b] = [BASES[from], BASES[from + 1] ?? HOME];
    const far = distance(a, b);
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const isComing = ms > resultMs - LEAD.backMs;
    return { at: [a[0] + (dx / far) * LEAD.far * lead, a[1] + (dy / far) * LEAD.far * lead], dx: isComing ? -dx : dx, dy: isComing ? -dy : dy, isMoving: lead > 0 && lead < 1 };
  }
  const path = pathAt(from, to, from + (to - from) * q);
  const sinceMs = ms - endMs;
  if (to === 1 && sinceMs > 0) { // 駆け抜ける
    const far = distance(HOME, BASES[1]);
    const isComing = sinceMs > OVERRUN.outMs;
    const over = isComing ? Math.max(0, 1 - (sinceMs - OVERRUN.outMs) / OVERRUN.backMs) : sinceMs / OVERRUN.outMs;
    const at = BASES[1].map((value, i) => value + ((BASES[1][i] - HOME[i]) / far) * OVERRUN.far * over);
    return { at, dx: isComing ? -1 : 1, dy: isComing ? 1 : -1, isMoving: over > 0 };
  }
  const isClose = to > 1 && marks.some(({ at, atMs }) => at === BASES[to] && Math.abs(atMs - endMs) < SLIDE.nearMs);
  const isSliding = isClose && sinceMs > -SLIDE.beforeMs && sinceMs < SLIDE.afterMs;
  return { ...path, isMoving: q > 0 && q < 1, isSliding, slideMs: isSliding ? sinceMs + SLIDE.beforeMs : -1 };
}

const DIVE_LEAD_MS = 130;
const THROW_POSE_MS = 220;
const READY_MS = 420; // 打った瞬間は、腰を落として構えている
const REACH_MS = 380; // フライを、手を伸ばして待つ
const CATCH_MS = 130;

// ある時刻の、全員と球の位置
export function fieldPose(plan, ms) {
  const flying = plan.ball.find(({ t1 }) => ms < t1) ?? null;
  const people = Object.entries(plan.fielders).map(([name, keys]) => {
    const state = between(keys, ms);
    state.at = keepInside(plan.park, state.at); // 柵の出っぱりを、よけて走る
    const thrown = plan.ball.find(({ thrower, t0 }) => thrower === name && ms >= t0 - 60 && ms < t0 + THROW_POSE_MS);
    if (thrown) state.dx = thrown.to[0] - thrown.from[0]; // 投げる先を向く
    const caught = plan.catches.find((one) => one.name === name && ms >= one.atMs - (one.isHigh ? REACH_MS : CATCH_MS) && ms < one.atMs + CATCH_MS);
    const dive = plan.dives.find((one) => one.name === name && ms >= one.atMs - DIVE_LEAD_MS && ms < one.atMs + DIVE_STAY_MS * 0.75);
    if (dive) return { name, isFielder: true, ...state, dx: dive.dx, isSliding: true, slideMs: ms - dive.atMs + DIVE_LEAD_MS };
    return { name, isFielder: true, isThrowing: Boolean(thrown), isReady: ms < READY_MS && !state.isMoving, catching: caught ? (caught.isHigh || caught.isThrown ? 'high' : 'low') : null, ...state };
  });
  const last = plan.ball[plan.ball.length - 1];
  let ball;
  if (flying?.holder) ball = { at: people.find(({ name }) => name === flying.holder).at, height: 5 };
  else {
    const { from, to, t0, t1, arc = 0, isGround, height = 0, endHeight = 0 } = flying ?? { ...last, from: last.to ?? people.find(({ name }) => name === last.holder).at, to: last.to ?? people.find(({ name }) => name === last.holder).at };
    const q = flying ? Math.max(0, (ms - t0) / (t1 - t0)) : 1;
    const bounce = isGround ? Math.abs(Math.sin(q * Math.PI * 3)) * 4 * (1 - q) : 0;
    ball = { at: [from[0] + (to[0] - from[0]) * q, from[1] + (to[1] - from[1]) * q], height: arc * 4 * q * (1 - q) + height * (1 - q * q) + endHeight * Math.sin(q * Math.PI / 2) + bounce + (flying ? 0 : 4) };
  }
  const runners = plan.runners.map((runner) => runnerAt(runner, ms, plan.marks, plan.resultMs)).filter(Boolean);
  const marks = plan.marks.filter(({ atMs }) => ms >= atMs && ms < atMs + 800).map((mark) => ({ ...mark, sinceMs: ms - mark.atMs }));
  return { people, runners, ball, marks, ms };
}
