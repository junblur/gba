// canvas への貼り付け（paintAll）の試験。偽の canvas と偽の root で行う。
import test from 'node:test';
import assert from 'node:assert/strict';
import { paintAll, paintImage } from '../js/scene.js';
import { SCENE_W, SCENE_H, STAGE, HERO_KEYS } from '../js/pixels.js';

function solidScene(color) {
  return { w: SCENE_W, h: SCENE_H, ox: 0, oy: 0, pal: [color], rows: Array(SCENE_H).fill('0'.repeat(SCENE_W)) };
}
function fakeSprite(color) {
  return { w: 4, h: 6, ox: -2, oy: -6, pal: [color], rows: ['0000', '0000', '0000', '0000', '0000', '0000'] };
}
const HERO_COLORS = { base: '#ff0000', smirk: '#ff1000', kiai: '#ffff00', shock: '#00ffff', cry: '#ff00ff' };
function fakeArt() {
  const sprites = { opp_base: fakeSprite('#0000ff') };
  for (const k of HERO_KEYS) sprites['hero_' + k] = fakeSprite(HERO_COLORS[k]);
  return {
    sprites,
    scenes: { camp: solidScene('#808080'), field: solidScene('#a0a0a0') },
    icons: { batting: { w: 16, h: 16, ox: 0, oy: 0, pal: ['#112233'], rows: Array(16).fill('0'.repeat(16)) } },
  };
}
function fakeCanvas(dataset) {
  const cv = { dataset, style: {}, puts: [] };
  cv.getContext = () => ({ putImageData: (im, x, y) => cv.puts.push({ im, x, y }) });
  return cv;
}
function fakeRoot(canvases) {
  return {
    querySelectorAll(sel) {
      if (sel === 'canvas[data-scene]') return canvases.filter(c => c.dataset.scene !== undefined);
      if (sel === 'canvas[data-icon]') return canvases.filter(c => c.dataset.icon !== undefined);
      return [];
    },
  };
}
const env = { viewportWidth: 390, dpr: 3, makeImageData: (data, w, h) => ({ data, width: w, height: h }) };
const at = (im, x, y) => Array.from(im.data.slice((y * im.width + x) * 4, (y * im.width + x) * 4 + 4));

test('paintAll: data-scene を読んで、場面を描く（putImageData が1回、240×160）', () => {
  const cv = fakeCanvas({ scene: 'camp' });
  const r = paintAll(fakeRoot([cv]), { art: fakeArt(), ...env });
  assert.deepEqual(r, { painted: 1, failed: 0 });
  assert.equal(cv.puts.length, 1);
  // 390@3 → k=4。canvas 自体を端末の解像度で持つ。高さは箱が整数のCSS px（214）なので 642画素（640 + 端を延ばした2行）
  assert.equal(cv.puts[0].im.width, 960); assert.equal(cv.puts[0].im.height, 642);
  assert.equal(cv.width, 960); assert.equal(cv.height, 642);
  assert.deepEqual(at(cv.puts[0].im, 0, 0), [128, 128, 128, 255]);
  assert.deepEqual(at(cv.puts[0].im, 3, 3), [128, 128, 128, 255]);
});

test('paintAll: data-hero・data-opp が spec に渡る（表情ごとに別の絵、opp は field の右）', () => {
  const [hx, hy] = STAGE.field.hero, [ox, oy] = STAGE.field.opp;
  const cv = fakeCanvas({ scene: 'field', hero: 'kiai', opp: '1' });
  paintAll(fakeRoot([cv]), { art: fakeArt(), ...env });
  const im = cv.puts[0].im;
  assert.deepEqual(at(im, hx * 4, (hy - 3) * 4), [255, 255, 0, 255], '主人公は kiai の色');
  assert.deepEqual(at(im, ox * 4, (oy - 3) * 4), [0, 0, 255, 255], '他部隊が右にいる');
  const cv2 = fakeCanvas({ scene: 'field', hero: 'cry' });
  paintAll(fakeRoot([cv2]), { art: fakeArt(), ...env });
  assert.deepEqual(at(cv2.puts[0].im, hx * 4, (hy - 3) * 4), [255, 0, 255, 255], 'cry の色');
  assert.deepEqual(at(cv2.puts[0].im, ox * 4, (oy - 3) * 4), [160, 160, 160, 255], 'opp を指定しなければ出ない');
});

test('paintAll: data-own・data-rival が得点板になる', () => {
  const none = fakeCanvas({ scene: 'camp' });
  const sc = fakeCanvas({ scene: 'camp', own: '12', rival: '10' });
  paintAll(fakeRoot([none, sc]), { art: fakeArt(), ...env });
  let changed = 0;
  const a = none.puts[0].im, b = sc.puts[0].im;
  for (let i = 0; i < a.data.length; i++) if (a.data[i] !== b.data[i]) changed++;
  assert.ok(changed > 100, '得点板が描かれていない');
});

test('paintAll: data-icon は絵を k 倍にして描き、CSSの大きさは場面と同じ整数倍', () => {
  const cv = fakeCanvas({ icon: 'batting' });
  const r = paintAll(fakeRoot([cv]), { art: fakeArt(), ...env });
  assert.deepEqual(r, { painted: 1, failed: 0 });
  // 390@3 → k=4。16ドット×4 = 64端末画素 = 21.33 CSS px。箱は整数のCSS px に切り上げて 22px（66画素）
  assert.equal(cv.puts[0].im.width, 66); assert.equal(cv.puts[0].im.height, 66);
  assert.equal(cv.width, 66); assert.equal(cv.height, 66);
  assert.equal(cv.style.width, '22px');
  assert.equal(cv.style.height, '22px');
});

test('paintAll: canvas の CSS の幅・高さ・左余白が fitScale どおり', () => {
  const cv = fakeCanvas({ scene: 'camp' });
  paintAll(fakeRoot([cv]), { art: fakeArt(), ...env });          // 390@3 → k=4, 320, 左35
  assert.equal(cv.style.width, '320px');
  assert.equal(cv.style.height, '214px');                             // 213.333 でなく整数に切り上げ（Chrome は箱を整数のCSS px に丸める）
  assert.equal(cv.style.marginLeft, '35px');
  const cv2 = fakeCanvas({ scene: 'camp' });
  paintAll(fakeRoot([cv2]), { art: fakeArt(), viewportWidth: 375, dpr: 2, makeImageData: env.makeImageData });
  assert.equal(cv2.style.width, '360px');
  assert.equal(cv2.style.height, '240px');
  assert.equal(cv2.style.marginLeft, '7px');
  assert.equal(cv2.width, 720); assert.equal(cv2.height, 480);                // k=3
});

test('paintAll: 絵のデータが壊れた canvas があっても、ほかの canvas は描かれ、failed に数えられる、例外は出ない', () => {
  const art = fakeArt();
  art.scenes.field = { ...art.scenes.field, rows: art.scenes.field.rows.slice(1) };   // 行が足りない
  const ok = fakeCanvas({ scene: 'camp', hero: 'base' });
  const bad = fakeCanvas({ scene: 'field', hero: 'base' });
  const badHero = fakeCanvas({ scene: 'camp', hero: 'unknown' });
  const icon = fakeCanvas({ icon: 'batting' });
  const badIcon = fakeCanvas({ icon: 'nope' });
  let r;
  assert.doesNotThrow(() => { r = paintAll(fakeRoot([bad, ok, badHero, icon, badIcon]), { art, ...env }); });
  assert.deepEqual(r, { painted: 2, failed: 3 });
  assert.equal(ok.puts.length, 1); assert.equal(icon.puts.length, 1);
  assert.equal(bad.puts.length, 0);
});

test('paintAll: getContext が null でも、例外にならず failed に数える。art がなくても例外にならない', () => {
  const cv = fakeCanvas({ scene: 'camp' });
  cv.getContext = () => null;
  assert.deepEqual(paintAll(fakeRoot([cv]), { art: fakeArt(), ...env }), { painted: 0, failed: 1 });
  const cv2 = fakeCanvas({ scene: 'camp' });
  assert.deepEqual(paintAll(fakeRoot([cv2]), { art: null, ...env }), { painted: 0, failed: 1 });
});

test('paintAll: canvas がなければ何もしない', () => {
  assert.deepEqual(paintAll(fakeRoot([]), { art: fakeArt(), ...env }), { painted: 0, failed: 0 });
});

test('paintAll: 箱が絵より大きい分（端末の画素で数行）は、いちばん下の行を延ばして埋める。空白にならない', () => {
  const cv = fakeCanvas({ scene: 'camp' });
  paintAll(fakeRoot([cv]), { art: fakeArt(), ...env });          // 960×642。下の2行は余り
  const im = cv.puts[0].im;
  assert.deepEqual(at(im, 0, 639), [128, 128, 128, 255]);
  assert.deepEqual(at(im, 0, 641), [128, 128, 128, 255]);
  assert.deepEqual(at(im, 959, 641), [128, 128, 128, 255]);
});

// ---- 段階3b: paintImage（再生が毎コマ使う。画像1枚を canvas に貼る） ----
const solidImage = (w, h, rgba) => {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set(rgba, i * 4);
  return { w, h, data };
};

test('paintImage: 240×160 の画像を、整数倍で canvas に貼る。canvas の画素数・箱・左の余白が paintAll の場面と同じ', () => {
  const cv = fakeCanvas({});
  paintImage(cv, solidImage(240, 160, [10, 20, 30, 255]), env);
  assert.equal(cv.puts.length, 1);
  assert.equal(cv.puts[0].im.width, 960); assert.equal(cv.puts[0].im.height, 642);
  assert.equal(cv.width, 960); assert.equal(cv.height, 642);
  assert.deepEqual(at(cv.puts[0].im, 5, 5), [10, 20, 30, 255]);
  const ref = fakeCanvas({ scene: 'camp' });
  paintAll(fakeRoot([ref]), { art: fakeArt(), ...env });
  assert.equal(cv.style.width, ref.style.width); assert.equal(cv.style.height, ref.style.height);
  assert.equal(cv.style.marginLeft, ref.style.marginLeft);
});

test('paintImage: 画面の大きさ（viewportWidth, dpr）を渡すたびに、そのときの倍率で貼る（向きや大きさが変わったとき用）', () => {
  const cv = fakeCanvas({});
  const img = solidImage(240, 160, [1, 2, 3, 255]);
  paintImage(cv, img, { ...env, viewportWidth: 375, dpr: 2 });
  assert.equal(cv.width, cv.puts[0].im.width);
  const w1 = cv.width;
  paintImage(cv, img, { ...env, viewportWidth: 430, dpr: 3 });
  assert.ok(cv.width > w1, `${w1} → ${cv.width}`);
});

test('paintImage: canvas が使えなければ Error（呼ぶ側が受け止める）。同じ画像を何度貼っても、画素は同じ', () => {
  const bad = { dataset: {}, style: {}, getContext: () => null };
  assert.throws(() => paintImage(bad, solidImage(240, 160, [0, 0, 0, 255]), env), Error);
  const cv = fakeCanvas({});
  const img = solidImage(240, 160, [9, 9, 9, 255]);
  paintImage(cv, img, env); paintImage(cv, img, env);
  assert.deepEqual(Array.from(cv.puts[0].im.data), Array.from(cv.puts[1].im.data));
});

test('paintImage: env.maxK で倍率を下げられる（本文の高さを確保するため）。窓は額縁の幅の中央', () => {
  const cv = fakeCanvas({});
  paintImage(cv, solidImage(240, 160, [1, 2, 3, 255]), { ...env, viewportWidth: 320, dpr: 3, maxK: 3 });
  assert.equal(cv.width, 720);
  assert.equal(cv.style.width, '240px'); assert.equal(cv.style.marginLeft, '40px');
});
