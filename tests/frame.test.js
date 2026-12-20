// 段階3d: 外枠の寸法と色。数字の置き場は js/layout.js の1か所。style.css の :root は同じ値を書き、ここで一致を確かめる。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LAYOUT, SIDE, CHROME, COLORS } from '../js/layout.js';
import { frameLayout, contrast } from '../js/frame.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('layout: 余白の合計（左右35）と、窓の外側の縦の合計（113）、押せる大きさ（最小48、主要64）', () => {
  assert.equal(SIDE, 35);
  assert.equal(CHROME, 113);
  assert.equal(LAYOUT.btnMin, 48);
  assert.equal(LAYOUT.btnMain, 64);
  assert.equal(LAYOUT.textMin, 150);
  assert.equal(LAYOUT.actionsMin, 240);        // 4×48 + 3×12 + 上の余白12
  assert.equal(LAYOUT.actionsMain, 304);       // 4×64 + 3×12 + 上の余白12
});

// 仕様 v3 の表の6行。本文が最低150（text）残るように、倍率を下げる（ただし窓は幅240以上）。主要ボタンは、64にしても150残るときだけ64
const ROWS = [
  ['iPhone 14 ホーム画面から', { viewportWidth: 390, viewportHeight: 844, dpr: 3, safeTop: 47, safeBottom: 34 }, { k: 4, windowW: 320, windowH: 214, contentH: 436, btnH: 48 }],
  ['iPhone 14 Pro Max ホーム画面から', { viewportWidth: 430, viewportHeight: 932, dpr: 3, safeTop: 59, safeBottom: 34 }, { k: 4, windowW: 320, windowH: 214, contentH: 512, btnH: 64 }],
  ['iPhone 14 Safari', { viewportWidth: 390, viewportHeight: 664, dpr: 3 }, { k: 3, windowW: 240, windowH: 160, contentH: 391, btnH: 48 }],
  ['iPhone SE 第3世代 ホーム画面から', { viewportWidth: 375, viewportHeight: 667, dpr: 2, safeTop: 20 }, { k: 2, windowW: 240, windowH: 160, contentH: 374, btnH: 48 }],
  ['iPhone SE Safari', { viewportWidth: 375, viewportHeight: 553, dpr: 2 }, { k: 2, windowW: 240, windowH: 160, contentH: 280, btnH: 48 }],
  ['小さい旧機種', { viewportWidth: 320, viewportHeight: 568, dpr: 2, safeTop: 20 }, { k: 2, windowW: 240, windowH: 160, contentH: 275, btnH: 48 }],
];
for (const [name, input, want] of ROWS) {
  test(`frameLayout: ${name}`, () => {
    const got = frameLayout(input);
    for (const [key, v] of Object.entries(want)) assert.equal(got[key], v, `${name}: ${key}`);
  });
}

test('frameLayout: 倍率を下げるのは、本文が足りないときだけ。下げても、窓の幅は240以上（それ以上は下げない）', () => {
  for (const dpr of [2, 3]) {
    for (let vh = 450; vh <= 1000; vh += 10) {
      const r = frameLayout({ viewportWidth: 390, viewportHeight: vh, dpr });
      const natural = frameLayout({ viewportWidth: 390, viewportHeight: 100000, dpr });
      assert.ok(r.k <= natural.k);
      if (r.k < natural.k) {
        // 下げたのなら、1つ上の倍率では本文が足りなかった。下げた今は、足りている（または、これ以上下げられない）
        assert.ok(r.contentH - LAYOUT.actionsMin >= LAYOUT.textMin || r.windowW <= 240 + 1e-9, `${dpr}/${vh}`);
      }
      assert.ok(r.windowW >= 240 - 1e-9 || natural.windowW < 240, `${dpr}/${vh}: 窓の幅 ${r.windowW}`);
      // 主要ボタンを64にするのは、64でも本文が150残るとき
      if (r.btnH === 64) assert.ok(r.contentH - LAYOUT.actionsMain >= LAYOUT.textMin, `${dpr}/${vh}`);
    }
  }
});

test('frameLayout: 窓は、額縁の内側（画面の幅 − 70）に収まる', () => {
  for (const vw of [320, 360, 375, 390, 414, 430, 480, 600, 1024]) {
    for (const dpr of [1, 2, 3]) {
      const r = frameLayout({ viewportWidth: vw, viewportHeight: 800, dpr });
      assert.ok(r.windowW <= Math.min(vw, LAYOUT.maxShellWidth) - 2 * SIDE + 1e-9, `${vw}/${dpr}: 窓 ${r.windowW}`);
      assert.ok(r.k >= 1);
    }
  }
});

test('frameLayout: 横向き（flat）は外枠なし。窓の幅は今までと同じ計算、本文の高さは制限なし、ボタンは48', () => {
  const r = frameLayout({ viewportWidth: 844, viewportHeight: 390, dpr: 3, flat: true });
  assert.equal(r.fitWidth, 844);        // 窓は画面の幅の中央に置く（倍率は最大480幅で決まる）
  assert.equal(r.k, 6);
  assert.equal(r.contentH, Infinity);
  assert.equal(r.btnH, 48);
});

test('frameLayout: 不正な入力でも例外を出さない（画面の大きさが取れないとき）', () => {
  const r = frameLayout({ viewportWidth: NaN, viewportHeight: undefined, dpr: 0 });
  assert.ok(r.k >= 1 && Number.isFinite(r.windowW));
  assert.ok([48, 64].includes(r.btnH));
});

test('色: 文字に使う組は比4.5以上、暗い緑の文字は4.5未満（枠と影だけに使う）', () => {
  const c = COLORS;
  const ok = [[c.lcd0, c.lcd3], [c.lcd0, c.lcd2], [c.lcd3, c.lcd0], [c.print, c.bezel]];
  for (const [a, b] of ok) assert.ok(contrast(a, b) >= 4.5, `${a}/${b}: ${contrast(a, b).toFixed(2)}`);
  assert.ok(contrast(c.lcd1, c.lcd3) < 4.5);
  assert.ok(Math.abs(contrast('#0f380f', '#9bbc0f') - 6.02) < 0.05);
  assert.ok(Math.abs(contrast('#0f380f', '#8bac0f') - 5.03) < 0.05);
});

test('style.css: :root の色と寸法が、js/layout.js と一致する', () => {
  const css = read('style.css');
  const root = css.match(/:root\s*\{[^}]*\}/);
  assert.ok(root, ':root がある');
  const v = name => {
    const m = root[0].match(new RegExp(`--${name}:\\s*([^;]+);`));
    assert.ok(m, `--${name} がある`);
    return m[1].trim();
  };
  assert.equal(v('desk'), COLORS.desk);
  assert.equal(v('shell'), COLORS.shell);
  assert.equal(v('bezel'), COLORS.bezel);
  assert.equal(v('print'), COLORS.print);
  assert.equal(v('lcd0'), COLORS.lcd0);
  assert.equal(v('lcd1'), COLORS.lcd1);
  assert.equal(v('lcd2'), COLORS.lcd2);
  assert.equal(v('lcd3'), COLORS.lcd3);
  assert.equal(v('shell-margin'), LAYOUT.shellMargin + 'px');
  assert.equal(v('shell-pad'), LAYOUT.shellPad + 'px');
  assert.equal(v('bezel-pad'), LAYOUT.bezelPad + 'px');
  assert.equal(v('bezel-top'), LAYOUT.bezelTop + 'px');
  assert.equal(v('panel-gap'), LAYOUT.panelGap + 'px');
  assert.equal(v('panel-pad'), LAYOUT.panelPad + 'px');
  assert.equal(v('btn-h'), LAYOUT.btnMain + 'px');
  assert.equal(v('shell-max'), LAYOUT.maxShellWidth + 'px');
});

test('style.css: 押せる大きさ（ボタンは変数、窮屈な画面は48）、薄い文字を使わない、飾りは押せない', () => {
  const css = read('style.css');
  assert.match(css, /\.btn\s*\{[^}]*min-height:\s*var\(--btn-h\)/);
  const tight = css.match(/#app\[data-room="tight"\]\s*\{[^}]*\}/);
  assert.ok(tight, 'tight の規則がある');
  assert.ok(tight[0].includes(`--btn-h: ${LAYOUT.btnMin}px`));
  assert.doesNotMatch(css, /\.muted\s*\{[^}]*opacity/);
  for (const sel of ['\\.lamp', '\\.print']) {
    const r = css.match(new RegExp(`${sel}\\s*\\{[^}]*\\}`));
    assert.ok(r, `${sel} の規則がある`);
    assert.match(r[0], /pointer-events:\s*none/);
  }
  const sb = css.match(/\.screen \.sound-btn\s*\{[^}]*\}/);
  assert.ok(Number(sb[0].match(/min-height:\s*(\d+)px/)[1]) >= 48);
});

test('style.css: 窓の枠（額縁）と本文パネル。横向きで外枠をやめる規則がある', () => {
  const css = read('style.css');
  for (const sel of ['\\.shell', '\\.bezel', '\\.panel']) assert.match(css, new RegExp(`${sel}\\s*\\{`));
  assert.match(css, /\.panel\s*\{[^}]*min-height:\s*0/);
  assert.match(css, /main\.screen\s*\{[^}]*overflow-y:\s*auto/);
  assert.match(css, /@media \(orientation: landscape\) and \(max-height: 480px\)[^{]*\{[\s\S]*?\.shell/);
});

test('style.css: 入力欄の案内文（placeholder）は、最暗の色（既定の灰色だと、液晶の緑の上で読めない）', () => {
  const css = read('style.css');
  const r = css.match(/textarea::placeholder\s*\{[^}]*\}/);
  assert.ok(r, 'textarea::placeholder の規則がある');
  assert.match(r[0], /color:\s*var\(--lcd0\)/);
});
