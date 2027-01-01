// ベンチの沈黙。大記録が近づくと、だれも投手に話しかけない。声をかけようとした1人を、となりの者が止める。試合の計算には影響しない
import { paintDugout, paintRoof } from './bench_view.js';
import { drawPerson, REST } from './cheer.js';
import { penOf } from './duel_view.js';

const [W, H] = [210, 200];
const T = { step: 1300, stop: 2350, back: 2900, still: 3600, end: 5000 };
export const SILENCE_MS = T.end;
export const SILENCE_CUES = [['heart', 0.5, 200], ['heart', 0.5, 1100], ['heart', 0.7, T.stop], ['heart', 0.6, T.still], ['heart', 0.6, T.still + 800]];
const LINES = [[0, () => 'ベンチが、静まりかえっている'], [T.step, () => '声をかけようとした、そのとき…'], [T.stop, () => '「シッ！」'], [T.still, (name) => `だれも、${name}に話しかけない`]];
export const silenceLine = (name, ms) => LINES.findLast(([from]) => ms >= from)[1](name);

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const between = (ms, from, to) => ease(clamp01((ms - from) / (to - from)));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);

// scene は { look: 投手の絵, mates: 味方3人の絵 }
export function composeSilence({ look, mates }, ms) {
  const img = { w: W, h: H, data: new Uint8ClampedArray(W * H * 4).fill(255) };
  const pen = { ...penOf(img) };
  paintDugout(pen);
  paintRoof(pen);
  const breath = Math.round(Math.sin(ms / 420));
  const step = between(ms, T.step, T.stop - 150) * (1 - between(ms, T.back, T.still));
  const hush = between(ms, T.stop - 120, T.stop + 60) * (1 - between(ms, T.still - 200, T.still + 200));
  const isStartled = ms >= T.stop && ms < T.still;
  pen.dyed(null, (blit) => {
    const person = (options) => drawPerson({ ...pen, blit }, options);
    if (mates[2]) person({ look: mates[2], x: 194, ground: 158, face: 'base', headY: ms >= T.still ? 2 : 0 });
    // 話しかけようとして、片手を上げて近づく
    if (mates[0]) person({ look: mates[0], x: 124 - 30 * step, ground: 178, face: isStartled ? 'shock' : ms < T.step ? 'base' : 'smirk', stepMs: step > 0.02 && step < 0.98 ? ms : null, headY: ms >= T.still ? 2 : 0, hands: { left: mix(REST.left, [-20, -16], step * (1 - hush)), right: REST.right } });
    // 投手は、左のはしに1人ですわり、ひざに手を置いて前を見ている
    person({ look, x: 42, ground: 188, face: 'base', bend: 11, headY: breath, footX: [-5, 5], hands: { left: [-11, 15], right: [11, 15] } });
    // 止める人。口の前に指を立てる
    if (mates[1]) person({ look: mates[1], x: 166 - 24 * step, ground: 190, face: hush > 0.3 ? 'kiai' : 'base', stepMs: step > 0.02 && step < 0.98 ? ms : null, headY: ms >= T.still ? 2 : 0, hands: { left: mix(REST.left, [-4, -9], hush), right: REST.right } });
  });
  // 投手のまわりだけ明るく、ほかは沈んで見える
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const far = Math.hypot((x - 42) * 0.8, y - 160);
    const share = Math.min(0.5, Math.max(0, far / 190 - 0.16));
    const i = (y * W + x) * 4;
    for (let k = 0; k < 3; k++) img.data[i + k] += ([14, 14, 30][k] - img.data[i + k]) * share;
  }
  return img;
}

// 試合の絵の上に重ねて見せる。押すか、時間が来たら onEnd
export function showSilence(stage, scene, onEnd) {
  const doc = stage.ownerDocument;
  const layer = doc.createElement('div');
  layer.className = 'ch-layer rw-silence';
  layer.innerHTML = '<canvas></canvas><b></b>';
  const words = layer.querySelector('b');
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
    if (ms >= SILENCE_MS) return void finish();
    const line = silenceLine(scene.name, ms);
    if (words.textContent !== line) words.textContent = line;
    const image = composeSilence(scene, ms);
    if (canvas.width !== image.w) Object.assign(canvas, { width: image.w, height: image.h });
    context.putImageData(new ImageData(image.data, image.w, image.h), 0, 0);
    frameId = requestAnimationFrame(tick);
  };
  layer.addEventListener('click', (event) => {
    event.stopPropagation();
    finish();
  });
  stage.append(layer);
  tick();
  return { close, finish };
}
