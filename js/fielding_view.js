// 打ったあとの、上から見たグラウンドの絵。動きは fielding.js が決める
import { paintAirfield } from './airfield_view.js';
import { barePatch, filledHole, parkOf, puddle, sunSpot } from './ballparks.js';
import { drawRing } from './duel_view.js';
import { fenceColor } from './fence_art.js';
import { drawDrifts, drawInfieldIce, drawInfieldSnow } from './snow_ground.js';
import { drawStands } from './field_stands.js';
import { fieldPose } from './fielding.js';
import { paintTrail } from './ball_trail.js';
import { deckColor, leanShip, paintMast, paintSea, paintSplash } from './deck_view.js';
import { fenceY, highAt, MAST_AT, nearAt, wallAt } from './park_traits.js';
import { teamStyle } from './team_colors.js';

export const FIELD_H = 200; // 打席の絵（duel_view.js の VIEW_H）と同じ高さ
const CENTER = 56;
const SCALE_Y = 1.36;
const TOP_Y = 67;
const FOUL_LENGTH = 52; // 本塁から両翼まで
const DIRT_FOUL_LENGTH = 36; // そのうち、内野の土の上
const INK = [58, 24, 18];
const COLORS = {
  chalk: [250, 248, 236], ball: [255, 255, 250],
  skin: [255, 204, 156], glove: [150, 84, 40], paper: [239, 227, 194], out: [51, 65, 92], safe: [179, 38, 30],
};
const hex = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
export const OWN_COLORS = { c: [190, 169, 114], s: [148, 128, 66], r: [117, 99, 43], b: [168, 143, 65], d: [117, 99, 43], h: [61, 50, 22] };

// k 線, c 帽子, s 帽子の影, r つば, f 肌, b 服, d 服の影, h 靴, g グラブ（走者では肌）
const HEAD = ['....kkkkk...', '..kkccccckk.', '.kccccccccsk', '.kcccccccssk', '.krrrrrrrrrk', '.kfffffffffk', '.kfkffffkffk', '.kfkffffkffk', '..kfffffffk.'];
const SPRITES = {
  stand: [...HEAD, '..kbbbbbbbk.', '.kfbbbbbbbgk', '.kkbbbbbbbgk', '..kddddddk..', '..khhkkhhk..', '...kk..kk...'],
  runA: [...HEAD, '.kkbbbbbbbk.', 'kffbbbbbbggk', '.kkbbbbbbkk.', '.khddddddhk.', '.khhk..khhk.', '..kk....kk..'],
  runB: [...HEAD, '..kbbbbbbbk.', '..kbffbggbk.', '..kbbbbbbbk.', '...kddddk...', '...khhhhk...', '....kkkk....'],
  // 腰を落とした構え・ゴロを捕る・フライを捕る（手を上げる）・すべりこみ（右へ）
  ready: [...HEAD, '.kfbbbbbbbgk', '.khdddddddhk', 'khhk.....khh', '.kk.......kk'],
  low: [...HEAD, 'kkkbbbbbbbk.', 'gggkdddddhhk', 'gggk.kk.khhk'],
  high: ['.kkk........', 'kgggkkkkk...', 'kgggcccckk..', '.kfkcccccck.', '.kfcccccccsk', '.krrrrrrrrrk', '.kfffffffffk', '.kfkffffkffk', '.kfkffffkffk', '..kfffffffk.', '..kbbbbbbbk.', '..kbbbbbbbfk', '..kbbbbbbbk.', '..kddddddk..', '..khhkkhhk..', '...kk..kk...'],
  slide: ['..kkkkk...........', '.kcccccsk.........', 'kccccccssk........', 'krrrrrrrrk........', 'kffkfffkfkkk......', 'kffkfffkfbbbkkk...', '.kffffffkbbbdddkk.', '..kkkkkkbbbbdddhhk', '........kkkkkkkkk.'],
  // 審判の判定。片手を上げる「ひけ」（アウト）と、両手を広げる「よし」（セーフ）
  signOut: [...HEAD.map((row, i) => `${['.kk.', 'kffk', 'kffk', 'kbbk', 'kbbk', 'kbbk', 'kbbk', 'kbbk', '.kbb'][i] ?? '..kb'}${row}....`), '...kkbbbbbbbbbk.....', '.....kbbbbbbbbk.....', '......kbbbbbbbfk....', '......kddddddk......', '......khhkkhhk......', '.......kk..kk.......'],
  signSafe: [...HEAD.map((row) => `....${row}....`), '.kkkkkbbbbbbbbkkkkk.', 'kffbbbbbbbbbbbbbbffk', '.kkkkkbbbbbbbbkkkkk.', '......kddddddk......', '......khhkkhhk......', '.......kk..kk.......'],
  throw: ['....kkkkk.kk', '..kkccccckff', '.kccccccccff', '.kcccccccssk', '.krrrrrrrrrk', '.kfffffffffk', '.kfkffffkffk', '.kfkffffkffk', '..kfffffffk.', '.kkbbbbbbbk.', 'kggbbbbbbbk.', '.kkbbbbbbbk.', '..kddddddhk.', '.khhk..khhk.', '..kk....kk..'],
};
// 奥へ走るときの、うしろ姿の頭（n は髪）
const BACK_HEAD = [...HEAD.slice(0, 4), '.kcccccccssk', '.knnnnnnnnnk', '.knnnnnnnnnk', '.knnnnnnnnnk', '..knnnnnnnk.'];
const backOf = (sprite) => [...BACK_HEAD, ...sprite.slice(HEAD.length)];
const HAIR = [78, 52, 36];
// 塁の判定の札（命令書の紙）。アウトは「ひけ」、セーフは「よし」
const GLYPHS = {
  よ: ['..............', '......##......', '......##......', '......######..', '......######..', '......##......', '......##......', '......##......', '...#####......', '..########....', '.###..######..', '..##..##.###..', '..######...#..', '...####.......'],
  し: ['..............', '..##..........', '..##..........', '..##..........', '..##..........', '..##..........', '..##..........', '..##..........', '..##..........', '..##......#...', '..##.....###..', '..###...###...', '...#######....', '....####......'],
  ひ: ['....##..#.....', '######..##....', '#####...##....', '..##....##....', '..##....###...', '.##.....####..', '.##.....####..', '.##.....##.#..', '.##.....##....', '.##....##.....', '.###..###.....', '..######......', '...####.......', '..............'],
  け: ['..............', '..##.....##...', '..##.....##...', '..#......##...', '.##..########.', '.##...#######.', '.##......##...', '.##......##...', '.####....##...', '.###.....##...', '.###....##....', '..##...###....', '..##..###.....', '.......#......'],
};
const DUST = [[222, 196, 150], [240, 220, 180]];
const GLYPH_SIZE = 14;
const MARK_PAD = 3;

function put(img, x, y, color) {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h) return;
  const at = (y * img.w + x) * 4;
  [img.data[at], img.data[at + 1], img.data[at + 2]] = color;
  img.data[at + 3] = 255;
}

function ellipse(img, cx, cy, rx, ry, color) {
  for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
    const half = rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2));
    for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) put(img, x, y, color);
  }
}

function darken(img, cx, cy, rx, ry) {
  for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
    const half = rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2));
    for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) {
      if (x < 0 || y < 0 || x >= img.w || y >= img.h) continue;
      const at = (y * img.w + x) * 4;
      for (let i = 0; i < 3; i++) img.data[at + i] *= 0.72;
    }
  }
}

function line(img, [x0, y0], [x1, y1], color, thick = 1) {
  const steps = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1));
  for (let i = 0; i <= steps; i++) {
    const [x, y] = [x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps];
    for (let j = 0; j < thick; j++) put(img, Math.round(x), Math.round(y) - (thick >> 1) + j, color);
  }
}

// グラウンドの座標から、画面のドットへ
const project = (width, [x, y]) => [width / 2 + (x - CENTER) * (width / 118), TOP_Y + (y + 5) * SCALE_Y];

function drawDiamond(img, [cx, cy], reach, color) {
  const left = project(img.w, [cx - reach, cy]);
  const halfW = img.w / 118 * reach;
  const halfH = SCALE_Y * reach;
  const y0 = left[1];
  for (let y = Math.ceil(y0 - halfH); y <= y0 + halfH; y++) {
    const half = halfW * (1 - Math.abs(y - y0) / halfH);
    for (let x = Math.round(left[0] + halfW - half); x <= left[0] + halfW + half; x++) put(img, x, y, color);
  }
}

function drawBase(img, base) {
  const [x, y] = project(img.w, base).map(Math.round);
  ellipse(img, x, y, 4, 3, INK);
  ellipse(img, x, y, 3, 2, COLORS.chalk);
}

// 上から見た、雪をかぶった針葉樹。大小を混ぜる。k 影, g 葉, s 雪
const TREES = [
  ['......s......', '.....sss.....', '.....ssg.....', '....ssggk....', '...sssggk....', '...sggggk....', '..ssssgggk...', '..sssggggk...', '..gggggggkk..', '.sssssggggk..', '.ssssggggggk.', '.gggggggggkk.', '...kkkkkkkk..'],
  ['....s....', '...sss...', '...sgk...', '..sssgk..', '..sgggk..', '.ssssggk.', '.ggggggk.', '..kkkkk..'],
];
// 上から見た、西方の密林。丸く茂った木と、竹やぶ。k 影, g 葉, m 明るい葉, s 夕日の当たる葉
const JUNGLE_TREES = [
  ['....mmmm.....', '..mmssmmgg...', '.mmsssmmggg..', '.msssmmmgggk.', 'mmssmmmgggggk', 'mmmmmmggmmggk', 'gmmmggmmmgggk', 'ggggmmmggggkk', '.gggggggggkk.', '.kggggggkkkk.', '..kkkkkkkk...'],
  ['...s...m..', '.s.sm.mm..', '..ssmmm.s.', 'mssmsmmss.', '.mmmsmmg.k', 'mmgmmmggk.', '.g.gmgk.k.', '..k.gk....', '....k.....'],
];
// 上から見た、密林の奥の大木。枝が傘のように広がる。k 影, g 葉, m 明るい葉, s 日の当たる葉
const CANOPY_TREES = [
  ['.....mmmm..gg.....', '..gmmssmmmgggg....', '.gmmsssmmgmmmggk..', 'gmmssmmmgmmssmggk.', 'gmssmmggmmsssmmgk.', 'ggmmmgggmsssmmmggk', '.gmmggmmmmsmmmgggk', 'gmmsmmgmmmmmggggkk', 'gmsssmmggmmgggmgk.', 'ggmsmmmgggggmmmgk.', '.ggmmmgggmmmmgggk.', '..kggggkgmmgggkk..', '...kkkk.kkggkk....', '.........kkk......'],
  ['...mm.gm...', '.gmssmmmgg.', 'gmsssmggmgk', 'gmmsmgmmmgk', '.ggmgmssmgk', 'gmmggmmmggk', '.kggkgggkk.', '...kk.kk...'],
];
// 上から見た、司令本部の丸く刈った木。k 影, g 葉, m 明るい葉, s 日の当たる葉
const CLIPPED_TREES = [['...mmmmm...', '..mssmmmg..', '.msssmmmgg.', '.mssmmmmggk', '.mmmmmmgggk', '.mmmmmggggk', '.gmmmgggggk', '..gggggggk.', '...kgggkk..']];
// 上から見た、大空襲のあとの椰子林。元気な椰子・折れた幹（b 幹, w 割れた木肌）・新しい芽
const SCARRED_TREES = [
  ['....m..s....', '.mm.gm.sm...', '...mgmsm.mm.', 'ss..mggmmg..', '.mmmgbbgg.k.', '...ggbbgmmm.', '.gmg.gkg..gk', 'gg..gk.kg...', '....k...kk..'],
  ['...........', '.ww........', 'wbbbbbbbb..', '.wbbbbbbbk.', '...kkkkkk..', '........s.s', '.........s.'],
];
const WOODS = {
  snow: { shapes: TREES, stepX: 17, stepY: 12 },
  west: { shapes: JUNGLE_TREES, stepX: 12, stepY: 8 }, // すき間なく茂らせる
  jungle: { shapes: CANOPY_TREES, stepX: 17, stepY: 11 },
  bridge: { shapes: SCARRED_TREES, stepX: 14, stepY: 10 },
  hq: { shapes: CLIPPED_TREES, stepX: 16, stepY: 12, isNeat: true }, // 同じ形の木を、まっすぐ並べる
};

function drawWoods(img, { shapes, stepX, stepY, isNeat }, tree, { base, shade }) {
  for (let y = 0; y < FIELD_H; y++) for (let x = 0; x < img.w; x++) put(img, x, y, (x * 7 + y * 13) % 61 < 2 ? shade : base);
  for (let row = 0; row * stepY < FIELD_H; row++) for (let i = -1; i * stepX < img.w; i++) {
    // 並びがそろわないよう、木ごとに位置と大きさを変える
    const roll = isNeat ? 0 : Math.abs(Math.sin(i * 12.9 + row * 78.2) * 43758.5) % 1;
    const lines = shapes[roll < 0.6 ? 0 : 1];
    const left = i * stepX + (row % 2) * 8 + Math.round(roll * 7);
    const top = row * stepY - 8 + Math.round((roll * 10) % 4);
    lines.forEach((line, j) => [...line].forEach((code, k) => { if (code !== '.') put(img, left + k, top + j, tree[code]); }));
  }
}

// 柵をこえて、外野の上へ張り出した枝。高く上がった球は、ここに当たる
function drawBoughs(img, edges, tree) {
  for (const [share, out, which] of BOUGHS) {
    const x = Math.round(img.w * share);
    const top = edges[Math.min(img.w - 1, Math.max(0, x))] + out - 16;
    const paint = (dx, dy, pick) => CANOPY_TREES[which].forEach((line, j) => [...line].forEach((code, k) => { if (code !== '.') pick(x - 9 + k + dx, top + j + dy, code); }));
    paint(3, 7, (px, py) => { if ((px + py) % 2) put(img, px, py, tree.g); }); // 草に落ちた影
    paint(0, 0, (px, py, code) => put(img, px, py, tree[code]));
  }
}
const BOUGHS = [[0.02, 6, 0], [0.13, 3, 0], [0.24, 2, 1], [0.3, 5, 0], [0.42, 2, 0], [0.57, 4, 0], [0.68, 1, 1], [0.76, 5, 0], [0.88, 3, 0], [0.98, 6, 0]];

// 外野の雪から枯れ草がのぞく所（横の割合・縦・大きさ）
const BARE_SPOTS = [[0.3, 82, 9, 1], [0.72, 80, 10, 1], [0.1, 128, 8, 1], [0.93, 134, 8, 1]];

// 外野の草に残った水たまり（横の割合・縦・大きさ）
const PUDDLES = [[0.28, 84, 8, 1], [0.66, 97, 9, 1], [0.09, 140, 8, 1]];

// 埋めた爆弾の穴（横の割合・縦・大きさ）
const INFIELD_HOLE = { edge: [128, 96, 62], base: [150, 114, 74] };
const FILLED = [[0.27, 95, 9, 2], [0.7, 79, 8, 2], [0.08, 138, 8, 2], [0.347, 142, 6, 1.6], [0.653, 140, 6, 1.6]];

// 外野の木漏れ日（横の割合・縦・大きさ）
const DAPPLES = [[0.2, 104, 9, 4], [0.34, 82, 10, 4], [0.47, 70, 8, 3], [0.6, 84, 11, 4], [0.77, 92, 9, 4], [0.9, 122, 7, 3], [0.1, 128, 7, 3]];

const MOWN_WIDTH = 16; // 縦の縞に刈った芝の、縞の幅

export const enemyColors = (enemyTeam) => {
  const { cap, capShade, brim, cloth, clothShade, shoe } = teamStyle(enemyTeam).colors;
  return { c: hex(cap), s: hex(capShade), r: hex(brim), b: hex(cloth), d: hex(clothShade), h: hex(shoe) };
};
export const fanColors = ({ c, s: capShade, b, d }) => ({ cap: c, capShade, cloth: b, clothShade: d });
const BEAT_MS = 260; // 観客の動きが入れかわる間隔
const backgrounds = new Map();
// 観客の色は対戦相手ごとに違うので、チームごとに分けて覚えておく
function background(width, enemyTeam, isHome, ms) {
  const beat = Math.floor(ms / BEAT_MS) % 3;
  const key = `${parkOf(enemyTeam).name}/${enemyTeam}/${width}/${isHome}/${beat}`;
  const [left, right] = isHome ? [enemyColors(enemyTeam), OWN_COLORS] : [OWN_COLORS, enemyColors(enemyTeam)]; // 応援席は、先攻が左、後攻が右
  if (!backgrounds.has(key)) backgrounds.set(key, paintBackground(width, enemyTeam, parkOf(enemyTeam), { left, right }, beat));
  return backgrounds.get(key);
}

function paintBackground(width, team, { name, field: colors, snow, puddle: water, filled, dapple, isMown, isDeck, isOpen }, fans, beat) {
  const img = { w: width, h: FIELD_H, data: new Uint8ClampedArray(width * FIELD_H * 4) };
  const home = project(width, [56, 87]);
  if (isDeck) paintSea((x, y, color) => put(img, x, y, color), width, FIELD_H, colors.sea);
  else if (isOpen) paintAirfield((x, y, color) => put(img, x, y, color), width, FIELD_H, colors, beat);
  else if (WOODS[name]) drawWoods(img, WOODS[name], colors.tree, snow ?? colors.ground);
  else for (let y = 0; y < FIELD_H; y++) for (let x = 0; x < width; x++) {
    put(img, x, y, colors.woods[((x * 7 + y * 13) % 11 < 4) ^ ((x >> 2) + (y >> 2)) % 3 === 0 ? 1 : 0]);
  }
  // 外野の柵。両翼から中堅へ、弓なりに広がる。球場ごとに、近さと高さが違う（park_traits.js）
  const spotX = (x) => CENTER + (x - width / 2) / (width / 118);
  const highs = Array.from({ length: width }, (_, x) => highAt(team, spotX(x)));
  const edges = Array.from({ length: width }, (_, x) => {
    const t = (x / width) * 1.04 - 0.02;
    return Math.round(TOP_Y - 7 + (2 * t - 1) ** 2 * 58 + nearAt(team, spotX(x)) * SCALE_Y);
  });
  if (!isOpen) drawStands((x, y, color) => put(img, x, y, color), width, edges.map((edge, x) => edge - highs[x]), { wood: colors.fence, isSnowy: Boolean(snow) }, { left: fanColors(fans.left), right: fanColors(fans.right) }, beat);
  if (!isOpen) edges.forEach((edge, x) => {
    for (let y = edge; y < FIELD_H; y++) {
      const radius = Math.hypot((x - home[0]) * 0.8, (y - home[1]) * 1.25);
      put(img, x, y, isDeck ? deckColor(x, y, Math.round(home[0]), colors) : colors.grass[Math.floor(isMown ? Math.abs(x - home[0] + MOWN_WIDTH / 2) / MOWN_WIDTH : radius / 15) % 2]);
    }
    for (let down = 0; down <= highs[x]; down++) put(img, x, edge - highs[x] + down, fenceColor(wallAt(team, spotX(x)), x, down, highs[x], colors));
  });
  if (snow) {
    // 柵の内側へ寄せた雪
    edges.forEach((edge, x) => {
      const bank = 4 + Math.round(1.5 * Math.sin(x / 9) + Math.sin(x / 4));
      for (let y = edge + 1; y <= edge + bank; y++) put(img, x, y, y > edge + bank - 1 ? snow.shade : snow.light);
    });
    drawDrifts((x, y, color) => put(img, x, y, color), width, snow);
    for (const [x, y, rx, ry] of BARE_SPOTS) barePatch((px, py) => put(img, px, py, colors.bare), width * x, y, rx, ry);
  }
  if (water) for (const [x, y, rx, ry] of PUDDLES) puddle((px, py, color) => put(img, px, py, color), Math.round(width * x), y, rx, ry, water);
  if (filled) for (const [x, y, rx, ry] of FILLED.slice(0, 3)) filledHole((px, py, color) => put(img, px, py, color), Math.round(width * x), y, rx, ry, filled);
  if (dapple) for (const [x, y, rx, ry] of DAPPLES) sunSpot((px, py, color) => put(img, px, py, color), Math.round(width * x), y, rx, ry, dapple);
  const [cx, cy] = project(width, [56, 60]);
  const wide = width / 118;
  if (snow) { // 内野から寄せた雪
    ellipse(img, cx, cy + 1, 41 * wide, 35 * SCALE_Y + 1, snow.shade);
    ellipse(img, cx, cy, 41 * wide, 35 * SCALE_Y, snow.light);
  }
  ellipse(img, cx, cy, 39 * wide, 34 * SCALE_Y, colors.dirtEdge);
  ellipse(img, cx, cy, 38 * wide, 33 * SCALE_Y, colors.dirt);
  if (isDeck) { // 内野の四角だけは、砂をまかずに板を見せる
    const [mx, my] = project(width, [56, 62]);
    for (let y = -20 * SCALE_Y; y <= 20 * SCALE_Y; y++) { const half = 20 * wide * (1 - Math.abs(y) / (20 * SCALE_Y)); for (let x = Math.round(mx - half); x <= mx + half; x++) put(img, x, Math.round(my + y), deckColor(x, Math.round(my + y), Math.round(home[0]), colors)); }
  } else drawDiamond(img, [56, 62], 20, colors.infield ?? colors.grass[0]);
  ellipse(img, home[0], home[1], 13 * wide, 9, colors.dirt);
  if (filled) for (const [x, y, rx, ry] of FILLED.slice(3)) filledHole((px, py, color) => put(img, px, py, color), Math.round(width * x), y, rx, ry, INFIELD_HOLE); // 内野の土の穴
  const mound = project(width, [56, 63]);
  ellipse(img, mound[0], mound[1], 6 * wide, 5, colors.dirtEdge);
  ellipse(img, mound[0], mound[1], 5 * wide, 4, colors.mound);
  if (snow) drawInfieldSnow((x, y, color) => put(img, x, y, color), { center: project(width, [56, 60]), size: [39.4 * wide, 34.4 * SCALE_Y], height: img.h, spotOf: (x, y) => [(x - width / 2) / wide + CENTER, (y - TOP_Y) / SCALE_Y - 5] }, colors.grass);
  if (snow) drawInfieldIce((x, y, color) => put(img, x, y, color), (at) => project(width, at));
  // ファウルゾーンの線
  const drawFoulLines = (length, color) => [-1, 1].forEach((side) => {
    let far = length;
    while (87 - far < fenceY(team, 56 + side * far) - 1) far -= 1; // 柵の手前まで
    line(img, home, project(width, [56 + side * far, 87 - far]), color);
  });
  drawFoulLines(FOUL_LENGTH, colors.groove ?? COLORS.chalk);
  if (colors.groove) drawFoulLines(DIRT_FOUL_LENGTH, COLORS.chalk); // 雪の上は溝の線、土の上だけ白線にする
  for (const base of [[82, 61], [56, 37], [30, 61], [56, 87]]) drawBase(img, base);
  if (dapple) drawBoughs(img, edges, colors.tree);
  if (isDeck) paintMast((x, y, color) => put(img, x, y, color), project(width, MAST_AT).map(Math.round));
  return img;
}

// すべりこみで上がる土ぼこり
function drawSlideDust(img, x, y, slideMs, toward) {
  for (let i = 0; i < 7; i += 1) {
    const age = slideMs - i * 45;
    if (age < 0 || age > 320) continue;
    const size = 1 + age / 150;
    ellipse(img, x - toward * (5 + i * 2.2), y - age / 60 - (i % 3), size + 1, size, i % 2 ? DUST[0] : DUST[1]);
  }
}

function poseName({ sign, isThrowing, isSliding, catching, isMoving, isReady }, step) {
  if (sign) return sign;
  if (isSliding) return 'slide';
  if (isThrowing) return 'throw';
  if (catching) return catching;
  if (isMoving) return step ? 'runA' : 'runB';
  return isReady ? 'ready' : 'stand';
}

// 絵の中で、グラブをはめている手（本人から見た左右）
const GLOVE_HAND = { stand: 'left', ready: 'left', high: 'right', low: 'right' };
function drawPerson(img, person, colors, ms, seed) {
  const { at, dx, dy = 0, isMoving, isFielder, isSliding, slideMs } = person;
  const [x, y] = project(img.w, at).map(Math.round);
  darken(img, x, y, isSliding ? 9 : 6, 2);
  if (isSliding) drawSlideDust(img, x, y, slideMs, dx < 0 ? -1 : 1);
  const step = Math.floor((ms + seed * 37) / 95) % 2 === 0;
  const name = poseName(person, step);
  const isAway = isMoving && name.startsWith('run') && dy < -Math.abs(dx) * 0.35;
  const sprite = isAway ? backOf(SPRITES[name]) : SPRITES[name];
  const hand = isFielder && GLOVE_HAND[name]; // 正面を向く形は、グラブの手で左右を決める
  const isFlipped = hand ? (hand === 'left') === Boolean(person.isLeft) : (isMoving || person.isThrowing || isSliding) && dx < 0;
  const palette = { ...colors, k: INK, f: COLORS.skin, g: isFielder ? COLORS.glove : COLORS.skin, n: HAIR };
  const left = x - (isSliding ? 9 : 6);
  sprite.forEach((row, j) => [...row].forEach((code, i) => {
    if (code !== '.') put(img, left + (isFlipped ? row.length - 1 - i : i), y - sprite.length + 1 + j, palette[code]);
  }));
}

// 失策した人の頭の上に出す「！」
const MISS = ['##', '##', '##', '##', '..', '##'];
function drawMiss(img, at) {
  const [x, y] = project(img.w, at).map(Math.round);
  const top = Math.max(48, y - 30);
  for (let j = -2; j < MISS.length + 2; j++) for (let i = -2; i < 4; i++) {
    put(img, x + i - 1, top + j, MISS[j]?.[i] === '#' ? COLORS.out : COLORS.paper);
  }
}

function drawMark(img, { isOut, isMiss, at, sinceMs }) {
  if (isMiss) return drawMiss(img, at);

  const [x, y] = project(img.w, at);
  const letters = isOut ? ['ひ', 'け'] : ['よ', 'し'];
  const [width, height] = [letters.length * GLYPH_SIZE + MARK_PAD * 2, GLYPH_SIZE + MARK_PAD * 2];
  const left = Math.min(img.w - width - 1, Math.max(1, Math.round(x - width / 2)));
  const top = Math.min(FIELD_H - height - 1, Math.max(48, Math.round(y - 34 - Math.min(5, sinceMs / 30))));
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const isEdge = j === 0 || i === 0 || j === height - 1 || i === width - 1;
    put(img, left + i, top + j, isEdge ? INK : COLORS.paper);
  }
  letters.forEach((letter, n) => GLYPHS[letter].forEach((row, j) => [...row].forEach((dot, i) => {
    if (dot === '#') put(img, left + MARK_PAD + n * GLYPH_SIZE + i, top + MARK_PAD + j, isOut ? COLORS.out : COLORS.safe);
  })));
}

// 審判。黒い服で、本塁のうしろと、塁のそばに立つ
const UMPIRE_COLORS = { c: [51, 53, 63], s: [34, 36, 44], r: [27, 29, 36], b: [58, 61, 73], d: [40, 42, 51], h: [29, 30, 37] };
const UMPIRES = [[60, 97], [94, 57], [64, 32], [17, 57]].map((at) => ({ at, dx: 0, isReady: true, colors: UMPIRE_COLORS }));

// ring は、飛びつく所の目印の輪（{ at, size, outer, color }）
// 曳光弾の返球。光の線が、球のうしろに残って、少しずつ消える。beam は { from, to, q（球の進み）, fade（消えた割合） }
const BEAM = [[5, [255, 120, 40], 0.35], [3, [255, 214, 90], 0.7], [1, [255, 255, 236], 1]];
function drawBeam(img, { from, to, q, fade }) {
  const [start, end] = [from, to].map((at) => project(img.w, at));
  const steps = Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1]) * 1.5);
  for (const [radius, color, alpha] of BEAM) {
    const share = alpha * (1 - fade);
    const touched = new Set();
    for (let i = 0; i <= steps * q; i++) {
      const [cx, cy] = [0, 1].map((k) => Math.round(start[k] + ((end[k] - start[k]) * i) / steps - (k ? 5 : 0)));
      for (let y = cy - radius; y <= cy + radius; y++) for (let x = cx - radius; x <= cx + radius; x++) {
        const at = (y * img.w + x) * 4;
        if (x < 0 || y < 0 || x >= img.w || y >= img.h || touched.has(at) || (x - cx) ** 2 + (y - cy) ** 2 > radius ** 2) continue;
        touched.add(at);
        for (let k = 0; k < 3; k++) img.data[at + k] += (color[k] - img.data[at + k]) * share;
      }
    }
  }
}

const LEAN = { high: 10, beforeMs: 260, ms: 1100 }; // 船の傾き。球が曲がる少し前から傾き、もどる
export function composeField({ plan, ms, isOwnBatting, isHome = false, lefties = [], ring, beam }, width, enemyTeam) {
  const base = background(width, enemyTeam, isHome, ms);
  const img = { w: base.w, h: base.h, data: base.data.slice() };
  if (plan.quirk?.kind === 'stuck') puddle((x, y, color) => put(img, x, y, color), ...project(img.w, plan.quirk.at).map(Math.round), 11, 4, parkOf(enemyTeam).puddle); // 球がうまる、ぬかるみ
  const enemy = enemyColors(enemyTeam);
  const [batting, fielding] = isOwnBatting ? [OWN_COLORS, enemy] : [enemy, OWN_COLORS];
  const { people, runners, ball, marks } = fieldPose(plan, ms);
  const umpires = UMPIRES.map((one) => ({ ...one }));
  marks.filter(({ isMiss }) => !isMiss).forEach(({ at, isOut, isCall }) => { // いちばん近い審判が、判定する
    if (isCall) return void umpires.forEach((one) => { one.sign = 'signOut'; }); // 内野飛球。審判が全員、手を上げて知らせる
    const near = umpires.reduce((best, one) => (Math.hypot(one.at[0] - at[0], one.at[1] - at[1]) < Math.hypot(best.at[0] - at[0], best.at[1] - at[1]) ? one : best));
    near.sign = isOut ? 'signOut' : 'signSafe';
  });
  [...people.map((one, i) => ({ ...one, colors: fielding, seed: i, isLeft: lefties.includes(one.name) })), ...runners.map((one, i) => ({ ...one, colors: batting, seed: i + 20 })), ...umpires.map((one, i) => ({ ...one, seed: i + 40 }))]
    .sort((a, b) => a.at[1] - b.at[1])
    .forEach((one) => drawPerson(img, one, one.colors, ms, one.seed));
  if (beam) drawBeam(img, beam);
  if (plan.quirk) {
    const { atMs, at } = plan.quirk;
    const pathOf = (from, to) => Array.from({ length: Math.max(0, Math.ceil((to - from) / 12)) }, (_, i) => fieldPose(plan, from + i * 12).ball).map((one) => { const [px, py] = project(img.w, one.at); return [px, py - one.height * SCALE_Y]; });
    paintTrail((x, y, color) => put(img, x, y, color), { before: pathOf(0, Math.min(ms, atMs)), at: pathOf(atMs, atMs + 1)[0] ?? project(img.w, at), after: pathOf(atMs, Math.min(ms, plan.ball[1]?.t1 ?? plan.ball[0].t1)) }, ms - atMs);
  }
  const [x, y] = project(img.w, ball.at).map(Math.round);
  const lift = Math.round(ball.height * SCALE_Y);
  const size = 2 + (ball.height > 18 ? 1 : 0);
  if (plan.splash && ms >= plan.splash.atMs) paintSplash((px, py, color) => put(img, px, py, color), [x, y], ms - plan.splash.atMs);
  else {
    darken(img, x, y, 3, 1);
    ellipse(img, x, y - lift - 2, size + 1, size + 1, INK);
    ellipse(img, x, y - lift - 2, size, size, COLORS.ball);
  }
  marks.forEach((mark) => drawMark(img, mark));
  if (ring) {
    const [ringX, ringY] = project(img.w, ring.at);
    drawRing(img, ringX, ringY - 6, ring);
  }
  if (plan.quirk?.kind === 'sway') leanShip(img, plan.quirk.side * LEAN.high * Math.sin(Math.PI * Math.min(1, Math.max(0, (ms - plan.quirk.atMs + LEAN.beforeMs) / LEAN.ms))));
  return img;
}
