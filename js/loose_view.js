// 暴投と捕逸の場面。球が捕手のうしろへ転がり、捕手があわてて追う。規則は loose_ball.js
import { createCallPaper } from './call_paper.js';
import { pitchPose, TIMING } from './duel_motion.js';
import { composeDuel } from './duel_view.js';
import { STYLE_NOTES, WORDS } from './loose_ball.js';
import { loosePose } from './loose_motion.js';

const VIEW_W = 230;
const SKIP_MS = 250; // 投げ始めの静止は省く
export const LOOSE_MS = 3400;
const PAPER_MS = TIMING.contact - SKIP_MS + 260;
const BLOCK_MS = 2700; // 体で止めたときは、追いかけないので短い
export const LOOSE_CUES = { // 音の名前・大きさ・時刻
  low: [['bunt', 0.4, TIMING.contact - SKIP_MS], ['dash', 0.6, TIMING.contact - SKIP_MS + 200]],
  block: [['bunt', 0.4, TIMING.contact - SKIP_MS], ['mitt', 0.9, TIMING.contact - SKIP_MS + 90], ['cheer', 0.55, TIMING.contact - SKIP_MS + 420]],
  high: [['swing', 0.5, TIMING.contact - SKIP_MS], ['dash', 0.6, TIMING.contact - SKIP_MS + 200]],
  side: [['dash', 0.6, TIMING.contact - SKIP_MS - 120], ['dash', 0.6, TIMING.contact - SKIP_MS + 260]],
  spill: [['mitt', 0.8, TIMING.contact - SKIP_MS], ['bunt', 0.3, TIMING.contact - SKIP_MS + 60], ['dash', 0.6, TIMING.contact - SKIP_MS + 260]],
  through: [['swing', 0.4, TIMING.contact - SKIP_MS], ['dash', 0.6, TIMING.contact - SKIP_MS + 200]],
};

export function composeLoose({ style, course, isOwnBatting, forms = {}, ids = {}, enemyTeam }, sinceMs) {
  const ms = sinceMs + SKIP_MS;
  const pose = pitchPose({ call: 'ball', spot: 0 }, isOwnBatting, Math.min(ms, TIMING.contact + 900), null, { ...forms, batter: { ...forms.batter, entrance: undefined } });
  return composeDuel({ ...pose, ...ids, dust: null, umpire: null, ...loosePose({ style, course, isLeft: forms.batter?.isLeft, isLeftPitcher: forms.pitcher?.isLeft }, ms) }, VIEW_W, enemyTeam);
}

// 試合の絵の上に重ねて見せる。押すか、時間が来たら onEnd
export function showLoose(stage, { kind, who, runs, style = 'low', course, ...scene }, onEnd) {
  const doc = stage.ownerDocument;
  const layer = doc.createElement('div');
  layer.className = `ch-layer lb-layer is-${scene.isOwnBatting === (kind !== 'block') ? 'good' : 'bad'}`;
  layer.innerHTML = '<canvas></canvas><span class="fx-layer fx-change"></span><b></b>';
  const paper = layer.querySelector('.fx-layer');
  paper.append(createCallPaper(doc, { title: WORDS[kind], gloss: STYLE_NOTES[style], detail: who }));
  paper.style.setProperty('--fx-wait', `${PAPER_MS}ms`);
  layer.style.setProperty('--mw-wait', `${PAPER_MS + 200}ms`);
  layer.querySelector('b').textContent = kind === 'block' ? '走者は進めない！' : runs ? '走者が進み、1点が入った！' : '走者が進んだ！';
  const canvas = layer.querySelector('canvas');
  const context = canvas.getContext('2d');
  const startMs = performance.now();
  let frameId = null;
  const close = () => {
    cancelAnimationFrame(frameId);
    layer.remove();
  };
  const finish = () => {
    close();
    onEnd();
  };
  const tick = () => {
    const ms = performance.now() - startMs;
    if (ms >= (style === 'block' ? BLOCK_MS : LOOSE_MS)) return void finish();
    const image = composeLoose({ style, course, ...scene }, ms);
    if (canvas.width !== image.w) Object.assign(canvas, { width: image.w, height: image.h });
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
  return { close, finish };
}
