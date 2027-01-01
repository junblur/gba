// 球場の地面のくせで、打球が変わる場面の絵。甲板の揺れ・埋めた穴・氷・雪や砂で見失う球・ぬかるみ・土嚢の柵。comic_view.js の枠で見せる。
// 球が曲がる向き（side: 1 は画面の右）や、落ちる所（isFront: 野手の手前）は、上からの画面（fielding.js の quirk）に合わせる。左・右は、どちらの絵も同じ
import { drawPerson, GROUND, REST } from './cheer.js';
import { INK, BALL, STAR, between, ease, drawBall, drawOrbit, drawSweat, drawFlash, gloveSide, drawFielder, drawTilted, approach, startX, drawChasing, lookUp, flyY, drawFlyShadow, drawFlyBall, UP, DOWN, HEAD_TOP, handsTo } from './comic_parts.js';
import { paintBarrel } from './deck_view.js';
import { fenceColor } from './fence_art.js';

export const LURCH_MS = 760; // 船が傾く・穴ではねる・足がすべる・球が泥にうまる時刻
const CRASH_AT = 1300; // 土嚢に突っこむ時刻
const W_HALF = 105;
const SOIL = [[150, 106, 64], [116, 78, 46], [82, 54, 34], [52, 34, 24]]; // 穴を埋めた土
const ICE = [[116, 160, 192], [168, 210, 234], [240, 252, 255]];
const MUD = [[176, 134, 98], [122, 84, 56], [82, 54, 38]];
const BAG = [[222, 198, 146], [190, 162, 110]];
const SPOTS = [[-15, -30, 5], [9, -36, 4], [16, -22, 5], [-4, -19, 3], [-20, -18, 3], [2, -28, 2], [-6, 5, 4], [8, 9, 3]]; // 泥のつく所（首の付け根から）
export const QUIRK_MS = { slip: 2700, lost: 2900, stuck: 3000, crash: 3500 }; // 見せる長さ。ほかは 2500
export const QUIRK_HIT = { crash: CRASH_AT }; // 文字を出す時刻。ほかは LURCH_MS
export const QUIRK_SOUNDS = { sway: 'donlow', hop: 'don', slip: 'swing', lost: 'murmur', stuck: 'mitt', crash: 'don' };
export const leanAt = (ms) => ease(between(ms, LURCH_MS - 260, LURCH_MS + 120)) * (1 - ease(between(ms, LURCH_MS + 900, LURCH_MS + 1500))); // 船の傾き

function drawQuestion(pen, x, y, ms) { // 「？」
  const top = Math.round(y + Math.sin(ms / 120) * 2);
  const dots = [[1, 0], [2, 0], [3, 0], [0, 1], [4, 1], [4, 2], [3, 3], [2, 4], [2, 5], [2, 7]];
  for (const [i, j] of dots) pen.rect(x + i * 3 - 1, top + j * 3 - 1, x + i * 3 + 4, top + j * 3 + 4, INK);
  for (const [i, j] of dots) pen.rect(x + i * 3, top + j * 3, x + i * 3 + 3, top + j * 3 + 3, STAR);
}

function scatterIce(pen, x, since) { // 足もとから散る氷のかけら
  if (since > 0 && since < 500) for (let i = 0; i < 9; i++) {
    const q = since / 500;
    const [px, py] = [Math.round(x + (i - 4) * 9 * q * 1.6), Math.round(180 - (22 + (i % 3) * 10) * 4 * q * (1 - q))];
    pen.rect(px - 1, py - 1, px + 3, py + 3, ICE[0]);
    pen.rect(px, py, px + 2, py + 2, ICE[2]);
  }
}

export const QUIRK_SCENES = {
  // 埋めた爆弾の穴に乗り上げた球が、待ちかまえる野手の頭の上へはね上がる。跳びつくが、間に合わない
  hop(pen, blit, { who, side, isCaught = false }, ms, mid) { // isCaught は、捕る場面（save_view.js）で、球や汗を描かないとき
    const since = ms - LURCH_MS;
    const holeY = 189;
    const drawHole = () => {
      pen.ellipse(mid, holeY, 30, 7, SOIL[2]);
      pen.ellipse(mid, holeY - 1, 27, 5, SOIL[1]);
      pen.ellipse(mid + 1, holeY, since > 0 ? 17 : 0, since > 0 ? 3 : 0, SOIL[3]); // はねたあとは、土がえぐれる
      for (const [dx, dy] of [[-19, -2], [-9, 2], [8, -3], [18, 1], [-2, -3]]) pen.rect(mid + dx, holeY + dy, mid + dx + 3, holeY + dy + 1, SOIL[0]);
    };
    const pathAt = (t) => {
      const [q, up] = [between(t, 0, LURCH_MS), between(t, LURCH_MS, LURCH_MS + 520)];
      return [mid + side * 74 * up ** 0.55, t < LURCH_MS ? 214 - 27 * q : 187 - 205 * up ** 0.8, 5 - 1.5 * up];
    };
    drawHole();
    const low = ease(between(ms, 100, 420)) * (1 - ease(between(since, 20, 180)));
    const jump = Math.sin(Math.PI * between(since, 330, 830)); // 出おくれて跳ぶ
    const isLate = since > 830;
    const reach = since > 260 && !isLate ? ease(between(since, 260, 420)) : 0;
    const gloveUp = who.isLeft ? { left: [-17, -47], right: [22, -14] } : { left: [-22, -14], right: [17, -47] };
    const after = ease(between(since, 860, 1100));
    drawFielder(pen, blit, who, {
      x: mid, face: since < 0 ? 'kiai' : isLate && since > 1350 ? 'cry' : 'shock', bend: Math.round(13 * low), headY: Math.round(3 * low - 4 * (since > 0 && !isLate)), hop: Math.round(22 * jump), footX: [-9 * low, 9 * low],
      hands: since < 0 ? handsTo(REST, DOWN, low) : isLate ? handsTo(gloveUp, { left: [-22, 6], right: [22, 6] }, after) : handsTo(DOWN, gloveUp, reach),
    });
    if (isLate && !isCaught) drawSweat(pen, mid, HEAD_TOP + 16, since);
    for (let t = 80; !isCaught && t < Math.min(ms, LURCH_MS + 520) - 30; t += t < LURCH_MS ? 62 : 26) if (since < 900) { const [x, y] = pathAt(t); pen.ellipse(Math.round(x), Math.round(y), 2, 2, t < LURCH_MS ? BALL : STAR); }
    if (since > 0 && since < 900) for (let i = 0; i < 16; i++) { // 飛び散る土
      const [q, dx, high] = [since / 1000, (i % 2 ? 1 : -1) * (26 + ((i * 37) % 17) * 4), 60 + ((i * 53) % 60)];
      const [x, y, size] = [mid + dx * q * 1.5, holeY - high * 4 * q * (1 - q * 1.15), 2 + (i % 3)];
      if (y < holeY + 6) { pen.rect(Math.round(x) - 1, Math.round(y) - 1, Math.round(x) + size + 1, Math.round(y) + size + 1, INK); pen.rect(Math.round(x), Math.round(y), Math.round(x) + size, Math.round(y) + size, SOIL[i % 3]); }
    }
    if (since > 0 && since < 520) for (const k of [-2, -1, 0, 1, 2]) pen.ellipse(Math.round(mid + k * (9 + since / 22)), Math.round(holeY - 3 - (2 - Math.abs(k)) * 3 - since / 60), Math.max(1, Math.round(8 - since / 80)), Math.max(1, Math.round(5 - since / 130)), [214, 186, 140]);
    drawFlash(pen, mid, holeY - 4, since);
    if (since < 520 && !isCaught) { const [x, y, size] = pathAt(ms); drawBall(pen, x, y, size); }
  },
  // 正面で待ちかまえるが、船が傾いて、球も樽も低いほうへ転がっていく。野手は、よろけながら見送る
  sway(pen, blit, { who, img, side }, ms, mid) {
    const since = ms - LURCH_MS;
    const lean = leanAt(ms);
    const rolled = between(ms, LURCH_MS - 220, LURCH_MS + 1150) ** 1.6;
    paintBarrel(pen, Math.round(mid - side * (W_HALF + 16) + side * (W_HALF * 2 + 40) * rolled), 122, side * rolled * 14);
    const low = ease(between(ms, 100, 420)) * (1 - ease(between(since, 60, 260)));
    const pathAt = (t) => { // 球の通る道
      const q = between(t, 0, LURCH_MS);
      const gone = between(t, LURCH_MS, LURCH_MS + 620);
      return [mid + side * (img.w / 2 + 24) * gone ** 1.35, 214 - 32 * q - 7 * gone];
    };
    if (since < 60) drawFielder(pen, blit, who, { x: mid, face: 'kiai', bend: Math.round(13 * low), headY: Math.round(3 * low), footX: [-9 * low, 9 * low], hands: handsTo(REST, DOWN, low) });
    else { // 腕をふり回して、ふんばる
      const flail = Math.sin(since / 85) * 9 * (1 - between(since, 900, 1500));
      const up = ease(between(since, 60, 240)) * (1 - ease(between(since, 1050, 1400)));
      const hands = handsTo(DOWN, { left: [-27, -12 + flail], right: [27, -12 - flail] }, up);
      drawTilted(pen, img, who, Math.round(mid + side * 9 * lean), side * (17 * lean + 2 * Math.sin(since / 110) * lean), { face: 'shock', hands: up > 0 ? hands : REST });
      if (since > 700) drawSweat(pen, mid + side * 9 * lean, HEAD_TOP + 16, since);
    }
    for (let t = 80; t < ms - 40; t += 62) { // 通った跡。曲がってからは黄色
      const [x, y] = pathAt(t);
      if (t < LURCH_MS + 620) pen.ellipse(Math.round(x), Math.round(y), 2, 2, t < LURCH_MS ? BALL : STAR);
    }
    drawFlash(pen, mid, 184, since);
    if (since < 620) drawBall(pen, ...pathAt(ms), 5);
  },
  // 凍った地面で球が速くなる。追いついたと思ったら、足がすべって、あお向けにひっくり返る。球は、まっすぐ抜けていく
  slip(pen, blit, { who, side, img, isCaught = false }, ms, mid) {
    const since = ms - LURCH_MS;
    pen.ellipse(mid - 4, 184, 72, 13, ICE[0]);
    pen.ellipse(mid + 26, 190, 48, 9, ICE[0]);
    pen.ellipse(mid - 4, 183, 69, 11, ICE[1]);
    pen.ellipse(mid + 26, 189, 45, 7, ICE[1]);
    for (const [dx, y, long] of [[-46, 180, 16], [-20, 186, 22], [14, 179, 12], [30, 190, 20], [-8, 176, 9]]) pen.rect(mid + dx, y, mid + dx + long, y + 1, ICE[2]);
    const pathAt = (t) => {
      const q = between(t, LURCH_MS - 330, LURCH_MS + 230);
      return [mid - side * 30, 216 - 92 * q, 6 - 3 * q];
    };
    const roll = () => { const [x, y, size] = pathAt(ms); for (const k of [1, 2, 3]) if (y + k * 9 < 214) pen.rect(Math.round(x) - 1, Math.round(y + k * 9), Math.round(x) + 1, Math.round(y + k * 9) + 6, k === 1 ? BALL : ICE[2]); drawBall(pen, x, y, size); };
    const isBehind = pathAt(ms)[1] < GROUND - 4;
    if (ms > LURCH_MS - 330 && isBehind && since < 230 && !isCaught) roll();
    if (isCaught) return scatterIce(pen, mid + side * 12, since);
    const run = between(ms, 0, LURCH_MS - 40);
    const fall = ease(between(since, 0, 380));
    const bounce = Math.sin(Math.PI * between(since, 380, 560)) * 8;
    const x = Math.round(mid + side * (62 - 50 * run) - side * 8 * fall);
    if (since < 0) drawFielder(pen, blit, who, { x, face: 'kiai', stepMs: ms, hands: { left: [-19, 6 + Math.sin(ms / 65) * 8], right: [19, 6 - Math.sin(ms / 65) * 8] } });
    else {
      const flail = Math.sin(since / 60) * 10 * (1 - fall);
      const kick = Math.sin(since / 90) * 5 * between(since, 500, 700) * (1 - between(since, 1200, 1600));
      drawTilted({ ...pen, shadow: (sx, y, rx) => pen.shadow(sx, y, rx) }, img, who, x - side * 12 * fall, side * (86 * fall - bounce), { face: since > 1100 ? 'cry' : 'shock', hands: handsTo(UP, { left: [-25, -8 + flail], right: [25, -8 - flail] }, fall), footX: [-kick, kick] });
      if (fall >= 1) for (const isBack of [true, false]) drawOrbit(pen, x + side * 46, GROUND - 48, since, isBack);
    }
    if (ms > LURCH_MS - 330 && !isBehind && since < 230) roll();
    return scatterIce(pen, x, since);
  },
  // 高いフライが、雪や砂ぼこりにまぎれて消える。きょろきょろ探すうちに、上からの画面と同じ側へ、ぽとりと落ちる
  lost(pen, blit, { who, side, isFront, isDusty, img, isCaught = false }, ms, mid) {
    const [fadeMs, dropMs] = [520, 1560];
    const tint = isDusty ? [226, 190, 128] : [250, 252, 255];
    const [dropX, dropY] = [mid + side * 58, isFront ? 190 : 148];
    const since = ms - dropMs;
    const drawDrop = () => {
      if (since < -260) return;
      if (since < 0) drawBall(pen, dropX, dropY - 150 * (1 - between(since, -260, 0)) - 4, isFront ? 5 : 3);
      else {
        drawBall(pen, dropX, dropY - 4 - Math.abs(Math.sin(since / 120)) * 10 * (1 - between(since, 0, 480)), isFront ? 5 : 3);
        if (since < 300) for (const dx of [-9, 0, 9]) pen.ellipse(dropX + dx + Math.round((dx * since) / 180), dropY - 2 - Math.round(since / 50), 4, 2, tint);
      }
    };
    if (!isFront && !isCaught) drawDrop();
    if (ms < fadeMs + 320) { // 球が、まわりの色にとけていく
      const [x, y] = [mid + side * (6 + ms / 60), 18 + ms / 40];
      const share = between(ms, fadeMs - 260, fadeMs + 200);
      if (share < 0.45) drawBall(pen, x, y, 4);
      else if (share < 1) pen.ellipse(Math.round(x), Math.round(y), Math.round(4 - 2 * share), Math.round(4 - 2 * share), tint);
    }
    const isAware = since > 280;
    if (isCaught) { /* 雪と砂だけを描く */ }
    else if (ms < 860) drawChasing({ ...pen, blit }, img, who, { x: mid, side: -side, look: 28, run: false, step: { depth: 0, stride: 8, phase: 0, knee: 0, reach: ease(between(ms, 60, 320)) } });
    else {
      const look = isAware ? 0 : Math.round(Math.sin((ms - 860) / 95) * 7);
      drawFielder(pen, blit, who, { x: mid + look, face: isAware ? 'shock' : 'base', hop: isAware ? Math.round(Math.abs(Math.sin((since - 280) / 95)) * 11 * (1 - between(since, 280, 700))) : 0, hands: isAware ? { left: [-24, -26], right: [24, -26] } : { left: [-20, 2], right: [20, 2] } });
      if (!isAware) for (const [dx, dy] of [[-40, -6], [38, -12]]) drawQuestion(pen, mid + dx + look, HEAD_TOP + 18 + dy, ms + dx * 9);
      else drawSweat(pen, mid, HEAD_TOP + 16, since);
    }
    if (isFront && !isCaught) drawDrop();
    for (let i = 0; i < 46; i++) { // 雪は斜めに降り、砂は横に流れる
      const [a, b] = [(i * 73) % 97, (i * 41) % 89];
      const x = isDusty ? (a * 5 + ms * (0.22 + (i % 5) * 0.05)) % (img.w + 20) - 10 : (a * 4 + ms * 0.03 * (1 + (i % 3)) + 6 * Math.sin(ms / 300 + i)) % (img.w + 10) - 5;
      const y = isDusty ? (b * 2.3) % img.h : (b * 3 + ms * (0.045 + (i % 4) * 0.014)) % img.h;
      const size = 1 + (i % 3);
      pen.rect(Math.round(x), Math.round(y), Math.round(x) + (isDusty ? 6 + size * 3 : size + 1), Math.round(y) + (isDusty ? 1 : size + 1), tint);
    }
  },
  // 球がぬかるみにうまって止まる。前へ走ってきた野手は、泥をふんで、顔じゅうに泥をあびる
  stuck(pen, blit, { who }, ms, mid) {
    const since = ms - LURCH_MS;
    const stepped = since - 640; // 野手が、泥に踏みこんでからの時間
    pen.ellipse(mid, 187, 58, 11, MUD[2]);
    pen.ellipse(mid, 186, 55, 9, MUD[1]);
    for (const [dx, y, rx] of [[-26, 183, 12], [16, 189, 15], [34, 184, 8]]) pen.ellipse(mid + dx, y, rx, 2, MUD[0]);
    const come = ease(between(since, 40, 640));
    const ground = Math.round(134 + (GROUND - 134) * come);
    const isRunning = since > 40 && stepped < 0;
    const low = ease(between(stepped, 0, 120)) * (1 - ease(between(stepped, 420, 640)));
    const drawMan = () => {
      const hop = GROUND - ground; // グラブも、足元に合わせて奥へずらす
      const hands = stepped < 0 ? { left: [-18, 9], right: [18, 9] } : handsTo(DOWN, { left: [-22, -2], right: [22, -2] }, ease(between(stepped, 420, 700)));
      drawPerson({ ...pen, blit }, { look: who.look ?? 'rival', rivalFace: who.rivalFace, x: mid, ground, face: stepped > 0 ? (stepped > 760 ? 'cry' : 'shock') : 'kiai', stepMs: isRunning ? ms : null, bend: Math.round(10 * low), headY: Math.round(4 * low), hands });
      const at = hands[gloveSide(who.isLeft)];
      blit(`near_glove_${who.look ? 'own' : 'rival'}`, mid + at[0], GROUND - hop - 29 + Math.round(10 * low) + at[1]);
      if (stepped > 90) for (const [dx, dy, r] of SPOTS) { // 顔と服についた泥
        const y = GROUND - 29 + Math.round(14 * low) + dy;
        const slide = Math.round(4 * between(stepped, 500, 1500) * (r > 3 ? 1 : 0));
        pen.ellipse(mid + dx, y, r, r - 1, MUD[1]);
        if (slide) pen.rect(mid + dx - 1, y, mid + dx + 1, y + r + slide, MUD[1]);
        pen.rect(mid + dx - 1, y - 1, mid + dx, y, MUD[0]);
      }
    };
    drawMan();
    const q = between(ms, 0, LURCH_MS);
    const ballY = 214 - 26 * q;
    if (since < 0) drawBall(pen, mid, ballY, 6);
    else { // 半分うまった球
      drawBall(pen, mid + 22, 186, 5);
      pen.rect(mid + 14, 187, mid + 31, 193, MUD[1]);
      pen.ellipse(mid + 22, 187, 9, 2, MUD[2]);
    }
    const splash = (at, count, high, wide) => {
      if (at <= 0 || at > 620) return;
      for (let i = 0; i < count; i++) {
        const [t, dx] = [at / 620, ((((i * 37) % 19) - 9) / 9) * wide];
        const [x, y, r] = [mid + dx * t * 1.4, 184 - (high * (0.6 + ((i * 53) % 40) / 100)) * 4 * t * (1 - t * 1.05), 1 + (i % 3)];
        if (y < 190) { pen.ellipse(Math.round(x), Math.round(y), r + 1, r + 1, MUD[2]); pen.ellipse(Math.round(x), Math.round(y), r, r, MUD[i % 2]); }
      }
    };
    splash(since, 14, 30, 44);
    splash(stepped, 26, 74, 74);
    drawFlash(pen, mid + 10, 184, since);
  },
  // 頭の上を越す打球を追って、柵の土嚢に頭から突っこむ。足だけが出て、ばたばたする。球は、すぐ横に落ちる
  crash(pen, blit, { who, side, img }, ms, mid) {
    const since = ms - CRASH_AT;
    const wallX = mid + side * 26;
    const drawWall = () => {
      for (let x = 0; x < img.w; x++) { // 柵は、奥から手前へ、せまってくる
        const near = Math.max(0, ((x - wallX) * side) / (img.w / 2 - 26));
        const [bottom, high] = [Math.round(118 + 58 * Math.min(1, near * 1.6)), Math.round(52 + 38 * Math.min(1, near * 1.6))];
        const shake = since > 0 && since < 260 && near > 0 ? Math.round(Math.sin(since / 22) * 2) : 0;
        for (let down = 0; down <= high; down++) pen.rect(x, bottom - high + down + shake, x + 1, bottom - high + down + shake + 1, fenceColor('sandbag', (x * (0.7 + 0.3 * Math.min(1, near))) | 0, down, high, null, 3));
      }
    };
    if (since < 0) {
      drawWall();
      const step = approach(ms, CRASH_AT, startX(img.w, -side), wallX - side * 4);
      drawFlyShadow(pen, mid - side * 34, ms, CRASH_AT + 330);
      drawChasing({ ...pen, blit }, img, who, { x: Math.round(step.x), side: -side, look: lookUp(ms, mid - step.x, flyY(ms, CRASH_AT + 330)), run: !step.isSet, step: { ...step, depth: Math.round(step.depth * 0.4) } });
      drawFlyBall(pen, mid - side * 34, ms, CRASH_AT + 330);
      return;
    }
    const kick = Math.sin(since / 62) * 7 * (1 - between(since, 1100, 1500)) + Math.sin(since / 40) * 3 * between(since, 1650, 1700) * (1 - between(since, 1850, 1950));
    const footX = Math.round(wallX - side * 14 + side * 6 * ease(between(since, 0, 120)));
    drawTilted(pen, img, who, footX, side * (84 + kick * 0.5), { face: 'shock', hands: UP, footX: [-kick, kick] });
    drawWall();
    for (let i = 0; i < 5; i++) { // くずれ落ちる土嚢
      const q = between(since, i * 60, 380 + i * 60);
      const [x, y] = [Math.round(wallX + side * (8 + i * 15) - side * (14 + i * 3) * q), Math.round(88 + i * 3 + (94 - i * 3 + (i % 2) * 7) * q ** 2)];
      if (q > 0) { pen.ellipse(x, y, 13, 6, INK); pen.ellipse(x, y, 12, 5, BAG[1]); pen.ellipse(x - 2, y - 2, 8, 2, BAG[0]); }
    }
    if (since < 700) for (let i = 0; i < 11; i++) pen.ellipse(Math.round(wallX - side * (4 + since / 14) + (i - 5) * (5 + since / 60)), Math.round(150 + (i % 4) * 9 - since / 26), Math.max(1, Math.round(9 - since / 85)), Math.max(1, Math.round(6 - since / 130)), i % 2 ? [228, 206, 156] : [206, 180, 128]);
    const ballX = mid - side * 34;
    if (since < 330) drawFlyBall(pen, ballX, ms, CRASH_AT + 330);
    else drawBall(pen, ballX, GROUND - 4 - Math.abs(Math.sin((since - 330) / 120)) * 11 * (1 - between(since, 330, 900)));
    drawFlash(pen, wallX + side * 10, 140, since);
  },
};
