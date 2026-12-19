import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
// PNGの幅と高さは、ファイルの先頭から16〜23バイト目に入っている
const pngSize = p => {
  const b = readFileSync(new URL('../' + p, import.meta.url));
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};

test('index.html: ホーム画面追加と画面表示に必要な指定がある', () => {
  const h = read('index.html');
  assert.match(h, /viewport-fit=cover/);
  assert.match(h, /apple-mobile-web-app-capable/);
  assert.match(h, /rel="apple-touch-icon"/);
  assert.match(h, /rel="manifest"/);
  assert.match(h, /type="module"/);
});
test('manifest: standalone で、アイコンのファイルが実在し、大きさが合う', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.display, 'standalone');
  for (const i of m.icons) {
    assert.ok(existsSync(new URL('../' + i.src, import.meta.url)));
    const [w, h] = pngSize(i.src);
    assert.equal(`${w}x${h}`, i.sizes);
  }
  assert.deepEqual(pngSize('icons/icon-180.png'), [180, 180]);
});
test('style.css: 連続タップの拡大防止、切り欠き・ホームバーの余白、ボタンの高さ', () => {
  const c = read('style.css');
  assert.match(c, /touch-action:\s*manipulation/);
  assert.match(c, /env\(safe-area-inset-bottom\)/);
  assert.match(c, /min-height:\s*56px/);
});
test('外部のURLを読み込まない', () => {
  for (const f of ['index.html', 'style.css', 'js/ui.js', 'js/main.js']) {
    assert.doesNotMatch(read(f), /https?:\/\//);
  }
});
