// 好守備の大写し。本塁のほうから野手を見る（1塁は画面の右、2塁は遊撃手の右・二塁手の左）。いつ見せるかは fine.js
import { parkOf } from './ballparks.js';
import { drawPerson, GROUND, REST } from './cheer.js';
import { between, clamp01, drawBall, drawFlash, ease, mix, STAR } from './comic_parts.js';
import { drawInfield } from './comic_view.js';
import { leanShip, paintDeck } from './deck_view.js';
import { composePark, penOf } from './duel_view.js';
import { drawBag } from './home_play.js';
import { drawDust, drawLeaning, drawStanding, drawTrail, handsOf } from './fine_parts.js';
import { drawUmpire } from './plate_gear.js';
import { leanAt, LURCH_MS } from './quirk_view.js';
import { saveCues, SAVE_SCENES, SAVE_TIMES } from './save_view.js';
import { teamStyle } from './team_colors.js';

// grab は捕る時刻、throw は手から離れる時刻
const TIMES = {
  bare: { grab: 640, throw: 960, end: 1700 }, jump: { grab: 560, throw: 1120, end: 1900 }, slide: { grab: 900, throw: null, end: 2300 },
  flip: { grab: 500, throw: 720, end: 1680 }, back: { grab: 500, throw: 720, end: 1680 },
  ...SAVE_TIMES,
};
const TOSS = { arrive: 1000, release: 1420 }; // トスが届く・受けた人が1塁へ投げる
const isToss = (kind) => ['flip', 'back'].includes(kind);
export const fineMs = (kind) => TIMES[kind].end;
export const isSave = (kind) => kind in SAVE_TIMES; // 球場のくせに負けない好守備
export const fineWordMs = (kind) => (isSave(kind) ? TIMES[kind].grab : TIMES[kind].throw ?? TIMES[kind].grab);
export const QUIRK_WORD_MS = LURCH_MS;
export function fineCues(kind, isOwnBatting) {
  const { grab, throw: thrown } = TIMES[kind];
  if (isSave(kind)) return saveCues(kind, isOwnBatting);
  return [
    ['dash', 0.6, 60], ['mitt', kind === 'bare' ? 0.5 : 0.9, grab], ...(kind === 'slide' ? [['dash', 0.8, grab - 260]] : []),
    ...(thrown ? [['swing', isToss(kind) ? 0.4 : 0.8, thrown]] : []), ...(isToss(kind) ? [['mitt', 0.9, TOSS.arrive], ['outcall', 0.6, TOSS.arrive + 60], ['swing', 0.7, TOSS.release]] : []),
    ['greatcatch', isOwnBatting ? 0.4 : 0.75, (thrown ?? grab) + 60], [isOwnBatting ? 'groan' : 'bigcheer', 0.6, (thrown ?? grab) + 220],
  ];
}

const SCENES = {
  ...SAVE_SCENES,
  // ゆるいゴロへ前に走り、グラブを使わず、投げる手でじかにつかむ。止まらずに、走る勢いのまま投げる
  bare(pen, blit, { who, img }, ms, mid) {
    const { grab, throw: thrown, end } = TIMES.bare;
    const way = who.isLeft ? 1 : -1; // 投げる手の側（右投げは、画面の左）
    const run = between(ms, 0, grab);
    const low = ease(between(ms, grab - 240, grab - 20)) * (1 - ease(between(ms, grab + 90, thrown - 60)));
    const cock = ease(between(ms, grab + 60, thrown - 90));
    const whip = ease(between(ms, thrown - 90, thrown + 60));
    const gone = ease(between(ms, thrown + 60, thrown + 520));
    const ground = Math.round(150 + 24 * run + 5 * between(ms, grab, thrown));
    const x = Math.round(mid - 20 + 14 * run + 22 * between(ms, grab, end));
    const bend = Math.round(15 * low);
    const swing = Math.sin(ms / 65) * 7 * (ms < grab ? 1 - low : 0);
    const bare = mix(mix(mix([way * 18, 8 + swing], [way * 21, 27 - bend], low), [way * 32, -4], cock), [26, 1], whip);
    const glove = mix([-way * 19, 8 - swing], [-way * 27, -6], Math.max(low, cock * (1 - gone)));
    const isHeld = ms >= grab && ms < thrown;
    const meet = [mid - 6 + way * 21, 170];
    drawLeaning(pen, img, who, {
      x, ground, bend, headY: Math.round(4 * low), face: 'kiai', angle: 12 * whip * (1 - gone) - 5 * cock * (1 - whip), stepMs: ms < grab - 60 ? ms : null,
      footX: [-7 * low - 6 * cock * (1 - gone), 7 * low + 9 * cock * (1 - gone)], hands: handsOf(who, glove, bare), held: isHeld ? [bare[0] + way * 2, bare[1] + (cock > 0.4 ? -7 : 5)] : null,
    });
    if (ms < grab) { // はねながら、ゆるく転がってくる
      const q = between(ms, 0, grab);
      const at = mix([meet[0] + 22, 218], meet, q);
      drawBall(pen, at[0], at[1] - Math.abs(Math.sin(q * 9)) * 9 * (1 - q), 5 - q);
    }
    drawFlash(pen, ...meet, ms - grab);
    drawDust(pen, x, ground, ms - grab + 80, -1, 6);
    const from = [mid + 12 + 26, 179 - 29 - 2];
    if (ms >= thrown && ms < thrown + 420) drawTrail(pen, from, [img.w + 30, from[1] - 14], between(ms, thrown, thrown + 400), 4);
  },
  // 三遊間の深い所。グラブを体の前へ回し、逆シングルで捕る。踏んばる間もなく跳び上がり、宙で1塁へ投げる
  jump(pen, blit, { who, img }, ms, mid) {
    const { grab, throw: thrown } = TIMES.jump;
    const run = ease(between(ms, 0, grab));
    const low = ease(between(ms, grab - 200, grab)) * (1 - ease(between(ms, grab + 60, grab + 240)));
    const crouch = Math.sin(Math.PI * between(ms, grab + 150, grab + 330));
    const air = between(ms, grab + 300, thrown + 260);
    const hop = Math.round(34 * 4 * air * (1 - air));
    const cock = ease(between(ms, grab + 100, thrown - 110));
    const whip = ease(between(ms, thrown - 110, thrown + 40));
    const land = ease(between(ms, thrown + 260, thrown + 460));
    const x = Math.round(mid + 44 - 66 * run - 12 * air);
    const bend = Math.round(13 * low + 8 * crouch);
    const cross = ease(between(ms, grab - 240, grab - 40)) * (1 - ease(between(ms, grab + 50, grab + 220)));
    const swing = Math.sin(ms / 65) * 7 * (ms < grab - 200 ? 1 : 0);
    const glove = mix(mix([19, 8 + swing], [-29, 20 - bend * 0.4], cross), mix([25, -10], [15, 10], whip), cock);
    const bare = mix(mix([-18, 8 - swing], [-29, -16], cock), [24, -8], whip);
    drawLeaning(pen, img, who, {
      x, hop, bend, face: 'kiai', headY: Math.round(3 * low), stepMs: ms < grab - 60 ? ms : null, footX: hop > 4 ? [-9, 12] : [-7 * low, 7 * low],
      angle: -15 * ease(between(ms, grab + 200, thrown - 80)) * (1 - whip) + 10 * whip * (1 - land),
      hands: handsOf(who, mix(glove, REST.right, land), mix(bare, REST.left, land)), held: ms >= grab + 180 && ms < thrown ? [bare[0], bare[1] - 7] : null,
    });
    if (ms < grab) { const q = between(ms, 60, grab); drawBall(pen, mid - 62 + 11 * q, 216 - 50 * q - Math.abs(Math.sin(q * 7)) * 4, 5 - q); }
    drawFlash(pen, mid - 51, 166, ms - grab);
    drawDust(pen, x + 8, GROUND, ms - grab, 1, 7);
    drawDust(pen, x, GROUND, ms - thrown - 300, -1, 5);
    const from = [mid - 5, GROUND - 72];
    if (ms >= thrown && ms < thrown + 420) drawTrail(pen, from, [img.w + 30, from[1] + 16], between(ms, thrown, thrown + 400), 4);
  },
  flip: (pen, blit, scene, ms, mid) => paintToss(pen, blit, scene, ms, mid, 1),
  back: (pen, blit, scene, ms, mid) => paintToss(pen, blit, scene, ms, mid, -1),
  // 前へ落ちそうな球へ走りこみ、足からすべりながら、地面すれすれで捕る。勢いのまま立ち上がって、グラブを上げて見せる
  slide(pen, blit, { who, img }, ms, mid) {
    const { grab } = TIMES.slide;
    const way = who.isLeft ? -1 : 1; // グラブの側へすべる
    const run = between(ms, 0, grab - 260);
    const slip = ease(between(ms, grab - 290, grab + 260));
    const down = ease(between(ms, grab - 290, grab - 60)) * (1 - ease(between(ms, grab + 330, grab + 620)));
    const up = ease(between(ms, grab + 640, grab + 860));
    const x = Math.round(mid - way * (66 - 30 * run - 42 * slip));
    const ground = Math.round(146 + 22 * run + 8 * slip);
    const swing = Math.sin(ms / 65) * 8 * (ms < grab - 290 ? 1 : 0);
    const glove = mix(mix([way * 19, 8 + swing], [way * 26, 41], down), [way * 23, -38], up); // 体が寝ているので、足のほうへ伸ばすと、地面すれすれになる
    const bare = mix(mix([-way * 19, 8 - swing], [-way * 27, -6], down), [-way * 18, 12], up);
    const caught = [mid + way * 14, 152];
    drawDust(pen, x - way * 26, ground + 1, ms - grab + 280, -way, 11);
    drawLeaning(pen, img, who, {
      x, ground, angle: -way * 52 * down, hop: Math.round(7 * down), face: up > 0.5 ? 'smirk' : 'kiai', stepMs: ms < grab - 290 ? ms : null, footX: way > 0 ? [7 * down, 11 * down] : [-11 * down, -7 * down],
      hands: handsOf(who, glove, bare), held: ms >= grab ? [glove[0] + way * 2, glove[1] - 5] : null,
    });
    if (ms < grab) { // 打席のほうから、頭の上をこえて落ちてくる
      const q = between(ms, 0, grab);
      const at = [mid + way * (60 - 46 * q), 20 + (caught[1] - 20) * q ** 1.7];
      pen.shadow(Math.round(at[0]), Math.round(206 - 30 * q), 5);
      drawBall(pen, ...at, 6.5 - 3 * q);
    }
    drawFlash(pen, ...caught, ms - grab);
  },
};
// トス。way は、2塁のある向き（1 は画面の右）。遊撃手はグラブのまま振り出し、二塁手は右手で、手の甲を向けて裏へはじく。受けた人は、塁を踏んで1塁へ投げる
function paintToss(pen, blit, { who, mate, runner, img }, ms, mid, way) {
  const { grab, throw: thrown } = TIMES.flip;
  const isFlip = way > 0;
  const bagX = mid + way * 44;
  drawUmpire(pen, bagX + way * 36, 0, ms > TOSS.arrive + 60 ? { call: 'out', sinceMs: Math.min(300, ms - TOSS.arrive - 60) } : null, true);
  drawBag(pen, bagX, 158);
  const run = ease(between(ms, 0, grab));
  const low = ease(between(ms, grab - 230, grab)) * (1 - 0.6 * ease(between(ms, thrown + 80, thrown + 420)));
  const flick = ease(between(ms, thrown - 130, thrown + 50));
  const ground = 180;
  const x = Math.round(mid - way * (74 - 42 * run) + way * 7 * between(ms, grab, thrown + 200));
  const bend = Math.round(13 * low);
  const neck = ground - 29 + bend;
  const scoop = [isFlip ? 23 : 10, 27 - bend];
  const swing = Math.sin(ms / 65) * 7 * (ms < grab - 230 ? 1 : 0);
  const glove = isFlip ? mix(mix([19, 8 + swing], scoop, low), [33, 0], flick) : mix([19, 8 + swing], scoop, low);
  const bare = isFlip ? mix([-18, 8 - swing], [-25, 2], low) : mix(mix([-18, 8 - swing], [2, 20 - bend * 0.5], ease(between(ms, grab - 60, grab + 70))), [-35, 4], flick);
  const from = isFlip ? [x + 36, neck - 5] : [x - 38, neck];
  // 受ける人
  const [enter, cock, whip] = [ease(between(ms, 0, TOSS.arrive - 160)), ease(between(ms, TOSS.arrive + 40, TOSS.release - 110)), ease(between(ms, TOSS.release - 110, TOSS.release + 40))];
  const mateX = Math.round(bagX + way * 42 * (1 - enter) + 9 * cock);
  const mateSide = mate.isLeft ? 1 : -1;
  const mateGround = 160;
  const wait = ease(between(ms, TOSS.arrive - 420, TOSS.arrive - 120));
  const mateGlove = mix(mix([-mateSide * 18, 8], [-mateSide * 12 - way * 4, 0], wait), [-mateSide * 21, 2], cock);
  const mateBare = mix(mix(mix([mateSide * 18, 8], [mateSide * 8 - way * 3, 2], wait), [mateSide * 31, -12], cock), [25, -2], whip);
  drawStanding(pen, blit, mate, { x: mateX, ground: mateGround, face: cock > 0.4 ? 'kiai' : 'base', stepMs: enter < 0.95 ? ms : null, footX: [-4 * cock, 11 * cock], hands: handsOf(mate, mateGlove, mateBare) });
  const goal = [mateX + mateGlove[0], mateGround - 31 + mateGlove[1]];
  if (ms > TOSS.arrive + 130 && ms < TOSS.release) drawBall(pen, mateX + mateBare[0], mateGround - 36 + mateBare[1], 3);
  if (runner) { // 1塁から来る走者。まにあわず、手前ですべりこむ
    const q = between(ms, 620, 1420);
    const slide = ease(between(ms, 1060, 1360));
    const goalX = bagX + 32;
    if (q > 0) drawPerson({ ...pen, blit }, {
      look: runner.look ?? 'rival', rivalFace: runner.rivalFace, x: Math.round(goalX + (img.w - goalX + 40) * (1 - q)), ground: 168, stepMs: slide > 0 ? null : ms, bend: Math.round(14 * slide), headY: Math.round(2 * slide),
      face: ms > TOSS.arrive + 200 ? 'shock' : 'kiai', footX: [-24 * slide, -20 * slide], hands: { left: mix(REST.left, [-14, -12], slide), right: mix(REST.right, [22, -12], slide) },
    });
  }
  drawStanding(pen, blit, who, { x, ground, bend, headY: Math.round(3 * low), face: 'kiai', stepMs: ms < grab - 80 ? ms : null, footX: [-9 * low, 9 * low], hands: handsOf(who, glove, bare) });
  const spot = [mid - way * 32 + scoop[0], ground - 8]; // 捕る所
  if (ms < grab) { const q = between(ms, 40, grab); drawBall(pen, ...mix([spot[0] - way * 6, 220], spot, q), 5 - q); }
  else if (ms < thrown) drawBall(pen, x + (isFlip ? glove[0] + 2 : bare[0] - 2), neck + (isFlip ? glove : bare)[1] - 5, 4);
  drawFlash(pen, ...spot, ms - grab);
  if (ms >= thrown && ms < TOSS.arrive) { // ふわりと浮いた球
    const at = (q) => { const [px, py] = mix(from, goal, q); return [px, py - 72 * q * (1 - q)]; };
    const q = between(ms, thrown, TOSS.arrive);
    for (let k = 5; k > 0; k--) pen.ellipse(...at(clamp01(q - k * 0.07)).map(Math.round), 2, 2, STAR);
    drawBall(pen, ...at(q), 4);
  }
  if (ms >= TOSS.release) drawTrail(pen, [mateX + 26, mateGround - 32], [img.w + 30, mateGround - 20], between(ms, TOSS.release, TOSS.release + 240), 3);
}

export function composeFine({ kind, by, enemyTeam, ...scene }, ms, W = 210) {
  const img = { ...composePark(W, enemyTeam), rival: teamStyle(enemyTeam) };
  const pen = { ...penOf(img) };
  const mid = Math.round(W / 2);
  const { duel, isDeck } = parkOf(enemyTeam);
  if (isDeck) paintDeck((x, y, color) => pen.rect(x, y, x + 1, y + 1, color), { w: W, h: img.h, plate: mid, top: 84 }, duel);
  else for (let y = 90; y < img.h; y++) pen.rect(0, y, W, y + 1, duel.grass[Math.floor((y - 90) / 9) % 2]);
  if (!['slide', 'lost'].includes(kind)) drawInfield(pen, by, duel, W, img.h, !isToss(kind));
  pen.dyed(img.rival, (blit) => SCENES[kind](pen, blit, { ...scene, img }, ms, mid));
  if (kind === 'sway') leanShip(img, scene.side * 15 * leanAt(ms));
  return img;
}
