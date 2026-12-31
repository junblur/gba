// 重盗の場面。1塁の走者が走り、捕手が投げると、3塁の走者が本塁を突く。2つの塁の勝負は、画面を上下に分けて同時に見せる。決まりは double_steal.js
import { showBaseTag } from './base_ground.js';
import { createCallPaper } from './call_paper.js';
import { composeHomePlay } from './home_play.js';
import { stack } from './split_view.js';
import { composeStart, START_CUES, START_MS } from './steal_start.js';
import { composeCatcherThrow, cut, THROW_END_MS, THROW_HOLD_MS, ZOOM } from './steal_view.js';
import { VIEW_H } from './duel_view.js';

const W = 230;
const SLIDE = { skip: 200, call: 1750, stay: 620 }; // 滑りこみの場面の、とばす始まり・判定・判定のあと
const HOLD_MS = 1500; // 捕手が投げられずに、構えたまま止まる場面
const GO_MS = 800; // 3塁の走者の走り出し。構えは短くする
const GO_SKIP = START_MS - GO_MS;
const LAST_MS = 1500; // 紙と一行を読む時間

const close = (img) => cut(img, Math.round((W - ZOOM.w) / 2), VIEW_H - ZOOM.h);

// 見せる順番。[場面, 長さ] の並び
// 敵の重盗（foe_double_view.js）で、守る側が選んだあとの場面。'free' は、だれも投げてこない二塁へ入る
export function resultPhases({ kind, isSecondSafe, isHomeSafe }) {
  const slide = SLIDE.call - SLIDE.skip + SLIDE.stay;
  if (kind === 'hold' || (kind === 'cut' && isHomeSafe === null)) return [['free', slide]];
  const thrown = ['throw', THROW_END_MS - THROW_HOLD_MS];
  if (kind === 'cut') return [thrown, ['home', slide]];
  if (isSecondSafe && isHomeSafe) return [thrown, ['both', slide]];
  return isHomeSafe === null ? [thrown, ['second', slide]] : [thrown, ['second', slide], ['home', slide]];
}
export function doublePhases({ kind, isSecondSafe, isHomeSafe }) {
  const slide = SLIDE.call - SLIDE.skip + SLIDE.stay;
  const start = ['start', START_MS];
  if (kind === 'hold') return [start, ['hold', HOLD_MS]];
  const thrown = [start, ['throw', THROW_END_MS]];
  if (kind === 'cut') return [...thrown, ['go', GO_MS], ['home', slide]];
  if (isHomeSafe) return [...thrown, ['both', slide]];
  return isSecondSafe || isHomeSafe === null ? [...thrown, ['second', slide]] : [...thrown, ['second', slide], ['home', slide]];
}
const sumOf = (phases) => phases.reduce((sum, [, ms]) => sum + ms, 0);
const callMs = (scene) => sumOf(doublePhases(scene)) - (scene.kind === 'hold' ? 500 : SLIDE.stay);
export const doubleMs = (scene) => callMs(scene) + LAST_MS;
const isGood = ({ kind, isHomeSafe }) => kind === 'hold' || isHomeSafe === true;

export function doubleCues(scene) {
  const cues = [];
  let at = 0;
  for (const [name, ms] of doublePhases(scene)) {
    const add = (list) => list.forEach(([id, volume, sinceMs]) => cues.push([id, volume, at + sinceMs]));
    if (name === 'start') add(START_CUES);
    if (name === 'throw') add([['mitt', 0.8, 420], ['swing', 0.7, 930]]);
    if (name === 'hold') add([['mitt', 0.8, 420], ['heart', 0.8, 900]]);
    if (name === 'go') add([['dash', 0.9, 120]]);
    if (['both', 'second', 'home'].includes(name)) {
      const isSafe = name === 'second' ? scene.isSecondSafe : scene.isHomeSafe;
      add([['dash', 0.6, 60], ['mitt', 1, 900 - SLIDE.skip], ['heart', 1, 1080 - SLIDE.skip], [isSafe ? 'strikeout' : 'outcall', isSafe ? 0.5 : 0.8, SLIDE.call - SLIDE.skip]]);
    }
    at += ms;
  }
  return [...cues, [isGood(scene) ? (scene.isHomeSafe ? 'bigcheer' : 'cheer') : 'groan', 0.75, callMs(scene) + 200]];
}

// scene は { kind, isSecondSafe, isHomeSafe, firstLook, thirdLook, catcherFace, coverFace, isCoverLeft, enemyTeam }。敵の重盗では、firstFace・thirdFace・catcherLook・coverLook を渡す
export function composeDouble(scene, ms, phases = doublePhases(scene)) {
  const { firstLook, thirdLook, catcherFace, coverFace, isCoverLeft, isSecondSafe, isHomeSafe, enemyTeam } = scene;
  const { firstFace, thirdFace, catcherLook, coverLook } = scene;
  let since = ms;
  let index = 0;
  while (index < phases.length - 1 && since >= phases[index][1]) since -= phases[index++][1];
  const [name] = phases[index];
  if (name === 'start') return close(composeStart({ look: firstLook, enemyTeam }, since, W));
  if (name === 'go') return close(composeStart({ look: thirdLook, enemyTeam }, since + GO_SKIP, W));
  if (name === 'throw' || name === 'hold') return composeCatcherThrow({ catcherLook, rivalFace: catcherFace, enemyTeam }, phases[0][0] === 'throw' ? since + THROW_HOLD_MS : name === 'hold' ? Math.min(since, THROW_HOLD_MS) : since, W);
  const at = since + SLIDE.skip;
  const second = (isFree = false) => composeHomePlay({ runnerLook: firstLook, catcherLook: coverLook, rivalFace: coverFace ?? firstFace, isFree, isSafe: isSecondSafe, enemyTeam, isBag: true, isCoverLeft }, at, W);
  const home = (isFree) => composeHomePlay({ runnerLook: thirdLook, catcherLook, rivalFace: catcherFace ?? thirdFace, isSafe: isHomeSafe, enemyTeam, isFree }, at, W);
  if (name === 'both') return stack(second(), home(true));
  if (name === 'free') return second(true);
  return name === 'second' ? second() : home(false);
}

// いま見せている塁の名前
const BASE_TAGS = { start: '一塁', go: '三塁', throw: '本塁', hold: '本塁', both: '二塁と本塁', second: '二塁', free: '二塁', home: '本塁' };
export function baseAt(phases, ms) {
  let since = ms;
  const [name] = phases.find(([, length]) => (since -= length) < 0) ?? phases[phases.length - 1];
  return BASE_TAGS[name];
}

export function doubleWords(scene) {
  const { kind, isSecondSafe, isHomeSafe, first, third } = scene;
  const line = kind === 'hold' ? `捕手は投げられない！ ${first}、二塁へ！`
    : isHomeSafe ? (isSecondSafe ? `${third}生還！ 重盗が決まった！` : `${first}は倒れたが、${third}が生還！`)
      : kind === 'cut' ? `${third}、本塁で刺された……` : isHomeSafe === null ? `${first}、二塁で刺された……` : '2人とも、刺された……';
  return { paper: isGood(scene) ? { title: '重盗', gloss: '二人同時の盗塁', detail: isHomeSafe ? third : first } : { title: '重盗阻止', gloss: '重盗失敗', detail: '敵の好守' }, line };
}

// 試合の絵の上に重ねて見せる。押すか、時間が来たら onEnd
export function showDouble(stage, scene, onEnd) {
  const doc = stage.ownerDocument;
  const { paper, line } = doubleWords(scene);
  const layer = doc.createElement('div');
  layer.className = `ch-layer lb-layer st-layer is-${isGood(scene) ? 'good' : 'bad'}`;
  layer.innerHTML = '<canvas></canvas><span class="fx-layer fx-change"></span><b></b>';
  const papers = layer.querySelector('.fx-layer');
  papers.append(createCallPaper(doc, paper));
  papers.style.setProperty('--fx-wait', `${callMs(scene) + 80}ms`);
  layer.style.setProperty('--mw-wait', `${callMs(scene) + 220}ms`);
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
    if (ms >= doubleMs(scene)) return void finish();
    const image = composeDouble(scene, ms);
    if (canvas.width !== image.w) Object.assign(canvas, { width: image.w, height: image.h });
    showBaseTag(layer, ms >= callMs(scene) ? '' : baseAt(doublePhases(scene), ms));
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
