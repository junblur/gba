// 絵のデータ（色コードの文字列の並び）を、画素（RGBA）に直し、場面を合成する。
// 画面（DOM、canvas）には触らない。Node でそのまま試験できる。

export const SCENE_W = 240;
export const SCENE_H = 160;

// 人物の足元の位置（場面ごと）。絵の作成道具（tools/art）も、この位置に合わせて背景を描く。
export const STAGE = {
  camp: { hero: [76, 148] },
  field: { hero: [64, 150], opp: [176, 150] },
};

// 再生（段階3b）の人物の足元の位置。打席は、自軍が左、他部隊が右（打たない側の打席には誰も立たない）。
// ボールの出発点と本塁の位置は、timeline.js の BALL にある。
export const PLAY_STAGE = {
  pitcher: [120, 104],
  batter: { away: [92, 152], home: [148, 152] },
};

// 再生の表示（走者のひし形、アウトのランプ）の左上の位置。走者は7×7、ランプは6×6。得点板（x80〜159）の右に並べる。
export const PLAY_HUD = {
  panel: [170, 6, 237, 30],
  bases: [[200, 17], [191, 8], [182, 17]], // 一塁、二塁、三塁
  outs: [[214, 14], [221, 14], [228, 14]],
};

// 主人公の表情。絵の名前は 'hero_' + キー。
export const HERO_KEYS = ['base', 'smirk', 'kiai', 'shock', 'cry'];

// 色コードの文字。'.' は透明。0〜9、a〜z、A〜Z の順に、palの番号に対応する。
const CODE = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const MAX_SIDE = 1024;

const has = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);

// 絵（asset）を検査して、RGBAの並びにする。壊れていたら Error。
export function decodeAsset(asset) {
  if (!asset || typeof asset !== 'object') throw new Error('絵のデータがありません');
  const { w, h, ox, oy, pal, rows } = asset;
  const side = v => Number.isInteger(v) && v >= 1 && v <= MAX_SIDE;
  if (!side(w) || !side(h)) throw new Error('絵の大きさが正しくありません');
  if (!Number.isInteger(ox) || !Number.isInteger(oy)) throw new Error('絵の位置が正しくありません');
  if (!Array.isArray(pal) || pal.length > CODE.length) throw new Error('絵の色の表が正しくありません');
  const rgb = pal.map(c => {
    if (typeof c !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(c)) throw new Error('絵の色の形が正しくありません');
    return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  });
  if (!Array.isArray(rows) || rows.length !== h) throw new Error('絵の行数が正しくありません');
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    if (typeof row !== 'string' || row.length !== w) throw new Error('絵の行の長さが正しくありません');
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      const i = CODE.indexOf(ch);
      if (i < 0 || i >= rgb.length) throw new Error('絵に知らない色の文字があります');
      const o = (y * w + x) * 4;
      data[o] = rgb[i][0]; data[o + 1] = rgb[i][1]; data[o + 2] = rgb[i][2]; data[o + 3] = 255;
    }
  }
  return { w, h, ox, oy, data };
}

// ---- 数字（5x7の自作フォント） ----
export const FONT57 = {
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['.###.', '#...#', '....#', '..##.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
};

function setPx(img, x, y, rgba) {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h) return;
  const o = (y * img.w + x) * 4;
  img.data[o] = rgba[0]; img.data[o + 1] = rgba[1]; img.data[o + 2] = rgba[2]; img.data[o + 3] = rgba[3];
}
function fillRect(img, x0, y0, x1, y1, rgba) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) setPx(img, x, y, rgba);
}

// 数字を描く。1文字は (5+1)*scale 画素ずつ進む。範囲外は描かない。
export function drawDigits(img, x, y, text, rgba, scale = 2) {
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    const g = has(FONT57, s[i]) ? FONT57[s[i]] : null;
    if (!g) continue;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) {
      if (g[r][c] !== '#') continue;
      const px = x + i * 6 * scale + c * scale, py = y + r * scale;
      for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) setPx(img, px + dx, py + dy, rgba);
    }
  }
}

// 得点は 0〜99 の整数にそろえる（壊れた値や大きな値でも、板からはみ出さないように）
function clampScore(v) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  return Math.min(99, Math.max(0, Math.floor(v)));
}

// 得点板（枠 x80〜159, y6〜30）。左が自軍（金）、右が相手（水色）。
function drawBoard(img, own, opp) {
  fillRect(img, 80, 6, 159, 30, [26, 20, 32, 255]);
  fillRect(img, 81, 7, 158, 29, [232, 240, 255, 255]);
  fillRect(img, 82, 8, 157, 28, [10, 24, 56, 255]);
  fillRect(img, 83, 9, 156, 27, [24, 48, 96, 255]);
  const shade = [10, 16, 32, 255];
  const put = (x, text, col) => {
    drawDigits(img, x + 1, 12, text, shade, 2);
    drawDigits(img, x, 11, text, col, 2);
  };
  const o = String(clampScore(own)), r = String(clampScore(opp));
  put(111 - o.length * 12, o, [248, 216, 72, 255]);
  put(115, '-', [255, 255, 255, 255]);
  put(132, r, [140, 200, 255, 255]);
}

// 足元の影。背景の画素を暗くする（横14、縦2.6の楕円）
function drawShadow(img, fx, fy) {
  for (let y = fy - 2; y <= fy + 2; y++) for (let x = fx - 14; x <= fx + 14; x++) {
    if (x < 0 || y < 0 || x >= img.w || y >= img.h) continue;
    const a = (x - fx) / 14, b = (y - fy) / 2.6;
    if (a * a + b * b > 1) continue;
    const o = (y * img.w + x) * 4;
    img.data[o] = img.data[o] * 0.68; img.data[o + 1] = img.data[o + 1] * 0.68; img.data[o + 2] = img.data[o + 2] * 0.68;
  }
}

function blit(img, sp, fx, fy) {
  const x0 = fx + sp.ox, y0 = fy + sp.oy;
  for (let sy = 0; sy < sp.h; sy++) for (let sx = 0; sx < sp.w; sx++) {
    const so = (sy * sp.w + sx) * 4;
    if (sp.data[so + 3] === 0) continue;
    setPx(img, x0 + sx, y0 + sy, [sp.data[so], sp.data[so + 1], sp.data[so + 2], 255]);
  }
}

function sprite(art, name) {
  if (!has(art.sprites, name)) throw new Error(`人物の絵がありません: ${name}`);
  return decodeAsset(art.sprites[name]);
}

// 場面を1枚の画像（240x160のRGBA）にする。
// spec = { scene: 'camp'|'field', hero?: 表情キー|null, opp?: boolean, score?: {own, opp}|null }
export function composeScene(art, spec) {
  if (!art || !spec) throw new Error('場面の指定がありません');
  if (!has(STAGE, spec.scene) || !has(art.scenes, spec.scene)) throw new Error(`不明な場面: ${spec.scene}`);
  const bg = decodeAsset(art.scenes[spec.scene]);
  if (bg.w !== SCENE_W || bg.h !== SCENE_H) throw new Error('背景の大きさが 240x160 ではありません');
  const img = { w: SCENE_W, h: SCENE_H, data: bg.data.slice() };
  const stage = STAGE[spec.scene];
  // 先に検査と読み込みを済ませる（途中で失敗しても、半端な画像を返さない）
  const placed = [];
  if (spec.opp && stage.opp) placed.push({ sp: sprite(art, 'opp_base'), at: stage.opp });
  if (spec.hero != null) {
    if (!HERO_KEYS.includes(spec.hero)) throw new Error(`不明な表情: ${spec.hero}`);
    placed.push({ sp: sprite(art, 'hero_' + spec.hero), at: stage.hero });
  }
  for (const p of placed) drawShadow(img, p.at[0], p.at[1]);
  for (const p of placed) blit(img, p.sp, p.at[0], p.at[1]);
  if (spec.score) drawBoard(img, spec.score.own, spec.score.opp);
  return img;
}

const PLAY_PHASES = ['ready', 'pitch', 'result', 'hold', 'change', 'end'];

const num = v => typeof v === 'number' && Number.isFinite(v);

// アウトは 0〜3 の整数にそろえる
function clampOuts(v) {
  if (!num(v)) return 0;
  return Math.min(3, Math.max(0, Math.floor(v)));
}

// 走者のひし形（いる塁は金、いない塁は暗い）とアウトのランプ（点いた分だけ赤）
function drawPlayHud(img, hud) {
  const [x0, y0, x1, y1] = PLAY_HUD.panel;
  fillRect(img, x0, y0, x1, y1, [26, 20, 32, 255]);
  fillRect(img, x0 + 1, y0 + 1, x1 - 1, y1 - 1, [232, 240, 255, 255]);
  fillRect(img, x0 + 2, y0 + 2, x1 - 2, y1 - 2, [10, 24, 56, 255]);
  fillRect(img, x0 + 3, y0 + 3, x1 - 3, y1 - 3, [24, 48, 96, 255]);
  const edge = [10, 16, 32, 255];
  hud.bases.forEach((on, i) => {
    const [x, y] = PLAY_HUD.bases[i];
    fillRect(img, x, y, x + 6, y + 6, on ? [26, 20, 32, 255] : edge);
    fillRect(img, x + 1, y + 1, x + 5, y + 5, on ? [248, 216, 72, 255] : [48, 64, 104, 255]);
  });
  const outs = clampOuts(hud.outs);
  PLAY_HUD.outs.forEach(([x, y], i) => {
    fillRect(img, x, y, x + 5, y + 5, edge);
    fillRect(img, x + 1, y + 1, x + 4, y + 4, i < outs ? [240, 64, 64, 255] : [56, 40, 64, 255]);
  });
}

// ボール。白い玉に、暗い縁取り。big は3×3、小さいときは2×2（(x, y) が左上の白い画素）。
function drawBall(img, ball) {
  const n = ball.big ? 3 : 2;
  const x = Math.round(ball.x) - (ball.big ? 1 : 0), y = Math.round(ball.y) - (ball.big ? 1 : 0);
  fillRect(img, x - 1, y - 1, x + n, y + n, [26, 20, 32, 255]);
  fillRect(img, x, y, x + n - 1, y + n - 1, [255, 255, 255, 255]);
}

// 再生の1コマを画像（240x160のRGBA）にする。frame は timeline.js の frameAt の戻り値。
// 打つ側の打者（自軍は左、他部隊は右の打席）、守る側の投手（マウンド）、ボール、得点板、走者、アウトを描く。
export function composePlay(art, frame) {
  if (!art) throw new Error('絵のデータがありません');
  if (!frame || typeof frame !== 'object') throw new Error('コマがありません');
  if (!PLAY_PHASES.includes(frame.phase)) throw new Error(`不明な場面: ${frame.phase}`);
  if (frame.batting !== 'away' && frame.batting !== 'home') throw new Error(`不明な攻撃側: ${frame.batting}`);
  if (frame.batterPose !== 'ready' && frame.batterPose !== 'swing') throw new Error(`不明な打者の姿勢: ${frame.batterPose}`);
  if (frame.pitcherPose !== 'ready' && frame.pitcherPose !== 'throw') throw new Error(`不明な投手の姿勢: ${frame.pitcherPose}`);
  const hud = frame.hud;
  if (!hud || typeof hud !== 'object' || !Array.isArray(hud.bases) || hud.bases.length !== 3) throw new Error('表示の情報が壊れています');
  const ball = frame.ball;
  if (ball != null && !(typeof ball === 'object' && num(ball.x) && num(ball.y))) throw new Error('ボールの位置が壊れています');
  if (!has(art.scenes, 'field')) throw new Error('背景がありません: field');
  const bg = decodeAsset(art.scenes.field);
  if (bg.w !== SCENE_W || bg.h !== SCENE_H) throw new Error('背景の大きさが 240x160 ではありません');
  // 先に絵を全部読む（途中で失敗しても、半端な画像を返さない）
  const ownBats = frame.batting === 'away';
  const batterSp = sprite(art, `batter_${ownBats ? 'own' : 'opp'}_${frame.batterPose}`);
  const pitcherSp = sprite(art, `pitcher_${ownBats ? 'opp' : 'own'}_${frame.pitcherPose}`);
  const batterAt = PLAY_STAGE.batter[frame.batting];
  const img = { w: SCENE_W, h: SCENE_H, data: bg.data.slice() };
  drawShadow(img, PLAY_STAGE.pitcher[0], PLAY_STAGE.pitcher[1]);
  drawShadow(img, batterAt[0], batterAt[1]);
  blit(img, pitcherSp, PLAY_STAGE.pitcher[0], PLAY_STAGE.pitcher[1]);
  blit(img, batterSp, batterAt[0], batterAt[1]);
  if (ball) drawBall(img, { x: ball.x, y: ball.y, big: ball.big === true });
  drawBoard(img, hud.own, hud.opp);
  drawPlayHud(img, { bases: hud.bases.map(b => b === true), outs: hud.outs });
  return img;
}

// 小さな絵（練習カードの絵など）をRGBAにする。
export function composeIcon(art, name) {
  if (!art || !has(art.icons, name)) throw new Error(`不明な絵: ${name}`);
  const a = decodeAsset(art.icons[name]);
  return { w: a.w, h: a.h, data: a.data };
}

// 画像を k 倍にする（1画素を k×k の塊にする。補間しない）。canvas を端末の解像度で持つために使う。
// outW・outH を k 倍より大きく指定すると、足りない分は右端・下端の画素を延ばして埋める（ブラウザが箱を整数のCSS px に丸めるため）。
export function upscale(img, k, outW = img.w * k, outH = img.h * k) {
  if (!Number.isInteger(k) || k < 1) throw new Error('倍率は1以上の整数です');
  if (!Number.isInteger(outW) || !Number.isInteger(outH) || outW < img.w * k || outH < img.h * k) throw new Error('出力の大きさが小さすぎます');
  const data = new Uint8ClampedArray(outW * outH * 4);
  for (let y = 0; y < outH; y++) {
    const sy = Math.min(Math.floor(y / k), img.h - 1);
    for (let x = 0; x < outW; x++) {
      const so = (sy * img.w + Math.min(Math.floor(x / k), img.w - 1)) * 4, o = (y * outW + x) * 4;
      data[o] = img.data[so]; data[o + 1] = img.data[so + 1]; data[o + 2] = img.data[so + 2]; data[o + 3] = img.data[so + 3];
    }
  }
  return { w: outW, h: outH, data };
}
