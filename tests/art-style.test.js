// 人物の絵の「描き方の決まり」の試験（人物の描き直し v1）。
// 決まりの出どころ: ユーザーの「ドット絵修正指示（パワポケ/GBA風）」。
//   1 手と靴は、胴から離して浮かせる  2 輪郭は1ドットの極暗色で統一  3 塗りは、ベース色＋影色の2〜3階調  4 泥汚れの細かいノイズを描かない
import test from 'node:test';
import assert from 'node:assert/strict';
import { ART } from '../js/art.js';
import { decodeAsset, HERO_KEYS } from '../js/pixels.js';

const FRONT = [...HERO_KEYS.map(k => 'hero_' + k), 'opp_base'];                       // 正面の人物（主人公の5表情と他部隊の兵）
const PITCHERS = ['pitcher_own_ready', 'pitcher_own_throw', 'pitcher_opp_ready', 'pitcher_opp_throw'];
const BATTERS = ['batter_own_ready', 'batter_own_swing', 'batter_opp_ready', 'batter_opp_swing'];
const PEOPLE = [...FRONT, ...PITCHERS, ...BATTERS];
const MIN_PART = 30;                                                                   // これより小さい塊（汗の粒、火花など）は、効果として数えない

const hex = (d, i) => '#' + [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
const luma = (h) => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };

// 不透明な画素を、斜めもつなげて塊に分ける。各塊は { cells: [index...], colors: Set }
function parts(name) {
  const img = decodeAsset(ART.sprites[name]); const { w, h, data } = img;
  const seen = new Uint8Array(w * h), out = [];
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || data[s * 4 + 3] === 0) continue;
    const cells = [], colors = new Set(), stack = [s]; seen[s] = 1;
    while (stack.length) {
      const c = stack.pop(); cells.push(c); colors.add(hex(data, c * 4));
      const x = c % w, y = (c / w) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const n = ny * w + nx;
        if (!seen[n] && data[n * 4 + 3] !== 0) { seen[n] = 1; stack.push(n); }
      }
    }
    out.push({ cells, colors });
  }
  return { img, parts: out };
}

// 輪郭の色: 塊のいちばん外側（4方向のどれかが透明）の画素の色。人物の部品（大きな塊）だけを見る
function edgeColors(name) {
  const { img, parts: ps } = parts(name); const { w, h, data } = img; const set = new Set();
  const transparent = (x, y) => x < 0 || y < 0 || x >= w || y >= h || data[(y * w + x) * 4 + 3] === 0;
  for (const p of ps) {
    if (p.cells.length < MIN_PART) continue;
    for (const c of p.cells) {
      const x = c % w, y = (c / w) | 0;
      if (transparent(x - 1, y) || transparent(x + 1, y) || transparent(x, y - 1) || transparent(x, y + 1)) set.add(hex(data, c * 4));
    }
  }
  return set;
}

test('art-style: 正面の人物と投手は、頭と胴、左右の手、左右の靴の5つの塊に分かれる（手と靴が浮いている）', () => {
  for (const n of [...FRONT, ...PITCHERS]) {
    const big = parts(n).parts.filter(p => p.cells.length >= MIN_PART && p.colors.size > 1);
    assert.equal(big.length, 5, `${n}: 大きな塊が ${big.length} 個（頭と胴 + 手2 + 靴2 の5個のはず）`);
  }
});

test('art-style: 打者（後ろ姿）は、靴が胴から離れている（塊が4つ以上: 胴、靴2、手とバット）', () => {
  for (const n of BATTERS) {
    const big = parts(n).parts.filter(p => p.cells.length >= MIN_PART && p.colors.size > 1);
    assert.ok(big.length >= 4, `${n}: 大きな塊が ${big.length} 個`);
  }
});

test('art-style: 輪郭は、すべての人物で同じ1色の極暗色', () => {
  const all = new Set();
  for (const n of PEOPLE) {
    const e = edgeColors(n);
    assert.equal(e.size, 1, `${n}: 輪郭の色が ${e.size} 種類 ${[...e].join(' ')}`);
    for (const c of e) all.add(c);
  }
  assert.equal(all.size, 1, `人物ごとに輪郭の色が違う: ${[...all].join(' ')}`);
  assert.ok(luma([...all][0]) < 0.15, `輪郭が明るすぎる: ${[...all][0]}`);
});

test('art-style: 塗りは少ない階調（人物1枚の色は32色以内）で、泥汚れの色を使わない', () => {
  const DIRT = ['#8a6a48', '#a88a62'];
  for (const n of PEOPLE) {
    const pal = ART.sprites[n].pal;
    assert.ok(pal.length <= 32, `${n}: 色が ${pal.length} 色`);
    for (const d of DIRT) assert.ok(!pal.includes(d), `${n}: 泥汚れの色 ${d}`);
  }
});

test('art-style: 頭（帽子と顔と後垂れ）が大きい。正面の人物は、いちばん幅の広い行が、上から6割のうちにある', () => {
  for (const n of FRONT) {
    const { w, h, data } = decodeAsset(ART.sprites[n]);
    let best = -1, bestRow = 0, top = h, bottom = -1;
    for (let y = 0; y < h; y++) {
      let c = 0; for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3]) c++;
      if (c && y < top) top = y; if (c) bottom = y;
      if (c > best) { best = c; bestRow = y; }
    }
    assert.ok(bestRow - top < (bottom - top + 1) * 0.6, `${n}: いちばん広い行が ${bestRow - top}/${bottom - top + 1}`);
  }
});

// ---- 顔の表情は、前回の版（つり目・点目、隈、集中線）に戻す（ユーザー: 「キャラの表情は前回の方が好き」）----
const has = (n, c) => ART.sprites[n].pal.includes(c);
const BAG = '#c89498', SWEAT = '#58b0f0', WHITE = '#ffffff';

test('art-style(表情): 隈（目の下の影）は、基本とにやりの顔にだけある', () => {
  for (const n of ['hero_base', 'hero_smirk']) assert.ok(has(n, BAG), `${n}: 隈の色が無い`);
  for (const n of ['hero_kiai', 'hero_shock', 'hero_cry', 'opp_base']) assert.ok(!has(n, BAG), `${n}: 隈の色がある`);
});

test('art-style(表情): 気合は、人物の後ろに白い集中線がある（人物とは離れた小さな線）', () => {
  const { img, parts: ps } = parts('hero_kiai'); const { data } = img;
  let n = 0;
  for (const p of ps) {
    if (p.cells.length >= MIN_PART) continue;
    for (const c of p.cells) if (hex(data, c * 4) === WHITE) n++;
  }
  assert.ok(n >= 100, `集中線の白い画素が ${n} 個（100個以上のはず）`);
});

test('art-style(表情): 汗の粒は驚きにだけある（気合には汗も火花もない）', () => {
  assert.ok(has('hero_shock', SWEAT), 'hero_shock に汗の色が無い');
  for (const n of ['hero_kiai', 'hero_base', 'hero_smirk', 'opp_base']) assert.ok(!has(n, SWEAT), `${n}: 汗の色がある`);
});

// ---- 帽子のデザインも、前回の版に戻す（ひさしは暗い茶色、後垂れは帽子と同じ色、丸屋根は平らな上）----
test('art-style(帽子): ひさしは暗い茶色で、後垂れは帽子と同じ色（明るい後垂れの色を使わない）', () => {
  for (const n of [...FRONT, ...PITCHERS, ...BATTERS]) {
    const pal = ART.sprites[n].pal;
    assert.ok(pal.includes('#5a5030') || n.startsWith('batter'), `${n}: ひさしの暗い茶色が無い`);
    for (const c of ['#b8a870', '#968856', '#d0c48c', '#a89c68']) assert.ok(!pal.includes(c), `${n}: 明るい後垂れの色 ${c}`);
  }
});

test('art-style(帽子): 正面の帽子の丸屋根は、平らな上（いちばん上の行の幅が、いちばん広い行の5〜7割。丸い屋根だと3割以下）', () => {
  for (const n of ['hero_base', 'hero_smirk', 'hero_cry', 'opp_base']) {
    const { w, h, data } = decodeAsset(ART.sprites[n]);
    const width = (y) => { let a = -1, b = -1; for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3]) { if (a < 0) a = x; b = x; } return a < 0 ? 0 : b - a + 1; };
    let top = 0; while (width(top) === 0) top++;
    let widest = 0; for (let y = top; y < h; y++) widest = Math.max(widest, width(y));
    const topRow = width(top);
    assert.ok(topRow >= widest * 0.5 && topRow <= widest * 0.7, `${n}: 上の行の幅 ${topRow} / 最大 ${widest}`);
  }
});
