// 実際の絵のデータ（js/art.js）の試験。形式、足元の位置、場面の合成が壊れていないか。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ART } from '../js/art.js';
import { SCENE_W, SCENE_H, STAGE, HERO_KEYS, decodeAsset, composeScene, composeIcon } from '../js/pixels.js';

// 段階3bの再生用の絵: 打者（後ろ姿。構え・振り。自軍は左の打席、他部隊は右の打席）と、投手（正面。構え・投げ）
const PLAY_SPRITES = ['batter_own_ready', 'batter_own_swing', 'batter_opp_ready', 'batter_opp_swing',
  'pitcher_own_ready', 'pitcher_own_throw', 'pitcher_opp_ready', 'pitcher_opp_throw'];

const all = () => [
  ...Object.entries(ART.sprites).map(([n, a]) => ['sprites/' + n, a]),
  ...Object.entries(ART.scenes).map(([n, a]) => ['scenes/' + n, a]),
  ...Object.entries(ART.icons).map(([n, a]) => ['icons/' + n, a]),
];
const opaqueBox = (img) => {
  let x0 = img.w, y0 = img.h, x1 = -1, y1 = -1;
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    if (img.data[(y * img.w + x) * 4 + 3] === 0) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1, n: x1 < 0 ? 0 : 1 };
};

test('art: 名前が決められた集合と一致する', () => {
  assert.deepEqual(Object.keys(ART.sprites).sort(), [...HERO_KEYS.map(k => 'hero_' + k), 'opp_base', ...PLAY_SPRITES].sort());
  assert.deepEqual(Object.keys(ART.scenes).sort(), ['camp', 'field']);
  assert.deepEqual(Object.keys(ART.icons).sort(), ['batting', 'defense', 'pitching']);
});

test('art: すべての絵で、行数=h、各行の長さ=w、文字は . か pal の範囲、palは #rrggbb（62色以内）', () => {
  for (const [name, a] of all()) {
    assert.equal(a.rows.length, a.h, name);
    assert.ok(a.rows.every(r => r.length === a.w), `${name}: 行の長さ`);
    assert.ok(a.pal.length >= 1 && a.pal.length <= 62, `${name}: 色数 ${a.pal.length}`);
    assert.ok(a.pal.every(c => /^#[0-9a-f]{6}$/.test(c)), `${name}: 色の形`);
    assert.doesNotThrow(() => decodeAsset(a), name);
  }
});

test('art: 背景は240×160で、透明な画素がない', () => {
  for (const n of ['camp', 'field']) {
    const img = decodeAsset(ART.scenes[n]);
    assert.equal(img.w, SCENE_W); assert.equal(img.h, SCENE_H);
    for (let i = 3; i < img.data.length; i += 4) assert.equal(img.data[i], 255, `${n}: 透明な画素がある`);
  }
});

test('art: 人物と小さな絵には、透明でない画素がある。主人公の基本は、足元で、横の中心が原点', () => {
  for (const [name, a] of all()) {
    if (name.startsWith('scenes/')) continue;
    assert.equal(opaqueBox(decodeAsset(a)).n, 1, name);
  }
  const base = ART.sprites.hero_base;
  assert.equal(base.oy + base.h, 0, '足元が原点の真下');
  const b = opaqueBox(decodeAsset(base));
  const centerX = (b.x0 + b.x1 + 1) / 2 + base.ox;
  assert.ok(Math.abs(centerX) <= 2, `横の中心が原点からずれている: ${centerX}`);
  assert.equal(b.y1 + 1 + base.oy, 0, '一番下の画素が足元');
});

test('art: 主人公の5種は、大きさ・位置が同じ（足元がずれない）で、絵は互いに違う', () => {
  const heroes = HERO_KEYS.map(k => ART.sprites['hero_' + k]);
  for (const h of heroes) {
    assert.equal(h.oy + h.h, 0);
    assert.deepEqual([h.w, h.h, h.ox, h.oy], [heroes[0].w, heroes[0].h, heroes[0].ox, heroes[0].oy]);
  }
  for (let i = 0; i < heroes.length; i++) for (let j = i + 1; j < heroes.length; j++) {
    const a = decodeAsset(heroes[i]).data, b = decodeAsset(heroes[j]).data;
    let d = 0; for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) d++;
    assert.ok(d > 8, `${HERO_KEYS[i]} と ${HERO_KEYS[j]} がほぼ同じ絵`);
  }
  const opp = ART.sprites.opp_base;
  assert.equal(opp.oy + opp.h, 0);
});

test('art: 再生用の絵（打者・投手）は、足元が原点で、構えと振り（投げ）で大きさ・位置が同じ。コマの間で絵は違い、自軍と他部隊でも違う', () => {
  for (const who of ['own', 'opp']) {
    for (const [a, b] of [[`batter_${who}_ready`, `batter_${who}_swing`], [`pitcher_${who}_ready`, `pitcher_${who}_throw`]]) {
      const A = ART.sprites[a], B = ART.sprites[b];
      assert.equal(A.oy + A.h, 0, a); assert.equal(B.oy + B.h, 0, b);
      assert.deepEqual([A.w, A.h, A.ox, A.oy], [B.w, B.h, B.ox, B.oy], `${a} と ${b} の枠`);
      assert.equal(opaqueBox(decodeAsset(A)).y1 + 1 + A.oy, 0, `${a}: 一番下の画素が足元`);
      const da = decodeAsset(A).data, db = decodeAsset(B).data;
      let d = 0; for (let k = 0; k < da.length; k++) if (da[k] !== db[k]) d++;
      assert.ok(d > 16, `${a} と ${b} がほぼ同じ絵`);
    }
  }
  for (const [o, p] of [['batter_own_ready', 'batter_opp_ready'], ['pitcher_own_ready', 'pitcher_opp_ready']]) {
    const da = decodeAsset(ART.sprites[o]).data, db = decodeAsset(ART.sprites[p]).data;
    let d = 0; const n = Math.min(da.length, db.length); for (let k = 0; k < n; k++) if (da[k] !== db[k]) d++;
    assert.ok(d > 16, `${o} と ${p} がほぼ同じ絵（色や向きが違うはず）`);
  }
  // 大きさ: 投手は高さ約30ドット（遠景用）、打者はそれより大きく、主人公（約60）より小さい
  for (const n of ['pitcher_own_ready', 'pitcher_own_throw', 'pitcher_opp_ready', 'pitcher_opp_throw']) {
    assert.ok(ART.sprites[n].h >= 26 && ART.sprites[n].h <= 34, `${n}: 高さ ${ART.sprites[n].h}`);
  }
  for (const n of ['batter_own_ready', 'batter_own_swing', 'batter_opp_ready', 'batter_opp_swing']) {
    assert.ok(ART.sprites[n].h > 34 && ART.sprites[n].h < ART.sprites.hero_base.h, `${n}: 高さ ${ART.sprites[n].h}`);
  }
  // 自軍の打者は左の打席、他部隊は右の打席に立つので、バットが中心（本塁）の側へ伸びる: 自軍は右へ、他部隊は左へ
  assert.ok(ART.sprites.batter_own_swing.ox + ART.sprites.batter_own_swing.w > 20, '自軍のバットが右へ伸びる');
  assert.ok(ART.sprites.batter_opp_swing.ox < -20, '他部隊のバットが左へ伸びる');
});

test('art: 人物は、決めた足元の位置に置いても、場面の窓からはみ出さない', () => {
  for (const [scene, who] of Object.entries(STAGE)) for (const [role, [fx, fy]] of Object.entries(who)) {
    const names = role === 'hero' ? HERO_KEYS.map(k => 'hero_' + k) : ['opp_base'];
    for (const n of names) {
      const s = ART.sprites[n];
      const x0 = fx + s.ox, y0 = fy + s.oy;
      assert.ok(x0 >= 0 && x0 + s.w <= SCENE_W && y0 >= 0 && y0 + s.h <= SCENE_H, `${scene}/${n}: ${x0},${y0} ${s.w}x${s.h}`);
    }
  }
});

test('art: composeScene が、実データで、すべての場面・表情・得点の組み合わせを例外なく作る', () => {
  let n = 0;
  for (const scene of ['camp', 'field']) for (const hero of [null, ...HERO_KEYS]) for (const opp of [false, true]) for (const score of [null, { own: 0, opp: 0 }, { own: 12, opp: 10 }, { own: 99, opp: 99 }]) {
    const img = composeScene(ART, { scene, hero, opp, score });
    assert.equal(img.data.length, SCENE_W * SCENE_H * 4); n++;
  }
  assert.equal(n, 2 * 6 * 2 * 4);
  for (const k of Object.keys(ART.icons)) assert.doesNotThrow(() => composeIcon(ART, k));
});

test('art: 絵のデータの大きさ（js/art.js）が1MB未満', () => {
  const bytes = fs.statSync(new URL('../js/art.js', import.meta.url)).size;
  assert.ok(bytes < 1024 * 1024, `${bytes} バイト`);
});
