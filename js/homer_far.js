// 本塁打の飛距離。打球の映像（fielding.js）と同じ落ちる所から、何米飛んだかを出す。隊員ごとの自己最長は、成績（player_record.js）に残る
import { fenceFar } from './batted_spots.js';
import { planField } from './fielding.js';
import { traitsOf } from './park_traits.js';

const HOME = [56, 87];
const REAL = { pole: 98, center: 120 }; // 柵までの本当の長さ（米）。両翼と中堅
const POLE_ANGLE = 45;
const POWER = { rate: 0.12, average: 50 }; // 打力1ごとに、のびる長さ
const PERFECT = 9; // 会心の一撃は、さらにのびる
const COUNT_MS = 700; // 数字が増えていく時間

export function metersOf(play, power = POWER.average) {
  if (play.kind !== 'homerun' || !play.field || traitsOf(play.field.park).isOpen) return null; // 走って返る本塁打は、飛距離を数えない
  const [x, y] = planField(play).ball[0].to;
  const angle = Math.atan2(x - HOME[0], HOME[1] - y) * (180 / Math.PI);
  const fence = REAL.center - (REAL.center - REAL.pole) * Math.min(1, Math.abs(angle) / POLE_ANGLE);
  const flown = fence * ((Math.hypot(x - HOME[0], y - HOME[1]) - (play.field.wall ? 0 : traitsOf(play.field.park).overSea)) / fenceFar(angle, play.field.park));
  return Math.round(Math.max(fence + 1, flown + (power - POWER.average) * POWER.rate + (play.isPerfect ? PERFECT : 0)));
}

// 打席の記録に、飛距離を足す。batter は自軍の打者。自己最長なら isFarthest
export function measureHomer(m, play, { batter, power }) {
  const meters = metersOf(play, power);
  if (!meters) return play;
  if (!play.isOwnBatting || !batter) return { ...play, meters };
  const before = Math.max(batter.record?.far ?? 0, m.box?.far?.[batter.name] ?? 0);
  if (m.box) m.box = { ...m.box, far: { ...m.box.far, [batter.name]: Math.max(before, meters) } };
  return { ...play, meters, isFarthest: before > 0 && meters > before };
}

const KANJI = [...'〇一二三四五六七八九'];
export const metersText = (meters) => [...String(meters)].map((digit) => KANJI[digit]).join('');

// 次の打席や、喜ぶ場面へ進むときに片づける
export const clearFar = (root) => root.querySelectorAll('.fr-chip, .fy-call').forEach((one) => one.remove());

// 結果の札といっしょに、飛距離を数え上げて見せる
export function showFar(stage, { meters, isFarthest }) {
  const scene = stage?.querySelector('.rm-scene');
  if (!scene || !meters) return;
  const chip = scene.ownerDocument.createElement('p');
  chip.className = `fr-chip${isFarthest ? ' is-best' : ''}`;
  chip.innerHTML = '<small>飛距離</small><b></b><small>米</small>';
  if (isFarthest) chip.insertAdjacentHTML('beforeend', '<em>自己最長</em>');
  const number = chip.querySelector('b');
  const startMs = performance.now();
  const tick = () => {
    const q = Math.min(1, (performance.now() - startMs) / COUNT_MS);
    number.textContent = metersText(Math.round(meters * (1 - (1 - q) ** 3)));
    if (q < 1 && chip.isConnected) requestAnimationFrame(tick);
  };
  scene.append(chip);
  tick();
}
