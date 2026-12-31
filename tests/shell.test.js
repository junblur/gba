import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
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
  assert.match(h, /type = 'module'/); // 部品は、起動のしくみ（tests/boot.test.js）が読み込む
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
test('index.html: アイコンの番号（?v=）が、絵の中身と合う（違えば python3 tools/make_icons.py）', () => {
  const links = [...read('index.html').matchAll(/href="(icons\/icon-(\d+)\.png)(?:\?v=(\w+))?"/g)];
  assert.deepEqual(links.map(m => m[2]).sort(), ['180', '32']);
  for (const [, path, size, version] of links) {
    assert.deepEqual(pngSize(path), [Number(size), Number(size)]);
    const hash = createHash('sha256').update(readFileSync(new URL('../' + path, import.meta.url))).digest('hex');
    assert.equal(version, hash.slice(0, 8));
  }
});
test('style.css: 連続タップの拡大防止、切り欠き・ホームバーの余白、ボタンの高さ', () => {
  const c = read('style.css');
  assert.match(c, /touch-action:\s*manipulation/);
  assert.match(c, /env\(safe-area-inset-bottom\)/);
  assert.match(c, /min-height:\s*var\(--btn-h\)/);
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
  for (const f of ['index.html', 'style.css', 'js/ui.js', 'js/main.js', 'js/persist.js', 'js/codec.js', 'js/teamio.js', 'js/idb.js', 'js/timeout.js', 'js/art.js', 'js/pixels.js', 'js/fit.js', 'js/scene.js', 'js/replay.js', 'js/timeline.js', 'js/sound.js', 'js/audio.js']) {
    assert.doesNotMatch(read(f), /https?:\/\//);
  }
});

test('style.css: 場面の窓と小さな絵は image-rendering: pixelated（補間しない）で、窓は額縁の中（画面の端まで広げない）', () => {
  const c = read('style.css');
  assert.match(c, /\.scene\s*\{[^}]*image-rendering:\s*pixelated/);
  assert.match(c, /\.icon\s*\{[^}]*image-rendering:\s*pixelated/);
  const wrap = c.match(/\.scene-wrap\s*\{[^}]*\}/);
  assert.ok(wrap, '.scene-wrap のルールがある');
  assert.doesNotMatch(wrap[0], /env\(safe-area-inset/);      // 外枠の内側なので、安全領域の分を打ち消さない
  assert.doesNotMatch(wrap[0], /margin:\s*-/);
});

test('題名: index.html の title と manifest の name が「外野戦線異状なし」で、旧題名が残っていない', () => {
  const h = read('index.html');
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.match(h, /<title>外野戦線異状なし<\/title>/);
  assert.equal(m.name, '外野戦線異状なし');
  assert.ok(m.short_name && !m.short_name.includes('灰色'));
  assert.doesNotMatch(h, /灰色/);
});

test('main.js: 効果音は webkitAudioContext にも対応し、入／切は localStorage（例外を握りつぶす）、裏に回ったら止める', () => {
  const m = read('js/main.js');
  assert.match(m, /webkitAudioContext/);
  assert.match(m, /localStorage/);
  assert.match(m, /visibilitychange/);
  assert.match(m, /pagehide/);
  assert.match(m, /sound\.suspend\(\)/);
  assert.match(m, /onCue/);
  assert.doesNotMatch(m, /saveVersion|persisted\.sound/);      // 進行の保存データには音の設定を入れない
});
test('main.js: 端末の「視差効果を減らす」設定では、再生を省かない（prefers-reduced-motion を見ない）', () => {
  const m = read('js/main.js');
  assert.doesNotMatch(m, /prefers-reduced-motion/);
  assert.doesNotMatch(m, /reduceMotion/);
});
test('style.css: 音のボタンは押しやすい大きさ（高さ44px以上）で、幅いっぱいにしない', () => {
  const c = read('style.css');
  const rule = c.match(/\.screen \.sound-btn\s*\{[^}]*\}/);
  assert.ok(rule, '.screen .sound-btn のルールがある');
  assert.ok(Number(rule[0].match(/min-height:\s*(\d+)px/)[1]) >= 44);
  assert.match(rule[0], /width:\s*auto/);
});

test('main.js: 窓の大きさは frameLayout で決め、安全領域を env() で読み、#app の data-room を書き、画面の大きさが変わったら呼び直す', () => {
  const m = read('js/main.js');
  assert.match(m, /import \{ frameLayout \} from '\.\/frame\.js'/);
  assert.match(m, /env\(safe-area-inset-top\)/);
  assert.match(m, /env\(safe-area-inset-bottom\)/);
  assert.match(m, /dataset\.room/);
  assert.match(m, /matchMedia\('\(orientation: landscape\) and \(max-height: 480px\)'\)/);
  assert.match(m, /fitWidth/);
  assert.match(m, /addEventListener\('resize'/);
});
