// 手引書の動く絵。試合と同じ絵を使い、決まった動きをくり返す
import { idlePose, MITT_SPOTS, pitchPose, playPose, TIMING } from './duel_motion.js';
import { composeDuel } from './duel_view.js';
import { composeField } from './fielding_view.js';
import { composeHuddle, HUDDLE_MS } from './huddle_view.js';
import { composeLoose } from './loose_view.js';
import { createPlayTimeline } from './match_scene.js';
import { fitOfSpot } from './pitch_plan.js';
import { lookOf } from './player_looks.js';
import { renderParkCard } from './ui_park.js';
import { PARK_TEAMS } from './park_traits.js';
import { renderWeatherTag } from './ui_weather.js';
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

// 外野の前に落ちそうな打球へ、飛びつく
const DIVE = { slowMs: 1000, restMs: 1300 };
const EMPTY = [false, false, false];
const CAUGHT = {
  kind: 'out', label: '好捕', isOwnBatting: false, runs: 0, pitches: [], forms: FORMS,
  field: { shift: 'normal', tendency: 'normal', trajectory: 2, before: EMPTY, after: EMPTY, outsBefore: 0, outs: 1, outAt: null, roll: [0.8, 0.5, 0.5], dive: { result: 'catch', from: 'single' } },
};
let divePlan = null; // 初めて開いたときに作る
const diveFigure = {
  durationMs: DIVE.slowMs + DIVE.restMs,
  crop: { x: 25, y: 20, w: 240, h: 160 },
  compose(ms) {
    divePlan ??= createPlayTimeline(CAUGHT).plan;
    const left = 1 - ms / DIVE.slowMs;
    const isBefore = left > 0;
    const ring = { at: divePlan.ball[0].to, size: RING.size, outer: RING.size + Math.max(0, left) * RING.spread, color: left * DIVE.slowMs < RING.nowMs * 2 ? 'now' : 'wait' };
    return composeField({ plan: divePlan, isOwnBatting: false, ms: isBefore ? divePlan.diveMs * Math.min(0.995, 1 - left) : divePlan.diveMs + ms - DIVE.slowMs, ...(isBefore && { ring }) }, WIDTH, TEAM);
  },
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

export const FIGURES = {
  huddle: huddleFigure, block: catcherFigure('block', 2100), wild: catcherFigure('low', 2900),
  swing: pitchFigure(false), ball: pitchFigure(true), pitch: throwFigure, dive: diveFigure,
};

// 動かない図。投げる画面と同じ九マスと、しるしを止める棒
const MARKS = { good: '◎', bad: '△', plain: '' };
const spotsOf = (ball) => Array.from({ length: 9 }, (_, cell) => `<span>${MARKS[fitOfSpot(ball, cell)]}</span>`).join('');
// 風の札の見本。外野が北の球場で、南・北・西の風
const WINDS = [{ sky: 'clear', from: 8, speed: 7 }, { sky: 'cloud', from: 0, speed: 5 }, { sky: 'rain', from: 12, speed: 3 }];
export const PICTURES = {
  winds: `<div class="hb-winds">${[['追い風', '本塁打が増える'], ['向かい風', '本塁打が減る'], ['横風', 'ほぼ変わらない']].map(([name, note], i) => `<div>${renderWeatherTag({ ...WINDS[i], facing: 0 })}<b>${name}</b><small>${note}</small></div>`).join('')}</div>`,
  parks: `<ul class="hb-parks">${PARK_LIST.map(({ name, gloss, note }) => `<li><b>${name}</b><small>${gloss}</small><span>${note}</span></li>`).join('')}</ul>`,
  grounds: `<div class="hb-grounds">${PARK_TEAMS.map((team) => `<div><small>${team}</small>${renderParkCard(team)}</div>`).join('')}</div>`,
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
