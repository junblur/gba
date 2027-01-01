// 喜びと悔しさの場面。hero は決めた打者（進んだ塁の上）、escape は危機を脱した投手（マウンド）、victory は試合に勝った瞬間、
// regret は打たれた投手や、好機に倒れた打者。試合が続くあいだは1人だけで、仲間が寄ってくるのは、試合が終わったときだけ。試合の計算には影響しない
import { drawPlace } from './cheer_ground.js';
import { drawCatcherGear, drawCatcherMask } from './plate_gear.js';
import { lookOf } from './player_looks.js';
import { batterHead, composePark, handName, partName, penOf } from './duel_view.js';

const LENGTH_MS = { hero: 2300, escape: 2300, victory: 2900, regret: 2300 };
export const cheerMs = ({ kind, isOver }) => (isOver ? 2900 : LENGTH_MS[kind]);
export const CHEER_CUES = { hero: [['swing', 0.5, 420], ['cheer', 0.7, 500]], escape: [['swing', 0.5, 380]], victory: [['swing', 0.5, 380], ['mitt', 0.9, 1250], ['bigcheer', 0.7, 1300]], regret: [['heart', 0.5, 700]] }; // 音の名前・大きさ・時刻
export const CHEER_WORDS = { hero: '、決めた！', escape: '、危機を脱す！', victory: '、守り切った！', regret: '、無念……' };
const HERO_INNING = 4; // ここから先の勝ち越しなら、勝負どころでなくても囲む
const LATE_INNING = 7; // ここから先の好機に倒れたら、悔しがる
const CLOSE_RUNS = 3; // 点差がこれより開いていたら、危機脱出は見せない
const SCENE_W = 210; // せまく描いて、大きく見せる
const WAIST = 29; // 足元から、頭と胴の境目まで（duel_view.js と同じ）
export const GROUND = 172;
const CENTER = 105;
export const REST = { left: [-17, 15], right: [17, 15] }; // 首の付け根から見た、手の場所。left・right は画面の左右
const UP = { left: [-24, -26], right: [24, -26] };
const LAST_INNING = 9;
const CLAP_MS = 1250; // 投手と捕手の手が合う時刻

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const span = (ms, from, length) => ease(clamp01((ms - from) / length));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);
const bounce = (ms, from, height, beat = 150) => (ms < from ? 0 : Math.round(Math.abs(Math.sin((ms - from) / beat)) * height));

export function drawPerson(pen, { look, x, ground = GROUND, face = 'base', hop = 0, hands = REST, stepMs = null, headY = 0, bend = 0, footX = [0, 0], gear = false, rivalFace = undefined }) {
  const foot = ground - hop;
  const neck = foot - WAIST + bend; // bend は、ひざを曲げて沈んだ分
  const [near, far] = stepMs === null ? [0, 0] : [Math.max(0, Math.sin(stepMs / 65)) * 6, Math.max(0, -Math.sin(stepMs / 65)) * 6]; // 走る足
  pen.shadow(x, ground - 1, hop > 3 ? 22 : 28);
  pen.blit(`foot_left_${look}`, x - 9 + footX[0], foot - 1 - near);
  pen.blit(`foot_right_${look}`, x + 9 + footX[1], foot - 1 - far);
  pen.blit(partName('core_front', look), x, neck);
  if (gear) drawCatcherGear(pen, x, neck, foot, { spread: 11, isRival: look === 'rival' });
  pen.blit(batterHead(look, face, false, rivalFace), x, neck + headY);
  if (gear) drawCatcherMask(pen, x, neck + headY, look === 'rival');
  for (const side of ['left', 'right']) pen.blit(handName(side, look, rivalFace), x + hands[side][0], neck + hands[side][1]);
}

// こぶしを低くため、突き上げる
function pump(ms, from) {
  const low = [15, 20];
  const down = span(ms, from, 260);
  const up = span(ms, from + 300, 130);
  return { left: mix(REST.left, [-20, 8], down), right: mix(mix(REST.right, low, down), [23, -38], up), headY: Math.round(4 * down * (1 - up)), isUp: up > 0.6 };
}

function drawRays(img, share, color) {
  if (share <= 0) return;
  const [cx, cy] = [img.w / 2, 120];
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      const angle = Math.atan2(y - cy, x - cx) / Math.PI;
      if (((angle * 11 + 22) % 2) >= 1) continue;
      const i = (y * img.w + x) * 4;
      for (let k = 0; k < 3; k++) img.data[i + k] += (color[k] - img.data[i + k]) * share;
    }
  }
}

function drawSpark(pen, x, y, ms) {
  if (ms < 0 || ms > 260) return;
  const reach = 6 + ms / 14;
  for (let i = 0; i < 8; i++) {
    const [dx, dy] = [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)];
    for (let r = reach * 0.45; r < reach; r += 1.5) pen.rect(x + dx * r - 1, y + dy * r - 1, x + dx * r + 1, y + dy * r + 1, [255, 246, 190]);
  }
}

// サヨナラ勝ち。左右と奥から仲間が駆けてきて、とび上がって喜ぶ
function paintRush(pen, ms, mates) {
  [[-30, 34, 20, 700], [240, 178, 20, 820], [-30, 66, 32, 980], [240, 146, 32, 1100]].forEach(([from, to, up, at], i) => {
    const look = mates[i % mates.length];
    const near = clamp01((ms - at) / 720);
    if (!look || near <= 0) return;
    drawPerson(pen, { look, x: Math.round(from + (to - from) * near), ground: GROUND - up, face: near < 1 ? 'smirk' : 'kiai', stepMs: near < 1 ? ms : null, hop: near < 1 ? 0 : bounce(ms, at + 720, 10, 120 + i * 9), hands: near < 1 ? REST : UP });
  });
}

// 1人で、こぶしを突き上げて叫び、そのこぶしを味方の席へ向ける
function paintHero(pen, ms, { main, mates, isOver }) {
  if (isOver) paintRush(pen, ms, mates);
  const { isUp, headY, ...hands } = pump(ms, 120);
  const point = span(ms, 1500, 240);
  drawPerson(pen, { look: main, x: CENTER, face: isUp && ms < 1450 ? 'kiai' : isUp ? 'smirk' : 'base', hop: isUp && ms < 1250 ? bounce(ms, 500, 12, 120) : 0, hands: { left: hands.left, right: mix(hands.right, [29, -6], point) }, headY: headY + Math.round(2 * Math.sin(Math.PI * clamp01((ms - 1800) / 320))) });
}

// 腰のわきへこぶしを引いて2度ほえ、味方の席へ引きあげる
function paintEscape(pen, ms, { main }) {
  const pull = (from) => span(ms, from, 110) * (1 - span(ms, from + 420, 200));
  const raise = Math.max(span(ms, 120, 220) * (1 - span(ms, 340, 90)), span(ms, 900, 160) * (1 - span(ms, 1060, 90)));
  const tight = Math.max(pull(340), pull(1060));
  const leave = Math.max(0, ms - 1800);
  drawPerson(pen, {
    look: main, x: Math.round(CENTER - leave * 0.17), stepMs: leave > 0 ? ms : null, face: tight > 0.4 ? 'kiai' : ms > 600 ? 'smirk' : 'base', bend: Math.round(4 * tight), headY: Math.round(3 * tight),
    hands: leave > 0 ? { left: [-19, 4], right: [19, 4] } : { left: mix(REST.left, [-19, 8], tight), right: mix(mix(REST.right, [22, -20], raise), [15, 9], tight) },
  });
}

// 試合に勝った瞬間。捕手と手を打ち合わせ、内野の仲間も集まる
function paintVictory(pen, ms, { main, catcher, mates }) {
  const { isUp, headY, ...hands } = pump(ms, 80);
  const q = clamp01((ms - 520) / (CLAP_MS - 620));
  const x = Math.round(245 - 107 * q);
  const reach = span(ms, CLAP_MS - 200, 180);
  const after = span(ms, CLAP_MS + 260, 220);
  const palm = [105.5, GROUND - 68]; // 2人の手が合う所
  const toPalm = (from, center, neck) => mix(from, [palm[0] - center, palm[1] - neck], reach);
  mates.slice(0, 2).forEach((look, i) => { // 奥から、内野の仲間も駆けてくる
    const near = clamp01((ms - 1050 - i * 160) / 700);
    if (near > 0) drawPerson(pen, { look, x: Math.round(i ? 235 - 52 * near : -25 + 54 * near), ground: GROUND - 20, face: 'smirk', stepMs: near < 1 ? ms : null, hop: near < 1 ? 0 : bounce(ms, 1750 + i * 160, 7), hands: near < 1 ? { left: [-19, 4], right: [19, 4] } : UP });
  });
  const pitcherX = 73;
  const hop = after > 0 ? bounce(ms, CLAP_MS + 300, 8, 155) : 0;
  const neck = GROUND - WAIST;
  drawPerson(pen, { look: main, x: pitcherX, face: isUp ? (ms < 1050 ? 'kiai' : 'smirk') : 'base', hop: after > 0 ? hop : isUp && ms < 900 ? bounce(ms, 420, 6, 150) : 0, headY, hands: { left: mix(hands.left, UP.left, after), right: mix(toPalm(hands.right, pitcherX, neck), UP.right, after) } });
  if (q > 0) drawPerson(pen, { look: catcher, x, gear: true, face: ms > CLAP_MS - 100 ? 'kiai' : 'smirk', stepMs: q < 1 ? ms : null, hop: after > 0 ? bounce(ms, CLAP_MS + 340, 8, 145) : 0, hands: { left: mix(toPalm([-19, 4], x, neck), UP.left, after), right: mix([19, 4], UP.right, after) } });
  drawSpark(pen, ...palm, ms - CLAP_MS);
}

const BASES = { single: 'first', walk: 'first', error: 'first', double: 'second', triple: 'third' }; // 打者が進んだ塁。本塁打や犠飛は、本塁の前

// どの場面を、どこで見せるか。{ kind, place }。turn は勝負どころ（turning_point.js）。なければ null
export function cheerOf(play, turn) {
  if (!play) return null;
  const { inningNum, isOwnBatting, isHome = false, outsAfter, isPinch, runs, leadBefore } = play;
  const isLastOut = inningNum >= LAST_INNING && outsAfter >= 3 && leadBefore + runs < 0; // 打つ側が、負けたまま最後のアウトになった
  const isStranded = outsAfter >= 3 && isPinch && runs === 0; // 走者を残して、回が終わった
  if (!isOwnBatting) {
    if (isLastOut) return { kind: 'victory', place: 'mound', isOver: true };
    if (turn?.tone === 'bad') return { kind: 'regret', place: 'mound', isOver: turn.id === 'sayonara' };
    return isStranded && Math.abs(leadBefore) <= CLOSE_RUNS ? { kind: 'escape', place: 'mound' } : null;
  }
  if (isHome && isLastOut) return { kind: 'regret', place: play.kind === 'strikeout' ? 'home' : 'first', isOver: true };
  if (turn?.tone === 'good' || (inningNum >= HERO_INNING && leadBefore <= 0 && leadBefore + runs > 0)) return { kind: 'hero', place: BASES[play.kind] ?? 'home', ...(turn?.id === 'sayonara' ? { isOver: true } : {}) };
  return isStranded && inningNum >= LATE_INNING && leadBefore <= 0 && leadBefore >= -CLOSE_RUNS ? { kind: 'regret', place: play.kind === 'strikeout' ? 'home' : 'first' } : null;
}

// 出る人の絵。仲間は、決めた人のほかから選ぶ
export function castOf(play, team) {
  const mates = team.filter(({ id }) => id !== play.ownMemberId && id !== play.ownCatcherId).map(({ id }) => lookOf(id));
  const main = lookOf(play.ownMemberId);
  return { main, catcher: play.isOwnBatting ? null : lookOf(play.ownCatcherId), mates };
}

// うつむいて、こぶしを固くにぎる。サヨナラ負けのときだけ、仲間が来て、肩に手を置く
function paintRegret(pen, ms, { main, catcher, mates, isOver }) {
  const sink = span(ms, 480, 520);
  const grip = ms > 1050 && ms < 1750 ? Math.round(Math.sin(ms / 24)) : 0; // にぎったこぶしが、ふるえる
  const friend = isOver && (catcher ?? mates[0]);
  const q = clamp01((ms - 1200) / 850);
  const pat = span(ms, 2080, 240);
  drawPerson(pen, { look: main, x: friend ? CENTER - 12 : CENTER, face: sink < 0.4 ? 'shock' : 'base', bend: Math.round(3 * sink), headY: Math.round(7 * sink), hands: { left: mix(REST.left, [-16, 18 + grip], sink), right: mix(REST.right, [16, 18 - grip], sink) } });
  if (friend && q > 0) drawPerson(pen, { look: friend, x: Math.round(240 - 92 * q), gear: Boolean(catcher), stepMs: q < 1 ? ms * 0.5 : null, headY: Math.round(2 * pat), hands: { left: mix(REST.left, [-35, 4], pat), right: REST.right } });
}

const PAINT = { hero: paintHero, escape: paintEscape, victory: paintVictory, regret: paintRegret };
// 投球の画角のまま見せる場面。comic_view.js が足す。{ 名前: { compose, ms } }
const COMPOSERS = {};
export const addCheers = (scenes) => Object.entries(scenes).forEach(([kind, { compose, ms }]) => { COMPOSERS[kind] = compose; LENGTH_MS[kind] = ms; });

// 悔しい場面は、日がかげったように暗くする
function dim(img, share) {
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] *= 1 - 0.26 * share;
    img.data[i + 1] *= 1 - 0.22 * share;
    img.data[i + 2] *= 1 - 0.1 * share;
  }
}

export function composeCheer({ kind, place, enemyTeam, ...cast }, ms) {
  if (COMPOSERS[kind]) return COMPOSERS[kind]({ enemyTeam, ...cast }, ms);
  const img = composePark(SCENE_W, enemyTeam);
  const pen = { ...penOf(img) };
  drawPlace(pen, place, enemyTeam, { width: img.w, height: img.h, ground: GROUND, bagX: CENTER - (cast.isOver && kind === 'regret' ? 12 : 0) });
  if (kind === 'regret') dim(img, span(ms, 300, 500));
  else drawRays(img, 0.34 * span(ms, kind === 'victory' ? CLAP_MS : 420, 160), [255, 226, 110]);
  pen.dyed(null, (blit) => {
    pen.blit = blit;
    PAINT[kind](pen, ms, cast);
  });
  return img;
}

// 試合の絵の上に重ねて見せる。終わるか、押したら onEnd
export function showCheer(stage, { kind, title, fromMs = 0, ...scene }, onEnd) {
  const doc = stage.ownerDocument;
  const layer = doc.createElement('div');
  layer.className = 'ch-layer';
  layer.innerHTML = '<canvas></canvas><b></b>';
  layer.querySelector('b').textContent = title; // 名前は、選手が自由に付けられる
  const canvas = layer.querySelector('canvas');
  const context = canvas.getContext('2d');
  let startMs = null;
  let frameId = null;
  const close = () => {
    cancelAnimationFrame(frameId);
    layer.remove();
  };
  const finish = () => {
    close();
    onEnd();
  };
  const tick = (nowMs) => {
    startMs ??= nowMs - fromMs;
    const ms = nowMs - startMs;
    if (ms >= cheerMs({ kind, ...scene })) return void finish();
    const image = composeCheer({ kind, ...scene }, ms);
    if (canvas.width !== image.w) Object.assign(canvas, { width: image.w, height: image.h });
    context.putImageData(new ImageData(image.data, image.w, image.h), 0, 0);
    frameId = requestAnimationFrame(tick);
  };
  layer.addEventListener('click', (event) => {
    event.stopPropagation();
    finish();
  });
  stage.append(layer);
  frameId = requestAnimationFrame(tick);
  return { finish, close };;
}
