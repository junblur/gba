// 絵のデータ → 画素 の試験。偽の小さな絵（art）で、形式と合成の決まりを確かめる。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCENE_W, SCENE_H, STAGE, HERO_KEYS,
  decodeAsset, composeScene, composeIcon, drawDigits, FONT57, upscale,
} from '../js/pixels.js';

// 単色の背景（240x160）
function solidScene(color) {
  return { w: SCENE_W, h: SCENE_H, ox: 0, oy: 0, pal: [color], rows: Array(SCENE_H).fill('0'.repeat(SCENE_W)) };
}
// 4x6 の人物。足元の中心（下から2行目の外）が原点。赤=0、緑=1
function fakeSprite(col0 = '#ff0000') {
  return {
    w: 4, h: 6, ox: -2, oy: -6, pal: [col0, '#00ff00'],
    rows: ['.00.', '0000', '0110', '0000', '.00.', '0..0'],
  };
}
function fakeArt() {
  const sprites = { opp_base: fakeSprite('#0000ff') };
  for (const k of HERO_KEYS) sprites['hero_' + k] = fakeSprite('#ff0000');
  return {
    sprites,
    scenes: { camp: solidScene('#808080'), field: solidScene('#a0a0a0') },
    icons: { batting: { w: 2, h: 2, ox: 0, oy: 0, pal: ['#112233'], rows: ['0.', '.0'] } },
  };
}
const px = (img, x, y) => Array.from(img.data.slice((y * img.w + x) * 4, (y * img.w + x) * 4 + 4));
// 2枚の画像で、違う画素の座標を集める
function diff(a, b) {
  const out = [];
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
    const p = px(a, x, y), q = px(b, x, y);
    if (p.some((v, i) => v !== q[i])) out.push([x, y]);
  }
  return out;
}

test('decodeAsset: 透明と色を、RGBAに直す', () => {
  const img = decodeAsset({ w: 2, h: 1, ox: -1, oy: -1, pal: ['#ff8000', '#0000ff'], rows: ['.1'] });
  assert.equal(img.w, 2); assert.equal(img.h, 1); assert.equal(img.ox, -1); assert.equal(img.oy, -1);
  assert.deepEqual(Array.from(img.data), [0, 0, 0, 0, 0, 0, 255, 255]);
  const img0 = decodeAsset({ w: 1, h: 1, ox: 0, oy: 0, pal: ['#ff8000'], rows: ['0'] });
  assert.deepEqual(Array.from(img0.data), [255, 128, 0, 255]);
});

test('decodeAsset: 行の長さが違う・知らない文字・palの色が不正、は Error', () => {
  const ok = { w: 2, h: 2, ox: 0, oy: 0, pal: ['#000000'], rows: ['00', '00'] };
  assert.doesNotThrow(() => decodeAsset(ok));
  assert.throws(() => decodeAsset({ ...ok, rows: ['00', '0'] }), Error, '行の長さ');
  assert.throws(() => decodeAsset({ ...ok, rows: ['00'] }), Error, '行数');
  assert.throws(() => decodeAsset({ ...ok, rows: ['00', '0x'] }), Error, '知らない文字');
  assert.throws(() => decodeAsset({ ...ok, rows: ['00', '01'] }), Error, 'palの範囲外');
  assert.throws(() => decodeAsset({ ...ok, pal: ['red'] }), Error, '色の形');
  assert.throws(() => decodeAsset({ ...ok, pal: ['#12345'] }), Error, '色の桁');
  assert.throws(() => decodeAsset(null), Error);
});

test('composeScene: 背景だけ（hero なし）は、背景の画素と一致する', () => {
  const img = composeScene(fakeArt(), { scene: 'camp' });
  assert.equal(img.w, SCENE_W); assert.equal(img.h, SCENE_H);
  assert.equal(img.data.length, SCENE_W * SCENE_H * 4);
  assert.deepEqual(px(img, 0, 0), [128, 128, 128, 255]);
  assert.deepEqual(px(img, 239, 159), [128, 128, 128, 255]);
  const f = composeScene(fakeArt(), { scene: 'field', hero: null, opp: false, score: null });
  assert.deepEqual(px(f, 100, 100), [160, 160, 160, 255]);
});

test('composeScene: 人物は、足元の位置＋(ox,oy)に置かれ、透明な画素は背景のまま', () => {
  const [fx, fy] = STAGE.camp.hero;
  const img = composeScene(fakeArt(), { scene: 'camp', hero: 'base' });
  // 行1（0000）の左端 = (fx-2, fy-5)
  assert.deepEqual(px(img, fx - 2, fy - 5), [255, 0, 0, 255]);
  // 行2（0110）の中ほどは緑
  assert.deepEqual(px(img, fx - 1, fy - 4), [0, 255, 0, 255]);
  // 行0（.00.）の左端は透明 → 背景のまま
  assert.deepEqual(px(img, fx - 2, fy - 6), [128, 128, 128, 255]);
});

test('composeScene: 足元に影が付く（足元のまわりの背景が暗くなり、離れた画素は変わらない）', () => {
  const [fx, fy] = STAGE.camp.hero;
  const bare = composeScene(fakeArt(), { scene: 'camp' });
  const img = composeScene(fakeArt(), { scene: 'camp', hero: 'base' });
  // 人物の外側（足の左右）で、影の分だけ暗い
  const shadow = px(img, fx + 8, fy);
  assert.ok(shadow[0] < 128 && shadow[0] > 0, `影が暗くない: ${shadow}`);
  // 影の範囲の外は背景のまま
  assert.deepEqual(px(img, fx + 20, fy), px(bare, fx + 20, fy));
  assert.deepEqual(px(img, fx + 8, fy + 6), px(bare, fx + 8, fy + 6));
  assert.deepEqual(px(img, 0, 0), px(bare, 0, 0));
});

test('composeScene: opp は field のとき右に置かれる。camp では opp を指定しても置かない', () => {
  const [ox, oy] = STAGE.field.opp;
  const f = composeScene(fakeArt(), { scene: 'field', opp: true });
  assert.deepEqual(px(f, ox - 2, oy - 5), [0, 0, 255, 255]);
  const bare = composeScene(fakeArt(), { scene: 'camp' });
  const c = composeScene(fakeArt(), { scene: 'camp', opp: true });
  assert.deepEqual(diff(bare, c), []);
  // opp を指定しなければ、field でも置かない
  const f0 = composeScene(fakeArt(), { scene: 'field' });
  assert.deepEqual(px(f0, ox - 2, oy - 5), [160, 160, 160, 255]);
});

test('composeScene: 得点板が描かれる。own 3 と own 4 で、左側の数字の領域だけが変わる', () => {
  const a = composeScene(fakeArt(), { scene: 'field', score: { own: 3, opp: 2 } });
  const bare = composeScene(fakeArt(), { scene: 'field' });
  assert.ok(diff(a, bare).length > 100, '板が描かれていない');
  const b = composeScene(fakeArt(), { scene: 'field', score: { own: 4, opp: 2 } });
  const d = diff(a, b);
  assert.ok(d.length > 0, '数字が変わらない');
  for (const [x, y] of d) assert.ok(x >= 83 && x < 112 && y >= 9 && y < 28, `左の数字の外が変わった: ${x},${y}`);
});

test('composeScene: 得点が2桁（own 12, opp 10）でも、板の枠の外に数字の画素が出ない', () => {
  const bare = composeScene(fakeArt(), { scene: 'camp' });
  const img = composeScene(fakeArt(), { scene: 'camp', score: { own: 12, opp: 10 } });
  const d = diff(bare, img);
  assert.ok(d.length > 0);
  for (const [x, y] of d) assert.ok(x >= 80 && x <= 159 && y >= 6 && y <= 30, `枠の外に出た: ${x},${y}`);
  // 99 でも同じ
  const img99 = composeScene(fakeArt(), { scene: 'camp', score: { own: 99, opp: 99 } });
  for (const [x, y] of diff(bare, img99)) assert.ok(x >= 80 && x <= 159 && y >= 6 && y <= 30, `99で枠の外: ${x},${y}`);
});

test('composeScene: 得点 100 以上・負・小数・数でない値は、99 または 0 として描く', () => {
  const art = fakeArt();
  const same = (a, b) => assert.deepEqual(diff(composeScene(art, { scene: 'camp', score: a }), composeScene(art, { scene: 'camp', score: b })), []);
  same({ own: 150, opp: 1000 }, { own: 99, opp: 99 });
  same({ own: -3, opp: NaN }, { own: 0, opp: 0 });
  same({ own: 3.9, opp: '7' }, { own: 3, opp: 0 });
});

test('composeScene: 不明な scene と hero は Error。scene が 240x160 でないのも Error', () => {
  const art = fakeArt();
  assert.throws(() => composeScene(art, { scene: 'nowhere' }), Error);
  assert.throws(() => composeScene(art, { scene: 'camp', hero: 'angry' }), Error);
  assert.throws(() => composeScene({ ...art, sprites: {} }, { scene: 'camp', hero: 'base' }), Error, '人物の絵がない');
  const small = { ...art, scenes: { ...art.scenes, camp: { w: 4, h: 4, ox: 0, oy: 0, pal: ['#000000'], rows: ['0000', '0000', '0000', '0000'] } } };
  assert.throws(() => composeScene(small, { scene: 'camp' }), Error);
});

test('composeIcon: 小さな絵をそのままRGBAにする。ない名前は Error', () => {
  const img = composeIcon(fakeArt(), 'batting');
  assert.equal(img.w, 2); assert.equal(img.h, 2);
  assert.deepEqual(px(img, 0, 0), [17, 34, 51, 255]);
  assert.deepEqual(px(img, 1, 0), [0, 0, 0, 0]);
  assert.throws(() => composeIcon(fakeArt(), 'nope'), Error);
});

test('drawDigits: 範囲外の座標に描いても例外にならず、範囲内の画素だけ変わる', () => {
  const mk = () => ({ w: 10, h: 10, data: new Uint8ClampedArray(10 * 10 * 4) });
  const img = mk();
  assert.doesNotThrow(() => drawDigits(img, -3, -3, '88', [255, 255, 255, 255], 2));
  assert.ok(Array.from(img.data).some(v => v !== 0), '範囲内にも描かれない');
  assert.doesNotThrow(() => drawDigits(img, 8, 8, '8', [255, 255, 255, 255], 2));
  assert.doesNotThrow(() => drawDigits(img, 1000, 1000, '8', [255, 255, 255, 255], 2));
  assert.equal(img.data.length, 400);
  assert.ok(FONT57['0'].length === 7 && FONT57['0'][0].length === 5 && FONT57['-'].length === 7);
});

test('upscale: 1画素を k×k の同じ色の塊にする（最近傍）。元の画像は変えない', () => {
  const src = { w: 2, h: 2, data: new Uint8ClampedArray([1, 2, 3, 255, 4, 5, 6, 255, 7, 8, 9, 255, 0, 0, 0, 0]) };
  const copy = Array.from(src.data);
  const up = upscale(src, 3);
  assert.equal(up.w, 6); assert.equal(up.h, 6); assert.equal(up.data.length, 6 * 6 * 4);
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
    const o = (y * 6 + x) * 4, so = (Math.floor(y / 3) * 2 + Math.floor(x / 3)) * 4;
    assert.deepEqual(Array.from(up.data.slice(o, o + 4)), copy.slice(so, so + 4), `${x},${y}`);
  }
  assert.deepEqual(Array.from(src.data), copy);
  assert.deepEqual(Array.from(upscale(src, 1).data), copy);
});

test('upscale: k が1以上の整数でなければ Error', () => {
  const src = { w: 1, h: 1, data: new Uint8ClampedArray(4) };
  for (const k of [0, -1, 1.5, NaN, undefined, '2']) assert.throws(() => upscale(src, k), Error, String(k));
});

test('upscale: 出力の大きさを大きく指定すると、足りない分は右端・下端の画素を延ばして埋める', () => {
  const src = { w: 2, h: 2, data: new Uint8ClampedArray([1, 1, 1, 255, 2, 2, 2, 255, 3, 3, 3, 255, 4, 4, 4, 255]) };
  const up = upscale(src, 2, 5, 6);                               // 本来は 4×4。幅が1、高さが2、足りない
  assert.equal(up.w, 5); assert.equal(up.h, 6); assert.equal(up.data.length, 5 * 6 * 4);
  const px = (x, y) => up.data[(y * 5 + x) * 4];
  assert.deepEqual([px(0, 0), px(2, 0), px(4, 0)], [1, 2, 2], '右端の画素が延びる');
  assert.deepEqual([px(0, 0), px(0, 2), px(0, 5)], [1, 3, 3], '下端の画素が延びる');
  assert.equal(px(4, 5), 4, '右下の角');
});

test('upscale: 出力の大きさが k 倍より小さい、または整数でなければ Error', () => {
  const src = { w: 2, h: 2, data: new Uint8ClampedArray(16) };
  assert.throws(() => upscale(src, 2, 3, 4), Error);
  assert.throws(() => upscale(src, 2, 4, 3), Error);
  assert.throws(() => upscale(src, 2, 4.5, 4), Error);
});
