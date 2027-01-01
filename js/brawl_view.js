// 乱闘寸前の場面。頭に死球を受けた打者がたんこぶをつくって怒り、両軍が飛び出してもみくちゃになる。球審の笛で止まり、整列しておじぎをする。
// だれもけがをしない、笑いの場面。いつ見せるかは comic.js
import { parkOf } from './ballparks.js';
import { addCheers, drawPerson, REST } from './cheer.js';
import { between, drawBall, drawBump, drawNotice, drawOpenGlove, drawOrbit, drawStar, drawSweat, ease, INK, mix, newSheet, pasteTurned, SHEET, WOOD, WOOD_LIGHT } from './comic_parts.js';
import { paintDeck } from './deck_view.js';
import { composePark, penOf } from './duel_view.js';
import { drawCap } from './festival_view.js';
import { drawDust } from './fine_parts.js';
import { drawUmpire } from './plate_gear.js';
import { teamStyle } from './team_colors.js';

const [W, H] = [210, 200];
const T = { pop: 700, glare: 1150, rush: 1850, clash: 2450, whistle: 4250, line: 4900, bow: 5500, rise: 6000, notice: 6300, end: 7200 };
export const BRAWL_MS = T.end;
export const BRAWL_TITLE = '両軍、乱闘……寸前！';
export const BRAWL_CUES = [
  ['murmur', 0.5, 0], ['bunt', 0.8, T.pop], ['heart', 1, T.glare], ['heart', 1, T.glare + 380], ['dash', 0.9, T.rush], ['dash', 0.9, T.rush + 260], ['bigcheer', 0.6, T.rush + 100],
  ...[0, 300, 640, 900, 1240, 1500].map((late, i) => [['don', 'mitt', 'donlow', 'bunt', 'mitt', 'don'][i], 0.7, T.clash + late]), ['whistle', 1, T.whistle], ['murmur', 0.5, T.line], ['cheer', 0.6, T.bow], ['flip', 0.6, T.notice],
];

// ---- 帽子のぬぎかえ。紙に描いた人の、帽子の色だけを塗りかえる ----
const OWN_CAP = { main: [148, 128, 62], shade: [117, 99, 40], light: [168, 146, 84], brim: [148, 128, 62], mark: [245, 205, 29] };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const capOf = ({ colors, markColor }) => ({ main: rgb(colors.cap), shade: rgb(colors.capShade), light: rgb(colors.capLight), brim: rgb(colors.brim), brimShade: rgb(colors.brimShade), mark: rgb(markColor) });
const isSame = (a, b) => a.every((one, i) => Math.abs(one - b[i]) < 3);
const TOP = SHEET.foot - 29 - 54; // 帽子のてっぺん
const BRIM = TOP + 22;
function roleOf(color, row, team) {
  if (team) return Object.keys(team).find((key) => isSame(color, team[key]));
  const [r, g, b] = color;
  if (r > 225 && g > 180 && b < 90) return 'mark';
  if (!(r > 95 && g / r > 0.76 && g / r < 0.93 && b / r < 0.66)) return null;
  return row > BRIM ? 'brim' : r < 130 ? 'shade' : r > 160 ? 'light' : 'main';
}
// to は、かえる色（相手の帽子）、down は、うつむいて頭が下がった分。帽子をかぶっていない人は変わらない
function dressHead(sheet, team, to, down) {
  const mid = SHEET.w / 2;
  for (let y = TOP + down; y < BRIM + 9 + down; y++) for (let x = mid - 32; x < mid + 32; x++) {
    const i = (y * sheet.w + x) * 4;
    const role = sheet.data[i + 3] && roleOf([...sheet.data.subarray(i, i + 3)], y - down, team);
    if (role) sheet.data.set(to[role] ?? to.brim, i);
  }
  if (!team) for (let y = BRIM + 1 + down; y < SHEET.foot - 26 + down; y++) for (let x = 0; x < sheet.w; x++) if (Math.abs(x - mid) > 23) sheet.data[(y * sheet.w + x) * 4 + 3] = 0; // 自軍の帽子のたれ布
}
const hasCap = ({ look }) => look !== 'hayase'; // 帽子をかぶらない人

// who は { look, rivalFace }。look が null なら敵。isSwapped は、相手の帽子をかぶっているとき
function drawOne(pen, img, who, { x, ground, hop = 0, angle = 0, isSwapped = false, bump = 0, hands = REST, ...options }) {
  const sheet = newSheet(img);
  const paper = { ...penOf(sheet), shadow: () => {} };
  paper.dyed(img.rival, (blit) => drawPerson({ ...paper, blit }, { look: who.look ?? 'rival', rivalFace: who.rivalFace, x: SHEET.w / 2, ground: SHEET.foot, hands, ...options }));
  const own = who.look ? null : capOf(img.rival);
  if (isSwapped && hasCap(who)) dressHead(sheet, own, who.look ? capOf(img.rival) : OWN_CAP, (options.headY ?? 0) + (options.bend ?? 0));
  if (bump > 0) drawBump(paper, SHEET.w / 2 - 6, TOP + 5 + (options.headY ?? 0) + (options.bend ?? 0), bump);
  pen.shadow(Math.round(x + 30 * Math.sin((angle * Math.PI) / 180)), ground - 1, hop > 3 ? 22 : 28);
  pasteTurned(img, sheet, [Math.round(x), ground - hop], angle);
}
function drawGeta(pen, x, y, turn) { // 飛んでいく下駄
  const [w, h] = turn % 2 ? [5, 14] : [14, 5];
  pen.rect(x - w / 2 - 1, y - h / 2 - 1, x + w / 2 + 1, y + h / 2 + 1, INK);
  pen.rect(x - w / 2, y - h / 2, x + w / 2, y + h / 2, WOOD);
  for (const k of [-4, 3]) pen.rect(...(turn % 2 ? [x + w / 2, y + k - 1, x + w / 2 + 4, y + k + 2] : [x + k - 1, y + h / 2, x + k + 2, y + h / 2 + 4]), INK);
  pen.rect(x - w / 2 + 1, y - h / 2 + 1, x + w / 2 - 1, y - h / 2 + 2, WOOD_LIGHT);
}
const PUFFS = Array.from({ length: 15 }, (_, i) => ({ angle: i * 2.4, far: 0.35 + ((i * 37) % 60) / 100, size: 19 + ((i * 53) % 13) }));
function drawCloud(pen, cx, cy, ms, share) { // もくもくと動く、砂ぼこりの玉
  for (const [grow, color] of [[2, [150, 120, 84]], [0, [232, 212, 174]]]) for (const { angle, far, size } of PUFFS) {
    const turn = angle + ms / 420;
    const r = Math.round((size + Math.sin(ms / 90 + angle) * 3) * share);
    if (r > 2) pen.ellipse(Math.round(cx + Math.cos(turn) * 62 * far * share), Math.round(cy + Math.sin(turn) * 32 * far * share), r + grow, r + grow, color);
  }
  for (const { angle, far, size } of PUFFS.slice(0, 9)) {
    const turn = angle + ms / 420;
    pen.ellipse(Math.round(cx + Math.cos(turn) * 56 * far * share - 4), Math.round(cy + Math.sin(turn) * 28 * far * share - 5), Math.round(size * 0.45 * share) + 1, Math.round(size * 0.35 * share) + 1, [250, 238, 210]);
  }
}
function paintGround(img, pen, enemyTeam) {
  const { duel, isDeck } = parkOf(enemyTeam);
  if (isDeck) paintDeck((x, y, color) => pen.rect(x, y, x + 1, y + 1, color), { w: W, h: H, plate: W / 2, top: 84 }, duel);
  else for (let y = 90; y < H; y++) pen.rect(0, y, W, y + 1, y < 112 ? duel.grass[Math.floor((y - 90) / 9) % 2] : duel.dirt);
}

const RUN = [[-4, 158], [34, 150], [16, 176]]; // 飛び出してくる3人の、着く場所（左の組。右の組は、左右を返す）
const TANGLE = [[46, 176, -38], [84, 160, 24], [68, 186, 62], [164, 176, 38], [126, 160, -24], [142, 186, -62]]; // 笛で止まったときの、もつれた形
const LINE = [22, 53, 84];
export function composeBrawl({ main, foe, isOwnBatting, mates = [], faces = [], enemyTeam }, ms) {
  const img = { ...composePark(W, enemyTeam), rival: teamStyle(enemyTeam) };
  const pen = { ...penOf(img) };
  paintGround(img, pen, enemyTeam);
  // 左が味方、右が敵。hitter は、たんこぶをつくった打者
  const [own, rival] = isOwnBatting ? [foe, main] : [main, foe];
  const teams = [[own, ...mates.map((look) => ({ look }))], [rival, ...faces.map((rivalFace) => ({ look: null, rivalFace }))]];
  const hitSide = isOwnBatting ? 0 : 1;
  const mirror = (x, side) => (side ? W - x : x);
  const bumpOf = (side, i) => (side === hitSide && i === 0 ? { bump: 1 } : {});
  const wave = Math.sin(ms / 65);

  if (ms < T.clash) {
    const near = ease(between(ms, T.glare, T.rush - 100));
    const angry = ms > T.glare;
    const rush = between(ms, T.rush, T.clash);
    teams.forEach((team, side) => team.slice(1, 4).forEach((who, i) => { // ワーッと飛び出してくる仲間
      if (rush > 0) drawOne(pen, img, who, { x: mirror(-60 - i * 14 + (RUN[i][0] + 60 + i * 14 + 30) * rush, side), ground: RUN[i][1], face: 'kiai', stepMs: ms + i * 50, hands: { left: [-21, -26 + wave * 4], right: [21, -26 - wave * 4] } });
    }));
    const grown = ease(between(ms, T.pop, T.pop + 240));
    teams.forEach(([who], side) => {
      const isHit = side === hitSide;
      const popped = ms >= T.pop;
      const dizzy = isHit && !angry;
      const x = mirror(58 + 24 * near + 9 * rush, side);
      const shake = angry && rush === 0 ? Math.round(Math.sin(ms / 26) * 1.5) : 0;
      if (dizzy) drawOrbit(pen, x, 96, ms, true);
      drawOne(pen, img, who, {
        x: x + shake + (dizzy ? Math.sin(ms / 120) * 3 : 0), ground: 174, angle: dizzy ? Math.sin(ms / 160) * 7 : 0, face: dizzy ? 'cry' : angry ? 'kiai' : 'shock', stepMs: near > 0 && near < 1 ? ms * 0.6 : null,
        bump: isHit && popped ? 0.35 + 0.65 * grown : 0, hands: dizzy ? { left: [-20, -30], right: [20, -30] } : angry ? { left: [-20, 4], right: [20, 4] } : { left: [-18, -10], right: [18, -10] },
      });
      if (dizzy) drawOrbit(pen, x, 96, ms, false);
      if (!isHit && !angry) drawSweat(pen, x, 112, ms);
    });
    if (angry && rush === 0) for (let i = 0; i < 7; i++) pen.rect(90 + i * 5, 130 + Math.round(Math.sin(i * 2.1 + ms / 60) * 6), 94 + i * 5, 133 + Math.round(Math.sin(i * 2.1 + ms / 60) * 6), i % 2 ? [255, 220, 70] : [255, 255, 250]); // ぶつかる視線の火花
    return img;
  }

  if (ms < T.line) {
    const frozen = ms >= T.whistle;
    const share = frozen ? 1 - ease(between(ms, T.whistle + 60, T.whistle + 380)) : 0.55 + 0.45 * ease(between(ms, T.clash, T.clash + 260));
    if (frozen) TANGLE.forEach(([x, ground, angle], n) => { // ぴたっと止まった、もつれた形
      const [side, i] = [n < 3 ? 0 : 1, n % 3];
      const who = teams[side][i];
      if (who) drawOne(pen, img, who, { x, ground, angle, face: 'shock', ...bumpOf(side, i), hands: i % 2 ? { left: [-25, -12], right: [20, -30] } : { left: [-22, -30], right: [26, -4] } });
    });
    if (share > 0) {
      const clock = frozen ? T.whistle : ms;
      const poke = Math.floor((clock - T.clash) / 260);
      for (const k of [0, 1]) { // 玉の中から、かわるがわる顔や手が出る
        const side = (poke + k) % 2;
        const who = teams[side][(poke + k * 2) % teams[side].length];
        const out = Math.sin(Math.PI * (((clock - T.clash) % 260) / 260));
        const where = [[-52, -34, -40], [50, -36, 42], [-64, 2, -75], [62, 4, 78], [0, -54, 4]][(poke * 2 + k * 3) % 5];
        if (who && !frozen) drawOne(pen, img, who, { x: 105 + where[0] * (0.5 + 0.5 * out), ground: 176 + where[1] * (0.3 + 0.7 * out), angle: where[2], face: ['shock', 'kiai', 'cry'][poke % 3], ...bumpOf(side, (poke + k * 2) % teams[side].length), hands: { left: [-22, -26], right: [22, -26] } });
      }
      drawCloud(pen, 105, 148, clock, share);
    }
    if (!frozen) for (let i = 0; i < 9; i++) { // 飛び出す帽子・グラブ・下駄・球・星
      const q = ((ms - T.clash) / 760 + i / 9) % 1;
      if (ms - T.clash < (i / 9) * 300) continue;
      const way = Math.cos(i * 2.3 + Math.floor((ms - T.clash) / 760 + i / 9));
      const [x, y] = [Math.round(105 + way * 112 * q), Math.round(136 - 230 * q * (1 - q) * (0.7 + (i % 3) * 0.2) + 34 * q)];
      const turn = Math.floor(ms / 80) + i;
      if (i % 5 === 0) drawCap(pen, x, y, turn % 4, { cap: OWN_CAP.main, capShade: OWN_CAP.shade }, 4);
      else if (i % 5 === 1) drawCap(pen, x, y, turn % 4, { cap: capOf(img.rival).main, capShade: capOf(img.rival).brim }, 4);
      else if (i % 5 === 2) drawOpenGlove(pen, x, y, turn % 2 ? 1 : -1);
      else if (i % 5 === 3) drawGeta(pen, x, y, turn);
      else if (i % 2) drawBall(pen, x, y, 4);
      else drawStar(pen, x, y, 6);
    }
    if (frozen) { // 球審が割って入って、笛を吹く
      const come = ease(between(ms, T.whistle - 1, T.whistle + 120));
      drawUmpire(pen, 105, 0, { call: 'safe', sinceMs: 300 * come }, true);
      for (let i = 0; i < 12; i++) { // ピーーッ！ の線
        const q = ((ms - T.whistle) / 260) % 1;
        const angle = (i * Math.PI) / 6;
        if (ms < T.whistle + 520) for (let r = 34 + 22 * q; r < 46 + 22 * q; r += 1) pen.rect(Math.round(105 + Math.cos(angle) * r), Math.round(72 + Math.sin(angle) * r * 0.8), Math.round(105 + Math.cos(angle) * r) + 2, Math.round(72 + Math.sin(angle) * r * 0.8) + 2, [255, 252, 238]);
      }
    }
    return img;
  }

  // 整列して、おじぎ。1人ずつ、相手の帽子をかぶってしまっている
  const gather = ease(between(ms, T.line, T.line + 320));
  const bow = ease(between(ms, T.bow - 120, T.bow + 80)) * (1 - ease(between(ms, T.rise, T.rise + 180)));
  drawUmpire(pen, 105, 0, null, true);
  const swapped = teams.map((team) => team.findIndex((who, i) => i > 0 && hasCap(who)));
  teams.forEach((team, side) => team.slice(0, 3).map((who, i) => [who, i]).reverse().forEach(([who, i]) => {
    const [fromX, fromGround] = TANGLE[side * 3 + i];
    const place = 2 - i; // 打者と投手が、まん中寄り
    const isSwapped = swapped[side] === i;
    const notices = isSwapped && ms > T.notice;
    const x = fromX + (mirror(LINE[place], side) - fromX) * gather;
    drawOne(pen, img, who, {
      x, ground: Math.round(fromGround + (178 - fromGround) * gather), face: notices ? 'shock' : 'base', bend: Math.round(7 * bow), headY: Math.round(13 * bow), stepMs: gather < 1 ? ms : null,
      isSwapped, ...bumpOf(side, i), hop: notices ? Math.round(8 * Math.sin(Math.PI * between(ms, T.notice, T.notice + 240))) : 0,
      hands: notices ? { left: mix(REST.left, [-20, -32], 1), right: mix(REST.right, [20, -32], 1) } : { left: [-15, 15], right: [15, 15] },
    });
    if (notices) { drawNotice(pen, Math.round(x), 90, between(ms, T.notice, T.notice + 120)); drawSweat(pen, Math.round(x), 112, ms); }
  }));
  if (gather < 1) drawDust(pen, 105, 180, ms - T.line, 1, 8);
  return img;
}
addCheers({ brawl: { compose: composeBrawl, ms: BRAWL_MS } });
