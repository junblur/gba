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
test('index.html: 検索サイトに載せない指定（noindex, nofollow）がある', () => {
  const h = read('index.html');
  assert.match(h, /<meta\s+name="robots"\s+content="noindex,\s*nofollow"\s*>/);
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
test('style.css: 入力欄は user-select: text で、文字が16px以上（iPhoneで入力でき、拡大されない）', () => {
  const c = read('style.css');
  assert.match(c, /user-select:\s*none/);                         // 全体は選択不可のまま
  const rule = c.match(/(^|\n)textarea\s*\{[^}]*\}/);
  assert.ok(rule, 'textarea のルールがある');
  assert.match(rule[0], /-webkit-user-select:\s*text/);
  assert.match(rule[0], /(^|[^-])user-select:\s*text/);
  assert.ok(Number(rule[0].match(/font-size:\s*(\d+)px/)[1]) >= 16);
});
test('外部のURLを読み込まない', () => {
  for (const f of ['index.html', 'style.css', 'js/ui.js', 'js/main.js', 'js/persist.js', 'js/codec.js', 'js/teamio.js', 'js/idb.js', 'js/timeout.js']) {
    assert.doesNotMatch(read(f), /https?:\/\//);
  }
});
