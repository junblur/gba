// フォームの見本を、くり返し動かす。絵は試合の打席と同じもの（duel_view.js）
import { idlePose, playPose } from './duel_motion.js';
import { composeDuel } from './duel_view.js';
import { upscale } from './pixels.js';
import { leadMsOf } from './pitching_form.js';
import { FORM_CHOICES, formsFor } from './player_forms.js';
import { routineMs } from './routines.js';
import { lookOf } from './player_looks.js';

const WIDTH = 290;
const SCALE = 2;
const CROPS = { bat: { x: 125, leftX: 5, y: 44, w: 160, h: 118 }, pitch: { x: 0, leftX: 14, y: 66, w: 160, h: 132 } };
const RANGES = { bat: [500, 2300], pitch: [0, 2000] };
const STAND_MS = 450; // 動き出す前に、構えを見せる時間
const SPEED = 0.7; // ゆっくり見せる
const STEP_MS = 45;
const OPPONENT = '第二遊撃隊';

// isRoutineFirst なら、所作から見せる（所作を選んだとき）
export function startFormPreview(root, member, isRoutineFirst = false) {
  const wrapper = root.querySelector('.fm-preview');
  const canvas = wrapper?.querySelector('canvas');
  if (!canvas) return () => {};
  const { view } = wrapper.dataset;
  const isBatting = view === 'bat';
  const forms = isBatting ? formsFor(member, null) : formsFor(null, member);
  const crop = CROPS[view];
  const left = (isBatting ? forms.batter.isLeft : forms.pitcher.isLeft) ? crop.leftX : crop.x;
  const [from, to] = [RANGES[view][0] - (isBatting ? 0 : leadMsOf(forms.pitcher.setup)), RANGES[view][1]];
  const playMs = (to - from) / SPEED;
  const readyMs = routineMs(isBatting ? FORM_CHOICES.batRoutine[forms.batter.routine] : FORM_CHOICES.pitchRoutine[forms.pitcher.routine]) + STAND_MS;
  const poseAt = (ms) => (ms < readyMs
    ? idlePose(isBatting, ms, forms)
    : playPose({ kind: 'single', isOwnBatting: isBatting, runs: 0, forms }, from + (ms - readyMs) * SPEED));
  canvas.width = crop.w * SCALE;
  canvas.height = crop.h * SCALE;
  const startMs = performance.now();
  const paint = () => {
    const pose = poseAt((performance.now() - startMs + (isRoutineFirst ? 0 : readyMs - STAND_MS)) % (readyMs + playMs));
    const image = upscale(composeDuel({ ...pose, ball: null, ownLook: lookOf(member.id) }, WIDTH, OPPONENT, performance.now()), SCALE);
    canvas.getContext('2d').putImageData(new ImageData(image.data, image.w, image.h), -left * SCALE, -crop.y * SCALE);
  };
  paint();
  const timerId = setInterval(paint, STEP_MS);
  return () => clearInterval(timerId);
}
