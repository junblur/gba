// 手引書の動く絵。試合と同じ絵を使い、決まった動きをくり返す
import { BULLPEN_MS, composeBullpen } from './bullpen_view.js';
import { composeHomePlay, HOME_MS } from './home_play.js';
import { composeHomeSteal, homeStealMsOf } from './home_steal_view.js';
import { composeSilence, SILENCE_MS } from './record_watch_view.js';
import { sitWord } from './sit_on.js';
import { idlePose, MITT_SPOTS, pitchPose, playPose, TIMING } from './duel_motion.js';
import { composeDive } from './dive_view.js';
import { composeDouble as composeSteals, doubleMs } from './double_view.js';
import { composeDouble as composeForce, HOME_PIVOT_MS } from './dp_view.js';
import { composeDuel } from './duel_view.js';
import { planField } from './fielding.js';
import { composeFoe } from './foe_double_view.js';
import { composeHidden, hiddenMs } from './hidden_view.js';
import { composeField } from './fielding_view.js';
import { composeHuddle, HUDDLE_MS } from './huddle_view.js';
import { composeLoose } from './loose_view.js';
import { composePickoff, PICKOFF_MS } from './pickoff_view.js';
import { fitOfSpot } from './pitch_plan.js';
import { lookOf } from './player_looks.js';
import { composeRundown } from './rundown_view.js';
import { renderParkCard } from './ui_park.js';
import { EXTRA_MATCHES } from './extra_matches.js';
import { OPEN_HOMES, PARK_TEAMS } from './park_traits.js';
import { rivalTeam } from './rivals.js';
import { renderWeatherTag } from './ui_weather.js';
import { composeWall, wallMs } from './wall_view.js';
import { PARK_LIST } from './weather.js';
import { arrivalOf, manualSwing, poseTime, SWING_LEAD_MS } from './manual_view.js';

const WIDTH = 290;
const TEAM = '第二遊撃隊';
const FLIGHT_MS = 900;
const WAIT_MS = 500; // 投手が動き始めるまで
const AFTER_MS = 900; // 終わってから、くり返すまで
const RING = { size: 9, spread: 50, nowMs: 60, seen: 0.4 };
const FORMS = { batter: { stance: 'square', method: 'normal', swing: 'normal', isLeft: false }, pitcher: { arm: 'over', isLeft: false } };
const BALL_SPOT = MITT_SPOTS.ball[0];

// 投手が投げ、打者が打つか見送る。skipMs は、間の長い所を飛ばす分
function pitchFigure(isBall) {
  const skipMs = 900 - WAIT_MS;
  const arriveMs = arrivalOf(FLIGHT_MS);
  const pressMs = arriveMs - SWING_LEAD_MS;
  return {
    durationMs: arriveMs - skipMs + AFTER_MS,
    crop: { x: 45, y: 62, w: 210, h: 118 },
    compose(clockMs) {
      const ms = clockMs + skipMs;
      const at = poseTime(ms, FLIGHT_MS);
      if (at <= 0) return composeDuel(idlePose(true, 9000, FORMS), WIDTH, TEAM);
      const sinceMs = ms - arriveMs;
      const pose = isBall
        ? pitchPose({ call: 'ball', spot: 0 }, true, sinceMs > 0 ? TIMING.contact + sinceMs : at, null, FORMS)
        : playPose({ kind: 'single', isOwnBatting: true, runs: 0, forms: FORMS }, sinceMs > 0 ? TIMING.contact + sinceMs : Math.min(at, TIMING.contact - 1));
      const flown = Math.max(0, 1 + sinceMs / FLIGHT_MS);
      if (isBall && sinceMs <= 0) { const q = Math.min(1, flown / RING.seen); pose.mitt = { x: BALL_SPOT.x * q, y: BALL_SPOT.y * q }; }
      if (sinceMs <= 0) pose.batter = { ...pose.batter, face: 'base', form: manualSwing(at, isBall || ms < pressMs ? null : ms - pressMs, FORMS.batter) };
      const left = (pressMs - ms) / FLIGHT_MS;
      if (left < 1 && (isBall ? sinceMs < 0 : ms < pressMs + RING.nowMs)) {
        pose.ring = { size: RING.size, outer: RING.size + Math.max(0, left) * RING.spread, color: isBall && flown >= RING.seen ? 'ball' : Math.abs(pressMs - ms) < RING.nowMs ? 'now' : 'wait' };
      }
      return composeDuel(pose, WIDTH, TEAM);
    },
  };
}

// 自軍の投手が投げ、三振を取る。zone は、投げる場所の九マス
const LOW_OUTSIDE = 6;
const AIM_MS = 1300; // 投げる前に、場所を見せる時間
const THROW = { kind: 'strikeout', isOwnBatting: false, runs: 0, forms: FORMS };
const throwFigure = {
  durationMs: AIM_MS + TIMING.end + 500,
  crop: { x: 45, y: 62, w: 210, h: 138 },
  compose: (ms) => composeDuel(ms < AIM_MS ? { ...idlePose(false, 9000 + ms, FORMS), zone: { aim: LOW_OUTSIDE } } : playPose(THROW, Math.min(TIMING.end, ms - AIM_MS)), WIDTH, TEAM),
};

// きわどい打球へ飛びつく（dive_view.js）
const DIVE = { slowMs: 1500, restMs: 900 };
const diveFigure = {
  durationMs: DIVE.slowMs + DIVE.restMs, crop: { x: 0, y: 0, w: 290, h: 200 },
  compose(ms) {
    const q = Math.min(1, ms / DIVE.slowMs);
    const ring = q < 1 ? { size: 22, outer: 22 + (1 - q) * 80, color: q > 0.96 ? 'now' : 'wait' } : null;
    return composeDive({ look: 'own', enemyTeam: TEAM, q, ms, ring, ...(q < 1 ? {} : { result: 'catch', sinceMs: ms - DIVE.slowMs }) }, WIDTH);
  },
};

// 試合の大写しを、そのまま見せる。場面ごとに絵の大きさが違うので、下の真ん中を同じ形に切り取って、大きさをそろえる
const CLOSE = { w: 230, h: 154 };
function fitted({ w, h, data }, size) {
  const wide = Math.min(w, Math.floor((h * size.w) / size.h));
  const rate = wide / size.w;
  const [left, top] = [(w - wide) >> 1, h - Math.floor(size.h * rate)];
  const [from, to] = [new Uint32Array(data.buffer, data.byteOffset, w * h), new Uint32Array(size.w * size.h)];
  for (let y = 0; y < size.h; y++) for (let x = 0; x < size.w; x++) to[y * size.w + x] = from[(top + Math.floor(y * rate)) * w + left + Math.floor(x * rate)];
  return { ...size, data: new Uint8ClampedArray(to.buffer) };
}
const TALL = { w: 230, h: 200 }; // 上下に分けて見せる場面
const closeFigure = (durationMs, compose, size = CLOSE) => ({ durationMs, width: size.w, height: size.h, crop: { x: 0, y: 0, ...size }, compose: (ms) => fitted(compose(ms), size) });

const [PITCHER, FIRST_MAN, CATCHER_LOOK] = ['unique_pitcher', 'gaspar', 'kuroda'];
const OWN_CAST = Object.fromEntries([...'投捕一二三遊左中右'].map((at) => [at, { look: at === '捕' ? CATCHER_LOOK : at === '一' ? FIRST_MAN : 'own' }]));
const RUNDOWN_CAST = { chaser: { look: 'own' }, receiver: { look: FIRST_MAN }, runner: { rivalFace: 1 } };
const RUNDOWN_TURNS = [{ phase: 'ask', side: -1, turn: 0, seen: 'cut', play: null }, { phase: 'turn', side: -1, turn: 0, seen: 'cut', play: { defense: 'chase', runner: 'cut', result: 'out' } }];
const rundownFigure = closeFigure(3000, (ms) => composeRundown({ from: 0, isOwnBatting: false, cast: RUNDOWN_CAST, enemyTeam: TEAM }, RUNDOWN_TURNS[Number(ms >= 1300)], ms >= 1300 ? ms - 1300 : ms));

const STEAL = { kind: 'race', isSecondSafe: true, isHomeSafe: true, firstLook: 'own', thirdLook: FIRST_MAN, catcherFace: 0, coverFace: 2, enemyTeam: TEAM };
const FOE_SCENE = { firstFace: 1, thirdFace: 2, catcherLook: CATCHER_LOOK, coverLook: 'own', enemyTeam: TEAM };
const FOE_PHASES = [['start', 1200], ['catch', 1000], ['ask', 1700]]; // 走り出し・捕手が構える・三塁の走者を見る
const foeFigure = closeFigure(FOE_PHASES.reduce((sum, [, ms]) => sum + ms, 0), (ms) => {
  let since = ms;
  const [phase] = FOE_PHASES.find(([, length]) => (since -= length) < 0);
  return composeFoe(FOE_SCENE, { phase, seen: 'go' }, since + FOE_PHASES.find(([name]) => name === phase)[1]);
});

// 上から見た、内野飛球
const FLY = {
  kind: 'out', label: '内野飛球', isOwnBatting: false, runs: 0,
  field: { park: TEAM, shift: 'normal', tendency: 'normal', trajectory: 2, before: [true, true, false], after: [true, true, false], outsBefore: 0, outs: 1, outAt: null, roll: [0.5, 0.4, 0.5], infieldFly: { isDropped: true } },
};
let flyPlan = null; // 初めて開いたときに作る
const flyFigure = {
  durationMs: 2900, crop: { x: 25, y: 40, w: 240, h: 160 },
  compose: (ms) => composeField({ plan: (flyPlan ??= planField(FLY)), isOwnBatting: false, ms }, WIDTH, TEAM),
};

// 円陣と、捕手の動き。試合の場面（huddle_view.js・loose_view.js）をそのまま使う。width は、その場面の絵の幅
const HUDDLE_LOOKS = ['hero', 'kuroda', 'gaspar', 'unique_shortstop', 'hirata'].map(lookOf);
const huddleFigure = {
  durationMs: HUDDLE_MS - 1200, width: 210, crop: { x: 0, y: 62, w: 210, h: 118 },
  compose: (ms) => composeHuddle({ looks: HUDDLE_LOOKS, enemyTeam: TEAM }, ms),
};
const catcherFigure = (style, durationMs) => ({
  durationMs, width: 230, crop: { x: 10, y: 62, w: 210, h: 118 },
  compose: (ms) => composeLoose({ style, course: 'inner', isOwnBatting: false, forms: FORMS, ids: { ownLook: 'unique_pitcher', catcherLook: 'kuroda' }, enemyTeam: TEAM }, ms + 500),
});

// 欲張り走塁と返球の選択は本塁の勝負、本盗・肩慣ラシ・ベンチの沈黙は、試合の場面をそのまま見せる
const HOME_STEAL_SCENE = { isSafe: true, name: '', thirdLook: FIRST_MAN, batterLook: 'own', pitcher: { arm: 'over', isLeft: false }, catcherFace: 0, isLeftBatter: false, enemyTeam: TEAM };
const LAST_LOOK_MS = 500; // 終わりの姿を見せてから、くり返す
const WARM_FROM_MS = 900; // 走る場面の、終わりのほうから見せる

export const FIGURES = {
  extra: closeFigure(HOME_MS - LAST_LOOK_MS, (ms) => composeHomePlay({ runnerLook: 'own', rivalFace: 2, isSafe: true, isBag: true, enemyTeam: TEAM }, ms)),
  throwhome: closeFigure(HOME_MS - LAST_LOOK_MS, (ms) => composeHomePlay({ catcherLook: CATCHER_LOOK, rivalFace: 1, isSafe: false, enemyTeam: TEAM }, ms)),
  homesteal: closeFigure(homeStealMsOf(HOME_STEAL_SCENE) - LAST_LOOK_MS, (ms) => composeHomeSteal(HOME_STEAL_SCENE, ms)),
  bullpen: closeFigure(BULLPEN_MS - WARM_FROM_MS, (ms) => composeBullpen({ look: PITCHER, isLeft: false, enemyTeam: TEAM }, ms + WARM_FROM_MS)),
  hush: closeFigure(SILENCE_MS, (ms) => composeSilence({ look: PITCHER, mates: HUDDLE_LOOKS.slice(0, 3) }, ms)),
  huddle: huddleFigure, block: catcherFigure('block', 2100), wild: catcherFigure('low', 2900),
  pickoff: closeFigure(PICKOFF_MS - 600, (ms) => composePickoff({ kind: 'out', base: 0, isLeft: false, isOwnBatting: false, pitcherLook: PITCHER, coverLook: FIRST_MAN, runnerFace: 1, enemyTeam: TEAM }, ms)),
  hidden: closeFigure(hiddenMs({ kind: 'out' }) - 700, (ms) => composeHidden({ kind: 'out', base: 0, coverLook: FIRST_MAN, pitcherLook: PITCHER, runnerFace: 1, enemyTeam: TEAM }, ms)),
  rundown: rundownFigure, double: closeFigure(doubleMs(STEAL) - 900, (ms) => composeSteals(STEAL, ms), TALL), foe: foeFigure, fly: flyFigure,
  foul: closeFigure(wallMs({ result: 'catch' }), (ms) => composeWall({ at: '一', look: FIRST_MAN, result: 'catch', isFoul: true, enemyTeam: TEAM }, ms)),
  homedp: closeFigure(HOME_PIVOT_MS + 300, (ms) => composeForce({ isHome: true, from: '投', at: '捕', first: '一', cast: { ...OWN_CAST, runner: { rivalFace: 1 }, batter: { rivalFace: 2 } }, enemyTeam: TEAM }, Math.min(ms, HOME_PIVOT_MS - 1))),
  swing: pitchFigure(false), ball: pitchFigure(true), pitch: throwFigure, dive: diveFigure,
};

// 動かない図。投げる画面と同じ九マスと、しるしを止める棒
const MARKS = { good: '◎', bad: '△', plain: '' };
const spotsOf = (ball) => Array.from({ length: 9 }, (_, cell) => `<span>${MARKS[fitOfSpot(ball, cell)]}</span>`).join('');
// 風の札の見本。外野が北の球場で、南・北・西の風
const WINDS = [{ sky: 'clear', from: 8, speed: 7 }, { sky: 'cloud', from: 0, speed: 5 }, { sky: 'rain', from: 12, speed: 3 }];
export const PICTURES = {
  sit: `<div class="hb-sit">${[['直球が来た', true], ['変化球が来た', false]].map(([ball, isRight]) => `<div><small>直球を待つ</small><span>${ball}</span><b class="${isRight ? 'is-right' : ''}">${sitWord({ kind: 'fast', isRight, isOwn: true })[0]}</b></div>`).join('')}</div>`,
  winds: `<div class="hb-winds">${[['追い風', '本塁打が増える'], ['向かい風', '本塁打が減る'], ['横風', 'ほぼ変わらない']].map(([name, note], i) => `<div>${renderWeatherTag({ ...WINDS[i], facing: 0 })}<b>${name}</b><small>${note}</small></div>`).join('')}</div>`,
  parks: `<ul class="hb-parks">${PARK_LIST.map(({ name, gloss, note }) => `<li><b>${name}</b><small>${gloss}</small><span>${note}</span></li>`).join('')}</ul>`,
  grounds: `<div class="hb-grounds">${[...PARK_TEAMS, ...OPEN_HOMES].filter((team) => rivalTeam(team).name === team && !EXTRA_MATCHES.some(({ enemyTeam }) => enemyTeam === team)).map((team) => `<div><small>${team}</small>${renderParkCard(team)}</div>`).join('')}</div>`,
  spots: `<div class="hb-spots">${[['直球', null], ['落ちる球', 'フォーク'], ['横に曲がる球', 'スライダー']].map(([name, ball]) => `<div><b>${name}</b><div>${spotsOf(ball)}</div></div>`).join('')}</div><p class="hb-sides">右打ちの打者のとき　←外角　内角→</p>`,
};

// canvas に、figure の動きをくり返し描く。戻り値は止める関数
export function startFigure(canvas, figure) {
  const { x, y, w, h } = figure.crop;
  const { width = WIDTH } = figure;
  Object.assign(canvas, { width: w, height: h });
  const context = canvas.getContext('2d');
  let frameId = null;
  const paint = (now) => {
    const { data } = figure.compose(now % figure.durationMs);
    context.putImageData(new ImageData(data, width, data.length / 4 / width), -x, -y);
    frameId = requestAnimationFrame(paint);
  };
  frameId = requestAnimationFrame(paint);
  return () => cancelAnimationFrame(frameId);
}
