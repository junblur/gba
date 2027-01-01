// 四人の丼勝負の演出の順番。仮の時計で進め、早送りのときは時計だけを速くする
import { bolt, burst, createArcs, createBoss, dotLine, drawDie, drawMate, drawNumber, drawShield, drawSparks, drawStreaks, drawWord, H, isStill, makeSparks, makeStreaks, paintOver, rand, W, wob } from './bowl_art.js';

export const SLOT = (n) => 36 + 67 * n; // 味方の立つ所。体力札の真上
const PLAIN_FOOT = 214; // 通常の審判の足元
const SPOTS = { one: { chest: { x: 137, y: 168 }, hands: 172 }, two: { chest: { x: 139, y: 128 }, hands: 142 } }; // 敵の胸と、稲妻の出る手の高さ
const DICE_X = { 2: [-26, 26], 3: [-46, 0, 46] }; // 丼の中で、サイコロが止まる所
const FAIL_COLORS = { slip: ['#e8eef6', '#26344c'], spill: ['#ffe08c', '#5a2410'] };
const HURRY = 3.2; // 早送りの速さ

// art は { bg: 二面の背景の並び, night, umpire, boss, abilities, bowl, … }、level は 'one'（通常の審判）か 'two'（真の姿）、play は音を鳴らす
export function createStage(canvas, art, level, play) {
  const isFirst = level === 'one';
  const spot = SPOTS[level];
  const g = canvas.getContext('2d'); g.imageSmoothingEnabled = false;
  const drawPlain = createBoss(art.umpire, { isPlain: true, foot: PLAIN_FOOT }); const drawTrue = createBoss(art.boss); const shadow = paintOver(art.boss, '#12040a'); const drawArcs = createArcs(); const cache = new Map(); const tinted = (img, color) => { if (!cache.has(img)) cache.set(img, {}); const kept = cache.get(img); kept[color] ??= paintOver(img, color); return kept[color]; }; const goldSeven = paintOver(art.seven, '#fff0b4'); const darkSeven = paintOver(art.seven, '#40040a'); const redTwo = paintOver(art.two, '#e81e22'); const darkTwo = paintOver(art.two, '#120004');
  const look = { moon: 0, rage: 0, rise: isFirst ? 0 : null, calm: false, gap: false, lead: null, dim: 0, shake: 0, boss: {}, mate: {}, isOver: false, mates: [], front: 0 }; const feet = [259, 259, 259, 259]; const leadOf = () => look.lead ?? look.front; const LEAP_X = 137; const leaps = [0, 0, 0, 0]; const frontX = () => (look.lead === null ? SLOT(look.front) : LEAP_X); // lead は、札を貸して前に飛び出した控え
  let [clock, last, speed, tasks, isLive] = [0, 0, 1, [], true];

  // ms の間、毎コマ draw(0→1) を呼ぶ。終わると約束がかなう
  const run = (ms, draw = () => {}, layer = 'front') => new Promise((done) => { tasks = [...tasks, { from: clock, ms, draw, layer, done }]; });
  const ease = (k) => 1 - (1 - k) ** 3;
  const big = (img, edge, x, y, size) => { const s = Math.round(size); const at = [Math.round(x - s / 2), Math.round(y - s / 2)]; [[-4, 0], [4, 0], [0, -4], [0, 4], [4, 4], [6, 6]].forEach(([dx, dy]) => g.drawImage(edge, at[0] + dx, at[1] + dy, s, s)); g.drawImage(img, ...at, s, s); };
  const seam = (x, y, r, k) => { const n = 44; for (let m = 0; m < n * k; m += 1) { const a = m / n * Math.PI * 2 - Math.PI / 2; const [px, py] = [x + Math.cos(a) * r, y + Math.sin(a) * r]; [0.7, -0.7].forEach((e) => dotLine(g, px, py, px + Math.cos(a + e) * 8, py + Math.sin(a + e) * 8, 2, '#ec4636')); } };

  // 隙。胸の縫い目が縦に裂けて、中から金色の光がもれる。切れた糸が、両側に残る
  function drawTear(x, y, open) {
    const half = 24;
    for (let dy = -half; dy <= half; dy += 2) {
      const bend = Math.round(Math.sin(dy / 9) * 3); const w = Math.round(open * (1 - (dy / half) ** 2)); if (w < 1) continue;
      [[w + 3, '#2a0208'], [w, '#ff9a2a'], [Math.max(0, w - 3), '#ffe27a']].forEach(([r, color]) => { if (r) { g.fillStyle = color; g.fillRect(x + bend - r, y + dy, r * 2, 2); } });
      if (dy % 10 === 0) [-1, 1].forEach((side) => dotLine(g, x + bend + side * (w + 2), y + dy, x + bend + side * (w + 10), y + dy - 5, 2, '#ff4a3c'));
    }
  }
  // 背景と敵。look.rise は変形の進み具合（0 は通常の審判、0→1 で影が伸びる、null は真の姿）
  function drawFoe(now, draw) {
    const mood = { ...look.boss, calm: look.calm, rage: look.rage };
    if (look.rise === null) { g.drawImage(art.bg[look.moon], 0, 0); draw('behind');
      if (!look.gap) { drawTrue(g, now, mood); if (!look.isOver) drawArcs(g, now, look); return; }
      const sway = isStill ? 0 : Math.round(Math.sin(now / 420) * 5); // 隙。体が沈んでふらつき、胸の縫い目が金色に開く
      drawTrue(g, now, { ...mood, calm: true, isClean: true, scale: 0.94 * (mood.scale ?? 1), dx: (mood.dx ?? 0) + sway, dy: (mood.dy ?? 0) + 10 });
      if (look.dim < 0.3) drawTear(spot.chest.x + sway, spot.chest.y + 18, isStill ? 7 : 7 + Math.round(Math.sin(now / 180))); return; }
    g.drawImage(art.night, 0, 0); g.globalAlpha = look.rise; g.drawImage(art.bg[0], 0, 0); g.globalAlpha = 1; draw('behind');
    if (look.rise === 0) { drawPlain(g, now, mood); return; }
    const high = 0.48 + 0.52 * look.rise; const wide = 0.6 + 0.4 * look.rise; const [w, h] = [Math.round(shadow.width * wide), Math.round(shadow.height * high)]; const sway = isStill ? 0 : Math.round(Math.sin(now / 60) * 3 * (1 - look.rise));
    g.drawImage(shadow, Math.round(137 - w / 2) + sway, Math.round(PLAIN_FOOT + 20 * look.rise - h), w, h);
  }
  function frame(now) {
    if (!isLive) return;
    const dt = Math.min(50, now - last); last = now; clock += dt * speed;
    const live = tasks; const draw = (layer) => live.filter((task) => task.layer === layer).forEach(({ from, ms, draw: paint }) => paint(Math.min(1, (clock - from) / ms)));
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    if (look.shake > 0 && !isStill) g.translate(Math.round(rand(-look.shake, look.shake)), Math.round(rand(-look.shake, look.shake) * 0.6));
    drawFoe(now, draw);
    // 味方4人。控えは手前で少し暗く、倒れた人は影になる。前衛を最後に描く
    const order = look.mates.map((_, n) => n).sort((a, b) => (a === leadOf()) - (b === leadOf()));
    order.forEach((n) => {
      const { img, rate: hp, isDown, pace, lag } = look.mates[n]; const isLead = n === look.lead; const isFront = isLead || (n === look.front && look.lead === null); leaps[n] += ((isLead ? 1 : 0) - leaps[n]) * (isStill ? 1 : Math.min(1, dt * speed * 0.008)); const slotX = SLOT(n) + (LEAP_X - SLOT(n)) * leaps[n]; const hop = Math.sin(leaps[n] * Math.PI) * 34; const act = n === leadOf() ? look.mate : {}; const goal = isLead ? 240 : isFront && !isDown ? 246 : 259; feet[n] += (goal - feet[n]) * (isStill ? 1 : Math.min(1, dt * speed * 0.009));
      const breath = (hp > 0.5 ? 2600 : hp > 0.2 ? 1700 : 950) * pace; const tint = act.red ? { img: tinted(img, '#ff3c32'), a: act.red } : isDown ? { img: tinted(img, '#16060c'), a: 0.86 } : isFront ? null : { img: tinted(img, '#16060c'), a: 0.34 };
      drawMate(g, img, Math.round(slotX) + (act.dx ?? 0), Math.round(feet[n] - hop) + (isDown ? 3 : 0), now + lag + n * 640, { rate: breath, hold: look.calm || isDown, dy: act.dy ?? 0, tint });
      if (isFront && !isDown) { const y = Math.round(feet[n]); g.fillStyle = '#ffcc5c'; [[-20, 1], [14, 1]].forEach(([dx, dy]) => { g.fillRect(Math.round(slotX) + dx, y + dy, 6, 2); }); }
    });
    draw('middle'); if (look.dim > 0) { g.fillStyle = `rgba(8,2,8,${look.dim})`; g.fillRect(-9, -9, W + 18, H + 18); } draw('front');
    const ended = live.filter(({ from, ms }) => clock - from >= ms); tasks = tasks.filter((task) => !ended.includes(task)); ended.forEach(({ done }) => done());
    requestAnimationFrame(frame);
  }
  requestAnimationFrame((now) => { last = now; frame(now); });

  const fade = async (to, ms) => { const from = look.dim; await run(ms, (k) => { look.dim = from + (to - from) * k; }); };
  const shake = (power, ms) => run(ms, (k) => { look.shake = k < 1 ? power * (1 - k) : 0; });
  const sparks = (x, y, n, power, colors, ms = 700) => { const list = makeSparks(x, y, n, power, colors); return run(ms, (k) => drawSparks(g, list, k)); };
  const number = (text, x, y, kind, ms = 1100) => run(ms, (k) => drawNumber(g, String(text), x, y, kind, k));

  // ---- 丼。最後の1つをじらす。三つ振ったときは、spareAt の1つが暗くなり、使う2つが金色に光る。isSpill は、1つが丼から飛び出す
  async function bowl(dice, { isTease = false, isBlack = false, isFoe = false, spareAt = null, isSpill = false }) { // 敵の丼は黒く、上から下りてくる
    const side = isFoe ? -1 : 1; const ware = isFoe ? art.bowl_black : art.bowl; const [cx, cy] = [137, 158];
    const last = dice.length - 1; const end = isTease ? 2300 : 1150; const stops = dice.map((_, n) => (n === last ? end : 620 + n * 260)); const turns = dice.map((_, n) => (n < last ? rand(1.6, 2.1) : isTease ? 2.9 : 2.2));
    const faces = dice.map(() => 1); const hopped = dice.map(() => 0); const landed = dice.map(() => false); const isUsed = (n) => n !== spareAt; const flying = spareAt === last ? last - 1 : last;
    const paintDie = (ms, y, face, n) => {
      const k = Math.max(0, Math.min(1, ms / stops[n])); const settle = 1 - k; const a = turns[n] * Math.PI * 2 * ease(k) + n * Math.PI * 2 / dice.length; const home = [cx + DICE_X[dice.length][n], y - 14 + (n % 2) * 3];
      const step = 55 + k * k * (isTease && n === last ? 260 : 110); if (k < 1 && ms - hopped[n] > step) { hopped[n] = ms; faces[n] = 1 + Math.floor(rand(0, 6)); } if (k >= 1) faces[n] = face;
      if (k >= 1 && !landed[n]) { landed[n] = true; play('settle'); }
      const enter = Math.max(0, 1 - ms / 200) * 130 * side; const hop = isStill ? 0 : Math.abs(Math.sin(k * (n ? 15 : 10))) * 30 * settle; const out = isSpill && n === flying ? Math.max(0, Math.min(1, (ms - end - 120) / 620)) : 0;
      const [x, top] = [home[0] + Math.cos(a) * (isStill ? 0 : 52) * settle + 78 * out, home[1] + Math.sin(a) * (isStill ? 0 : 15) * settle - hop + enter + 74 * out * out - (isStill ? 0 : 70 * Math.sin(out * Math.PI))];
      const isDone = ms > end + 250; if (spareAt !== null && isDone && isUsed(n)) { g.fillStyle = '#ffd65a'; g.fillRect(Math.round(x) - 19, Math.round(top) - 19, 38, 38); }
      g.globalAlpha = isDone && !isUsed(n) ? 0.35 : 1; drawDie(g, art, faces[n], x, top, isBlack && isDone ? 'red' : isFoe ? 'black' : ''); g.globalAlpha = 1;
    };
    const paint = (ms, lift = 0) => {
      const y = cy + lift; g.fillStyle = 'rgba(6,0,4,.55)'; [[70, 40], [60, 44], [44, 48]].forEach(([w, dy]) => g.fillRect(cx - w, y + dy, w * 2, 4)); g.drawImage(ware, cx - 96, y - 40, 192, 88);
      dice.forEach((face, n) => paintDie(ms, y, face, n));
      if (!isSpill) dice.forEach((face, n) => { const from = spareAt === null ? stops[n] : end + 250; if (ms > from && isUsed(n)) drawNumber(g, String(face), cx + DICE_X[dice.length][n], y - 66, isBlack && ms > end + 250 ? 'two' : isFoe ? 'hurt' : 2, Math.min(1, (ms - from) / 500)); });
      if (isSpill && ms > end + 420) drawWord(g, 'ションベン', cx, 66 + (isStill ? 0 : Math.round(Math.abs(Math.sin((ms - end) / 90)) * -4)), 4, FAIL_COLORS.spill);
      const before = stops[last - 1]; if (ms > before && ms < end && isTease && !isStill) { const q = (ms - before) / (end - before); g.strokeStyle = '#ff6a4a'; g.globalAlpha = 0.35 + 0.45 * q; g.lineWidth = 2; const r = 118 - 62 * q; g.strokeRect(Math.round(cx - r), Math.round(y - 20 - r * 0.5), Math.round(r * 2), Math.round(r)); g.globalAlpha = 1; }
    };
    play('roll'); fade(0.6, 180); await run(240, (k) => paint(0, (isFoe ? -230 : 130) * (1 - ease(k)))); const total = end + (isSpill ? 1500 : isBlack || spareAt !== null ? 1000 : 620); if (isSpill) run(end + 560).then(() => play('swish'));
    await run(total, (k) => paint(k * total)); return run(160, (k) => paint(total, (isFoe ? -230 : 130) * k));
  }

  // ---- 出目 → 札の数字 → 倍率 → 足す分 を、1つずつ打ち込んで見せる
  async function calc({ dice, icon = null, num, times, extra = 0, isFoe = false }) {
    const beats = [0, 220, 480, 860]; const isSeven = times === 7 && !isFoe; const total = (extra ? 1560 : 1240) + (isSeven ? 520 : 0); const rays = makeStreaks(60, 62); const dust = makeSparks(142, 130, 70, 150, ['#ffffff', '#ffe27a', '#ff8a1e']); const heard = new Set(); const kind = `x${times}`; const look2 = isFoe ? 'hurt' : 2;
    fade(Math.max(look.dim, 0.68), 120);
    const beat = (n, ms, paint) => { const t = ms - beats[n]; if (t < 0) return; if (!heard.has(n)) { heard.add(n); play(`beat${n}`); if (n === 2 && times > 1) shake(isSeven ? 8 : times, isSeven ? 420 : 160); if (n === 2 && isSeven) play('crush'); } paint(Math.min(1, t / 520)); };
    return run(total, (k) => {
      const ms = k * total;
      beat(0, ms, (t) => { dice.forEach((face, n) => drawDie(g, art, face, 84 + n * 40, 66, isFoe ? 'black' : '')); drawNumber(g, `=${dice[0] + dice[1]}`, 184, 66, look2, t); });
      beat(1, ms, (t) => { if (icon !== null) g.drawImage(art.abilities, icon * 24, 0, 24, 24, 22, 118, 24, 24); drawNumber(g, String(num), 66, 130, look2, t); });
      beat(2, ms, (t) => { if (times > 1 && t < 0.35) { g.globalAlpha = 0.8 * (1 - t / 0.35); burst(g, 142, 130, 20 + times * 9); g.globalAlpha = 1; } if (isSeven) { const q = Math.min(1, (ms - beats[2]) / (total - beats[2])); drawStreaks(g, 142, 130, rays, 1 + q * 0.25); drawSparks(g, dust, q); } drawNumber(g, `×${times}`, 142, 130, kind, t); });
      if (extra) beat(3, ms, (t) => drawNumber(g, `${extra < 0 ? '-' : '+'}${Math.abs(extra)}`, 230, 134, 1, t));
    });
  }

  // ---- 控えの能力が、倍率に乗る。控えが光り、絵が倍率へ飛び込んで、数字が跳ね上がる
  function assist({ index, icon, num, from, to }) {
    const start = [SLOT(index), 226]; let isLanded = false; play('heal'); glow('#ffd65a', index);
    return run(1300, (k) => {
      const fly = Math.max(0, Math.min(1, (k - 0.22) / 0.26)); const isIn = fly >= 1; if (isIn && !isLanded) { isLanded = true; play('beat2'); shake(to, 220); }
      drawNumber(g, String(num), 66, 130, 2); if (isIn && k < 0.66) { g.globalAlpha = 0.9 * (1 - (k - 0.48) / 0.18); burst(g, 142, 130, 30 + to * 9); g.globalAlpha = 1; }
      drawNumber(g, `×${isIn ? to : from}`, 142, 130, `x${isIn ? to : from}`, isIn ? Math.min(1, (k - 0.48) / 0.3) : 1);
      if (!isIn) { const q = ease(fly); g.drawImage(art.abilities, icon * 24, 0, 24, 24, Math.round(start[0] + (142 - start[0]) * q - 24), Math.round(start[1] - 60 * Math.min(1, k / 0.2) + (130 - start[1] + 60) * q - 24), 48, 48); }
    });
  }
  // ---- 敵の隙。倍率の数字に金色のひびが走り、割れて、2段上の数字が飛び出す
  function breakOpen({ num, from, to }) {
    let isBroken = false; const shards = makeSparks(142, 130, 46, 130, ['#ffd65a', '#ffffff', '#ec4032']); const crack = [[30, -34], [14, -12], [28, 2], [10, 14], [22, 36]]; play('beat1');
    return run(1250, (k) => {
      const isOut = k > 0.34; if (isOut && !isBroken) { isBroken = true; play('crush'); shake(to, 300); }
      drawNumber(g, String(num), 66, 130, 2); drawNumber(g, `×${isOut ? to : from}`, 142, 130, `x${isOut ? to : from}`, isOut ? Math.min(1, (k - 0.34) / 0.3) : 1);
      if (!isOut) crack.slice(1).forEach(([x, y], n) => { if (k / 0.3 > n / 4) dotLine(g, 142 + crack[n][0], 130 + crack[n][1], 142 + x, 130 + y, 5, '#2a0208'); }); else drawSparks(g, shards, Math.min(1, (k - 0.34) / 0.5));
    });
  }
  // 大技のあと、敵がよろける
  const stagger = () => { look.gap = true; play('drum'); shake(3, 380); sparks(139, 236, 26, 70, ['#8a5c68', '#4a2830', '#ffd65a']); return run(420, (k) => { look.boss = k < 1 ? { dy: Math.round(-12 * (1 - ease(k))) } : {}; }); };
  // 一撃の空振り。「スカ」が、へろっと落ちる
  const slip = () => run(620, (k) => { g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; drawWord(g, 'スカ', 137 + (isStill ? 0 : Math.round(Math.sin(k * 9) * 12)), 84 + (isStill ? 0 : Math.round(46 * k * k)), 5, FAIL_COLORS.slip); g.globalAlpha = 1; });

  // ---- 二面の始まり。通常の審判に稲妻と縫い目が走り、影が伸びて、真の姿になる
  async function transform() {
    Object.assign(look, { calm: true, boss: { isClean: true } }); await run(700); play('thunder'); shake(2, 900);
    await run(1000, (k) => { const q = Math.ceil(k * 4); for (let n = 0; n < q; n += 1) if (isStill ? n === 0 : Math.floor(k * 22 + n) % 3) bolt(g, 137 + [-46, 40, -20, 58][n], 20, 137 + [-14, 12, 4, -6][n], 140 + n * 18, 2, 9); seam(137, 164, 58, Math.min(1, k * 1.2)); });
    play('drum'); shake(3, 1100); await run(1100, (k) => { look.rise = Math.max(0.01, ease(k)); if (!isStill && Math.floor(k * 16) % 4 === 0) bolt(g, 60 + 150 * k, 10, 137, 120, 1, 8); });
    play('crush'); Object.assign(look, { rise: null, calm: false }); shake(6, 520); sparks(137, 120, 70, 150, ['#ffffff', '#ffd65a', '#ec4032']);
    return run(420, (k) => { look.boss = k < 1 ? { flash: isStill ? 0.2 : 1 - k } : {}; });
  }

  // ---- 七。止まる→字→集中線
  async function seven(isFox = false) {
    await run(260); play(isFox ? 'fox' : 'bell'); fade(0.86, 120); const streaks = makeStreaks(90, 86); const dots = makeSparks(137, 112, 90, 170, ['#fff0aa', '#ffbe3c', '#ffffff']); shake(4, 300);
    return run(1250, (k) => {
      const far = isStill ? 1 : k < 0.15 ? 2.4 - k / 0.15 * 1.4 : 1 + k * 0.12; const into = isStill ? 1 : Math.min(1, k / 0.14); g.globalAlpha = k > 0.88 ? (1 - k) / 0.12 : 1; drawStreaks(g, 137, 112, streaks, far); seam(137, 112, 78, Math.min(1, k * 3.2)); drawSparks(g, dots, k);
      if (isFox) { const s = 9 - 5 * into; g.drawImage(art.fox, 26, 0, 26, 28, Math.round(137 - 13 * s), Math.round(112 - 14 * s), Math.round(26 * s), Math.round(28 * s)); } else big(goldSeven, darkSeven, 137, 112, 240 - 120 * into);
      g.globalAlpha = 1;
    });
  }

  // ---- こちらの攻撃。球は、球種どおりに曲がる
  const pathOf = (way) => { const [x, y] = [frontX(), 210]; const [dx, side, rise] = [139 - x, x < 137 ? 1 : -1, 210 - spot.chest.y]; return { // 0→1 を、飛ぶ位置に変える
    line: (k) => [x + dx * k, y - rise * k], drop: (k) => [x + dx * k, y - (rise + 42) * Math.min(1, k * 1.25) + (k > 0.72 ? ((k - 0.72) / 0.28) ** 2 * 56 : 0)],
    side: (k) => [x + dx * k - side * Math.sin(k ** 1.6 * Math.PI) * 62, y - (rise + 4) * k], jam: (k) => [x + dx * k + side * Math.sin(k ** 1.6 * Math.PI) * 66, y - (rise - 8) * k], miss: (k) => [x + side * 178 * k, y - 176 * k],
  }[way]; };
  async function fly(way, isHeavy, tone) {
    const path = pathOf(way); const isBat = tone === 'bat'; const colors = isBat ? ['#ffffff', '#ffe08c'] : ['#ffffff', '#a8d0ff'];
    run(160, (k) => { look.mate = { ...look.mate, dx: 5 * Math.sin(k * Math.PI), dy: -4 * Math.sin(k * Math.PI) }; });
    play(isBat ? 'bat' : 'throw'); if (isBat) run(200, (k) => { g.fillStyle = '#fff'; for (let m = 0; m < 16; m += 1) { const a = -2.6 + (m / 16) * 2.4 * Math.min(1, k * 2); g.fillRect(Math.round(frontX() + Math.cos(a) * 26), Math.round(220 + Math.sin(a) * 20), 3, 3); } }, 'middle');
    return run(isBat ? 260 : 460, (k) => { const tail = isBat ? 0.5 : 0.34; for (let m = 0; m <= 26; m += 1) { const at = k - tail * (1 - m / 26); if (at < 0) continue; const [x, y] = path(at); const s = Math.max(1, Math.round((m / 26) * (isHeavy ? 7 : 5) * (1.25 - at * 0.5))); g.fillStyle = m > 22 ? colors[0] : colors[1]; g.globalAlpha = 0.25 + 0.75 * m / 26; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); } g.globalAlpha = 1; }, 'middle');
  }
  async function hitBoss(damage, kind, isHeavy) {
    const power = { 1: 1, 2: 1.4, 3: 1.9, 4: 2.3, 5: 3.2, 6: 3.2, 7: 4.2, 8: 4.2, 9: 5 }[kind]; const isHuge = kind >= 5; const { x, y } = spot.chest; play(isHuge ? 'crush' : 'hit'); shake((isHeavy ? 3 : 1.5) * power, 220 + 90 * power); sparks(x, y, Math.round(26 * power), 70 + 34 * power, ['#ffffff', '#ffd65a', '#ec4032']);
    run(240, (k) => burst(g, x, y, (18 + 14 * power) * Math.min(1, k * 3)), 'middle'); if (isHuge) { const s = makeStreaks(70, 96); run(620, (k) => { g.globalAlpha = 1 - k; drawStreaks(g, x, y - 8, s, 1 + k * 0.3); g.globalAlpha = 1; }, 'behind'); }
    run(420, (k) => { look.boss = isStill ? { flash: Math.max(0, 0.2 - k) } : { ...look.boss, flash: Math.max(0, Math.min(0.6, 0.2 + 0.13 * power) - k * 1.4), scale: 1 - 0.022 * power * Math.sin(k * Math.PI), dx: Math.sin(k * 20) * power * (1 - k) }; if (k === 1) look.boss = {}; });
    return number(damage, isHuge ? 194 : 204, isHuge ? 62 : 92, kind >= 7 ? 7 : isHuge ? 5 : Math.min(3, kind), isHuge ? 1500 : 1050);
  }

  // ---- 敵の攻撃。守りの札なら、盾が出て「半減」
  async function hitMate({ damage, isGuarded, isSpecial }) {
    const x = frontX(); const y = 218; const aside = x < 170 ? 44 : -44; if (isGuarded) run(900, (k) => drawShield(g, x, y, k, k > 0.3), 'middle'); await run(isGuarded ? 180 : 60);
    play(isSpecial ? 'thunder' : 'bolt'); shake(isSpecial ? 7 : 2.5, isSpecial ? 620 : 260);
    if (isSpecial) run(640, (k) => { if (isStill ? k < 0.9 : Math.floor(k * 14) % 3 !== 2) [36, 103, 170, 237].forEach((to) => bolt(g, 137 + wob(-16, 16, to), 84, to, 244, to === x ? 4 : 2, 12)); });
    else run(260, () => bolt(g, x < 137 ? 92 : 184, spot.hands, x + 4, y - 14, 2, 8), 'middle');
    sparks(x, y - 6, isSpecial ? 60 : 24, 70, isGuarded ? ['#dcf4ff', '#78c8fa', '#ff785a'] : ['#ff5a46', '#ffb08c', '#ffffff'], 600);
    run(420, (k) => { look.mate = { red: isGuarded ? 0 : Math.max(0, 0.8 - k), dx: -Math.sin(Math.min(1, k * 2) * Math.PI) * (isSpecial ? 7 : 3) }; if (k === 1) look.mate = {}; });
    return number(damage, x + (isGuarded ? aside : 0), isGuarded ? 190 : 182, isGuarded ? 'weak' : isSpecial ? 'two' : 'hurt', 1050);
  }
  async function two() { // 音が消え、黒くなり、ボスが迫る
    play('drum'); fade(0.45, 200); run(900, (k) => { const s = isStill ? 0 : ease(Math.min(1, k * 1.6)); look.boss = { scale: 1 + 0.26 * s, dy: 30 * s }; });
    await run(900, (k) => { if (k > 0.25) big(redTwo, darkTwo, 137, 118, k < 0.4 && !isStill ? 190 - (k - 0.25) / 0.15 * 80 : 110); }); fade(0, 300); run(500, (k) => { look.boss = isStill ? {} : { scale: 1.26 - 0.26 * k, dy: 30 * (1 - k) }; if (k === 1) look.boss = {}; }); return null;
  }
  const parry = () => { play('hit'); sparks(137, 130, 50, 120, ['#ffffff', '#a8d0ff', '#ff4a40']); return run(420, (k) => { const [x, y] = [137 + 120 * k, 134 - 110 * k]; drawDie(g, art, 2, x, y, 'red'); }); };
  const glow = (color, index = look.front) => run(520, (k) => { for (let m = 0; m < 12; m += 1) { g.fillStyle = color; g.fillRect(Math.round(SLOT(index) - 22 + m * 4 + Math.sin(m * 9) * 3), Math.round(250 - ((k * 60 + m * 17) % 56)), 2, 4); } }, 'middle');
  const clear = () => { play('heal'); look.boss = { isClean: true }; return run(1500, (k) => { look.boss = k < 1 ? { isClean: true } : {}; }); }; // 一面で、赤い輪郭が一瞬だけ消える
  const melt = () => { play('bell'); look.isOver = true; return run(1800, (k) => { look.boss = { fade: 1 - 0.72 * k, dx: Math.round(Math.sin(k * 34) * 3), dy: Math.round(k * 7) }; }); };
  const fall = () => run(900, (k) => { look.dim = 0.66 * k; });
  const kneel = () => { play('drum'); return run(700, (k) => { look.mate = k < 1 ? { dy: Math.round(6 * k) } : {}; }); };
  return { look, run, fade, bowl, calc, assist, breakOpen, stagger, slip, transform, seven, fly, hitBoss, hitMate, two, parry, glow, melt, fall, kneel, clear, hurry: (isOn) => { speed = isOn ? HURRY : 1; }, stop: () => { isLive = false; tasks = []; } };
}
