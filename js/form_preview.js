// フォームの見本を、くり返し動かす。絵は試合の打席と同じもの（duel_view.js）
import { playPose } from './duel_motion.js';
import { composeDuel } from './duel_view.js';
import { upscale } from './pixels.js';
import { formsFor } from './player_forms.js';
import { lookOf } from './player_looks.js';

const WIDTH = 290;
const SCALE = 2;
const CROPS = { bat: { x: 140, leftX: 50, y: 58, w: 140, h: 112 }, pitch: { x: 0, leftX: 0, y: 84, w: 140, h: 112 } };
const RANGES = { bat: [500, 2300], pitch: [100, 2000] };
const SPEED = 0.7; // ゆっくり見せる
const STEP_MS = 60;
const OPPONENT = '第二遊撃隊';

export function startFormPreview(root, member) {
  const wrapper = root.querySelector('.fm-preview');
  const canvas = wrapper?.querySelector('canvas');
  if (!canvas) return () => {};
  const { view } = wrapper.dataset;
  const isBatting = view === 'bat';
  const forms = isBatting ? formsFor(member, null) : formsFor(null, member);
  const crop = CROPS[view];
  const left = isBatting && forms.batter.isLeft ? crop.leftX : crop.x;
  const [from, to] = RANGES[view];
  canvas.width = crop.w * SCALE;
  canvas.height = crop.h * SCALE;
  const startMs = performance.now();
  const paint = () => {
    const ms = from + ((performance.now() - startMs) * SPEED) % (to - from);
    const pose = playPose({ kind: 'single', isOwnBatting: isBatting, runs: 0, forms }, ms);
    const image = upscale(composeDuel({ ...pose, ball: null, ownLook: lookOf(member.id) }, WIDTH, OPPONENT, performance.now()), SCALE);
    canvas.getContext('2d').putImageData(new ImageData(image.data, image.w, image.h), -left * SCALE, -crop.y * SCALE);
  };
  paint();
  const timerId = setInterval(paint, STEP_MS);
  return () => clearInterval(timerId);
}
