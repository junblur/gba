// 本盗の場面。三塁の走者が走り出し、投手があわてて本塁へ投げ、滑りこみの判定になる。決まりは home_steal.js と foe_home.js（敵の本盗）。試合の計算には影響しない
import { showBaseTag } from './base_ground.js';
import { takeForm } from './batting_form.js';
import { createCallPaper } from './call_paper.js';
import { drawPerson } from './cheer.js';
import { composeDuel, penOf, VIEW_H } from './duel_view.js';
import { composeHomePlay } from './home_play.js';
import { RELEASE_MS, throwForm } from './pitching_form.js';
import { composePickoff } from './pickoff_view.js';
import { composeStart, START_CUES, START_MS } from './steal_start.js';
import { cut, ZOOM } from './steal_view.js';

const W = 230;
const DUEL_W = 290;
const THROW = { fromMs: 430, ms: 1060, flyMs: 330 }; // 投げる場面。fromMs は、投球の動きの途中から見せる時刻、flyMs は球が本塁に着くまで
const SLIDE = { skip: 200, call: 1750, stay: 700 }; // 滑りこみの場面の、とばす始まり・判定・判定のあと
const LAST_MS = 1500; // 紙と一行を読む時間
const PICK_MS = 1100; // 三塁へ投げる場面
const PHASES = [['start', START_MS], ['throw', THROW.ms], ['home', SLIDE.call - SLIDE.skip + SLIDE.stay]];
const TAGS = { start: '三塁', throw: '本塁', home: '本塁', pick: '三塁' };
const CALL_MS = START_MS + THROW.ms + SLIDE.call - SLIDE.skip;
export const HOME_STEAL_MS = CALL_MS + LAST_MS;
// 敵の本盗は、もう走者を見たあとなので、投げる所から。isBack は走者が戻ったとき、isThird は三塁へ投げて、そのすきに返られたとき
const phasesOf = ({ isFoe, isBack, isThird }) => (!isFoe ? PHASES : isBack ? [PHASES[1]] : isThird ? [['pick', PICK_MS], PHASES[2]] : PHASES.slice(1));
const callMsOf = (scene) => {
  const phases = phasesOf(scene);
  return scene.isBack ? THROW.ms : phases.slice(0, -1).reduce((sum, [, length]) => sum + length, 0) + SLIDE.call - SLIDE.skip;
};
export const homeStealMsOf = (scene) => callMsOf(scene) + LAST_MS;
const foeCues = (scene) => {
  const callMs = callMsOf(scene);
  const release = ['swing', 0.8, scene.isThird ? 850 : RELEASE_MS - THROW.fromMs];
  if (scene.isBack) return [release, ['mitt', 1, RELEASE_MS - THROW.fromMs + THROW.flyMs]];
  const slideMs = callMs - SLIDE.call;
  return [['dash', 0.9, 80], release, ['mitt', scene.isThird ? 0 : 1, slideMs + 900], ['heart', 1, slideMs + 1080], [scene.isSafe ? 'strikeout' : 'outcall', scene.isSafe ? 0.5 : 0.8, callMs], [scene.isSafe ? 'groan' : 'bigcheer', 0.8, callMs + 200]].filter(([, volume]) => volume).sort(([, , a], [, , b]) => a - b);
};
export const homeStealCues = (scene) => (scene.isFoe ? foeCues(scene) : ownCues(scene));
const ownCues = ({ isSafe }) => [
  ['heart', 0.9, 60], ...START_CUES, ['dash', 0.9, START_MS + 80], ['swing', 0.8, START_MS + RELEASE_MS - THROW.fromMs], ['dash', 0.9, START_MS + 560],
  ['mitt', 1, START_MS + THROW.ms + 900 - SLIDE.skip], ['heart', 1, START_MS + THROW.ms + 1080 - SLIDE.skip], [isSafe ? 'strikeout' : 'outcall', isSafe ? 0.5 : 0.8, CALL_MS], [isSafe ? 'bigcheer' : 'groan', 0.8, CALL_MS + 200],
];

const mix = (a, b, q) => a + (b - a) * q;
const clamp01 = (q) => Math.min(1, Math.max(0, q));

// 投手が投げ、画面の右（三塁のほう）から走者が来る。打者は、じゃまにならないよう引く
function composeThrow({ isFoe, isBack, thirdLook, runnerFace, batterLook, batterFace, pitcher, catcherLook, catcherFace, isLeftBatter, enemyTeam }, ms) {
  const at = ms + THROW.fromMs;
  const back = clamp01((ms - 420) / 300) * (isLeftBatter ? 16 : 20);
  const form = takeForm(at, {});
  for (const name of ['handX', 'hipX', 'headX', 'frontX', 'backX']) form[name] += back;
  const flown = (at - RELEASE_MS) / THROW.flyMs;
  const img = composeDuel({
    ...(isFoe ? { isOwnBatting: false, ownLook: pitcher.look, catcherLook, rivalFace: batterFace } : { isOwnBatting: true, ownLook: batterLook, rivalFace: catcherFace }), batter: { face: ms > 420 ? 'shock' : 'base', hop: 0, isLeft: isLeftBatter, form },
    pitcher: { ...pitcher, form: throwForm(at, { ...pitcher, setup: 'chest', kick: 'quick' }) }, ball: flown >= 0 && flown < 1 ? { from: 'pitcher', to: 'mitt', q: flown, size: 2 } : null, dust: { strideMs: at - 900, mittMs: -1 },
  }, DUEL_W, enemyTeam, 0);
  const q = isBack ? 0 : clamp01((ms - 160) / (THROW.ms - 160)) ** 1.25;
  if (q > 0) {
    const [x, ground] = [mix(DUEL_W + 22, 212, q), mix(196, 172, q)];
    const pen = { ...penOf(img) };
    pen.dyed(img.rival, (blit) => drawPerson({ ...pen, blit }, { look: thirdLook ?? 'rival', rivalFace: runnerFace, x, ground, stepMs: ms, face: 'kiai', hands: { left: [-15, 6 + 6 * Math.sin(ms / 65)], right: [15, 6 - 6 * Math.sin(ms / 65)] } }));
    for (let i = 1; i < 6; i++) pen.rect(x + 20 + i * 5, ground - 10 - i * 7, x + 44 + i * 5, ground - 9 - i * 7, [255, 255, 250]); // 速さの線
  }
  return img;
}

// scene は { isSafe, name, thirdLook, batterLook, pitcher, catcherFace, isLeftBatter, enemyTeam }。
// 敵の本盗（isFoe）なら、thirdLook は null で、runnerFace・batterFace・catcherLook も使う。pitcher.look は自軍の投手の絵
export function composeHomeSteal(scene, ms) {
  let since = ms;
  let index = 0;
  const phases = phasesOf(scene);
  while (index < phases.length - 1 && since >= phases[index][1]) since -= phases[index++][1];
  const [name] = phases[index];
  if (name === 'pick') return composePickoff({ kind: 'caught', base: 2, isLeft: scene.pitcher.isLeft, pitcherLook: scene.pitcher.look, enemyTeam: scene.enemyTeam }, Math.min(since, PICK_MS));
  if (name === 'throw') return composeThrow(scene, since);
  const { isFoe, isThird, thirdLook, runnerFace, catcherLook, catcherFace, isSafe, enemyTeam } = scene;
  const img = name === 'start' ? composeStart({ look: thirdLook, enemyTeam }, since, W) : composeHomePlay({ runnerLook: thirdLook, catcherLook: isFoe ? catcherLook : null, rivalFace: isFoe ? runnerFace : catcherFace, isSafe, isFree: Boolean(isThird), enemyTeam }, since + SLIDE.skip, W);
  return cut(img, Math.round((W - ZOOM.w) / 2), VIEW_H - ZOOM.h);
}
const baseAt = (scene, ms) => {
  let since = ms;
  const phases = phasesOf(scene);
  return TAGS[(phases.find(([, length]) => (since -= length) < 0) ?? phases.at(-1))[0]];
};

const foeWords = ({ isSafe, isBack, isThird, name }) => (isBack
  ? { paper: null, line: `おどかしだった。${name}は三塁へ戻った` }
  : isSafe ? { paper: { title: '本盗', gloss: '敵の本塁への盗塁', detail: name }, line: isThird ? `三塁へ投げたすきに、${name}が生還……` : `${name}に、本塁を奪われた……` }
    : { paper: { title: '本盗阻止', gloss: '本塁でアウト', detail: '見事な守り' }, line: `${name}を、本塁で刺した！` });
export const homeStealWords = (scene) => (scene.isFoe ? foeWords(scene) : ownWords(scene));
const ownWords = ({ isSafe, name }) => (isSafe
  ? { paper: { title: '本盗', gloss: '本塁への盗塁', detail: name }, line: `${name}、本塁を奪った！` }
  : { paper: { title: '本盗阻止', gloss: '本盗失敗', detail: '敵の好守' }, line: `${name}、本塁で刺された……` });

// 試合の絵の上に重ねて見せる。押すか、時間が来たら onEnd
export function showHomeSteal(stage, scene, onEnd) {
  const doc = stage.ownerDocument;
  const { paper, line } = homeStealWords(scene);
  const layer = doc.createElement('div');
  layer.className = `ch-layer lb-layer st-layer is-${scene.isBack || scene.isSafe !== Boolean(scene.isFoe) ? 'good' : 'bad'}`;
  layer.innerHTML = '<canvas></canvas><span class="fx-layer fx-change"></span><b></b>';
  const papers = layer.querySelector('.fx-layer');
  const callMs = callMsOf(scene);
  if (paper) papers.append(createCallPaper(doc, paper));
  papers.style.setProperty('--fx-wait', `${callMs + 80}ms`);
  layer.style.setProperty('--mw-wait', `${callMs + 220}ms`);
  layer.querySelector('b').textContent = line; // 名前は、選手が自由に付けられる
  const canvas = layer.querySelector('canvas');
  const context = canvas.getContext('2d');
  const startMs = performance.now();
  let frameId = null;
  const end = () => {
    cancelAnimationFrame(frameId);
    layer.remove();
  };
  const finish = () => {
    end();
    onEnd();
  };
  const tick = () => {
    const ms = performance.now() - startMs;
    if (ms >= homeStealMsOf(scene)) return void finish();
    const image = composeHomeSteal(scene, ms);
    if (canvas.width !== image.w) Object.assign(canvas, { width: image.w, height: image.h });
    showBaseTag(layer, ms >= callMs ? '' : baseAt(scene, ms));
    context.putImageData(new ImageData(image.data, image.w, image.h), 0, 0);
    frameId = requestAnimationFrame(tick);
  };
  layer.addEventListener('click', (event) => {
    event.stopPropagation();
    finish();
  });
  stage.append(layer);
  layer.scrollIntoView?.({ block: 'nearest' });
  tick();
  return { close: end, finish };
}
