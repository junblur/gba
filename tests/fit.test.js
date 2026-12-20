// 場面の窓の大きさ（端末の画素で整数倍）の試験。
import test from 'node:test';
import assert from 'node:assert/strict';
import { fitScale, boxSize } from '../js/fit.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('fitScale: 390幅・倍率3 → k=4、320、左35', () => {
  const r = fitScale({ viewportWidth: 390, dpr: 3 });
  assert.equal(r.k, 4); near(r.cssWidth, 320); near(r.left, 35);
});

// 左の余白は整数のCSS px（7.5 ではなく 7）。Chrome は 7.5px を 8px に丸めて描くので、最初から整数にして、どのブラウザでも同じ位置にする
test('fitScale: 375幅・倍率2 → k=3、360、左7', () => {
  const r = fitScale({ viewportWidth: 375, dpr: 2 });
  assert.equal(r.k, 3); near(r.cssWidth, 360); near(r.left, 7);
});

test('fitScale: 430幅・倍率3 → k=5、400、左15', () => {
  const r = fitScale({ viewportWidth: 430, dpr: 3 });
  assert.equal(r.k, 5); near(r.cssWidth, 400); near(r.left, 15);
});

test('fitScale: 1280幅・倍率1 → k=2、480（最大幅で止まる）', () => {
  const r = fitScale({ viewportWidth: 1280, dpr: 1 });
  assert.equal(r.k, 2); near(r.cssWidth, 480); near(r.left, 400);
});

test('fitScale: 320幅・倍率2 → k=2、240', () => {
  const r = fitScale({ viewportWidth: 320, dpr: 2 });
  assert.equal(r.k, 2); near(r.cssWidth, 240); near(r.left, 40);
});

test('fitScale: 幅が極端に小さくても k は1以上、左は負にならない', () => {
  const r = fitScale({ viewportWidth: 100, dpr: 1 });
  assert.equal(r.k, 1); near(r.cssWidth, 240); assert.equal(r.left, 0);
});

test('fitScale: 壊れた値（0、NaN、未指定の倍率）でも、k=1以上の有限な値を返す', () => {
  for (const arg of [{ viewportWidth: 0, dpr: 0 }, { viewportWidth: NaN, dpr: NaN }, { viewportWidth: 390, dpr: -1 }, { viewportWidth: 390 }]) {
    const r = fitScale(arg);
    assert.ok(Number.isInteger(r.k) && r.k >= 1, JSON.stringify(arg));
    assert.ok(Number.isFinite(r.cssWidth) && Number.isFinite(r.left) && r.left >= 0, JSON.stringify(arg));
  }
});

test('fitScale: 幅は端末の画素の整数、左の余白は整数のCSS px（にじまない・ブラウザが丸めない）', () => {
  for (const dpr of [1, 2, 3]) for (const vw of [320, 360, 375, 390, 412, 414, 428, 430, 768, 1280]) {
    const r = fitScale({ viewportWidth: vw, dpr });
    const w = r.cssWidth * dpr, l = r.left * dpr;
    assert.ok(Number.isInteger(r.left), `左 ${vw}@${dpr}: ${r.left} が整数のCSS pxでない`);
    assert.ok(r.left * 2 + r.cssWidth <= vw + 1e-9, `${vw}@${dpr}: 窓が右にはみ出す`);
    assert.ok(Math.abs(w - Math.round(w)) < 1e-9, `幅 ${vw}@${dpr}: ${w}`);
    assert.ok(Math.abs(l - Math.round(l)) < 1e-9, `左 ${vw}@${dpr}: ${l}`);
    assert.equal(Math.round(w) % 240, 0, '240の整数倍');
  }
});

// Chrome は canvas の箱の高さを、整数のCSS px に丸める（213.34〜213.4 は 213 になり、640画素の窓が639画素に縮んだ。213.5 以上は 214 で 642画素）。
// そこで箱は整数のCSS px にし、canvas の画素数も「箱の大きさ × 倍率」にそろえて、ブラウザに丸める余地を与えない。
test('boxSize: 390@3 の場面（240×160、k=4）→ 箱は 320×214 CSS px、canvas は 960×642 画素', () => {
  assert.deepEqual(boxSize({ w: 240, h: 160, k: 4, dpr: 3 }), { cssW: 320, cssH: 214, devW: 960, devH: 642 });
});

test('boxSize: 割り切れるときはそのまま（375@2 は 360×240、720×480。430@3 は 400×267、1200×801）', () => {
  assert.deepEqual(boxSize({ w: 240, h: 160, k: 3, dpr: 2 }), { cssW: 360, cssH: 240, devW: 720, devH: 480 });
  assert.deepEqual(boxSize({ w: 240, h: 160, k: 5, dpr: 3 }), { cssW: 400, cssH: 267, devW: 1200, devH: 801 });
  assert.deepEqual(boxSize({ w: 240, h: 160, k: 2, dpr: 1 }), { cssW: 480, cssH: 320, devW: 480, devH: 320 });
});

test('boxSize: 16ドットの小さな絵（k=4、倍率3）→ 22 CSS px、66画素', () => {
  assert.deepEqual(boxSize({ w: 16, h: 16, k: 4, dpr: 3 }), { cssW: 22, cssH: 22, devW: 66, devH: 66 });
});

test('boxSize: 箱は整数のCSS px で、絵を k 倍にした大きさ以上、足りない分は倍率1つぶん未満', () => {
  for (const dpr of [1, 2, 3]) for (const k of [1, 2, 3, 4, 5, 6]) for (const [w, h] of [[240, 160], [16, 16]]) {
    const b = boxSize({ w, h, k, dpr });
    assert.ok(Number.isInteger(b.cssW) && Number.isInteger(b.cssH), `${w}x${h} k${k}@${dpr}`);
    assert.equal(b.devW, b.cssW * dpr); assert.equal(b.devH, b.cssH * dpr);
    assert.ok(b.devW >= k * w && b.devW < k * w + dpr, `幅 ${b.devW}`);
    assert.ok(b.devH >= k * h && b.devH < k * h + dpr, `高さ ${b.devH}`);
  }
});

test('boxSize: 壊れた倍率でも、整数の有限な値を返す', () => {
  for (const d of [0, -1, NaN, undefined]) {
    const b = boxSize({ w: 240, h: 160, k: 2, dpr: d });
    assert.ok(Number.isInteger(b.cssW) && Number.isInteger(b.devH), String(d));
  }
});

test('fitScale: maxK で倍率の上限を決められる（上限が自然な倍率より小さいときだけ効く）。窓は残りの幅の中央に寄る', () => {
  const a = fitScale({ viewportWidth: 320, dpr: 3, maxK: 3 });
  assert.equal(a.k, 3); assert.equal(a.cssWidth, 240); assert.equal(a.left, 40);
  const b = fitScale({ viewportWidth: 320, dpr: 3, maxK: 9 });
  assert.deepEqual(b, fitScale({ viewportWidth: 320, dpr: 3 }));
  assert.equal(fitScale({ viewportWidth: 320, dpr: 3, maxK: 0 }).k, 1);        // 上限が1未満でも、倍率は1以上
});
