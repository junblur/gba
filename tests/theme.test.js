// 段階3d2: 本文パネルの配色と部品（カード、立体ボタン、ランクバッジ、2列）。黄緑の液晶の色は使わない。
// 色の置き場は style.css の :root と、各部品の規則（--face など）。ここでは、読める色の組（4.5以上）と、形の決まりを確かめる。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contrast } from '../js/frame.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const css = read('style.css');
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// セレクタ（そのまま）の規則の中身を返す。なければ null
const rule = sel => {
  const m = css.match(new RegExp(`(^|\\n|\\})\\s*${esc(sel)}\\s*\\{([^}]*)\\}`));
  return m ? m[2] : null;
};
const root = rule(':root');
const hexOf = (body, name) => {
  const m = body.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`));
  assert.ok(m, `--${name} が6桁の色で書かれている`);
  return m[1].toLowerCase();
};
const lum = hex => {
  const n = parseInt(hex.slice(1), 16);
  const f = v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
};

test('黄緑の液晶の色（lcd0〜lcd3）は、CSSにも画面の部品にも残っていない', () => {
  assert.doesNotMatch(css, /lcd/i);
  assert.doesNotMatch(css, /#9bbc0f|#8bac0f|#0f380f|#306230/i);
  assert.doesNotMatch(read('js/ui.js'), /lcd/i);
  assert.doesNotMatch(read('js/layout.js'), /lcd/i);
});

test(':root に、紺・羊皮紙・インクの色が6桁で定義されている', () => {
  assert.ok(root, ':root がある');
  for (const n of ['navy-0', 'navy-1', 'navy-2', 'cream', 'cream-soft', 'paper', 'paper-hi', 'paper-lo',
    'ink', 'ink-soft', 'edge', 'field', 'bar', 'bar-text']) hexOf(root, n);
});

test('読める色の組（すべて4.5以上）: 紺の上のクリーム、羊皮紙の上のインク、入力欄、カードの見出しの帯', () => {
  const c = n => hexOf(root, n);
  const pairs = [['cream', 'navy-1'], ['cream-soft', 'navy-1'], ['ink', 'paper'], ['ink-soft', 'paper'],
    ['ink', 'field'], ['ink-soft', 'field'], ['bar-text', 'bar']];
  for (const [a, b] of pairs) {
    const r = contrast(c(a), c(b));
    assert.ok(r >= 4.5, `${a}/${b}: ${r.toFixed(2)}`);
  }
});

const TONES = ['gold', 'blue', 'green', 'orange', 'red', 'gray'];

test('ボタンの色（金・青・緑・橙・赤・灰）: 面・上の明るい縁・下の暗い縁・文字があり、文字と面は4.5以上、明るい縁 > 面 > 暗い縁', () => {
  for (const t of TONES) {
    const body = rule(`.btn.tone-${t}`);
    assert.ok(body, `.btn.tone-${t} がある`);
    const face = hexOf(body, 'face'), hi = hexOf(body, 'hi'), lo = hexOf(body, 'lo'), on = hexOf(body, 'on');
    assert.ok(contrast(on, face) >= 4.5, `${t}: ${contrast(on, face).toFixed(2)}`);
    assert.ok(lum(hi) > lum(face), `${t}: 上の縁は面より明るい`);
    assert.ok(lum(face) > lum(lo), `${t}: 下の縁は面より暗い`);
  }
});

test('ボタンは立体: 太い縁、角丸、上下の縁（inset）と下の影、押すと沈む。高さは var(--btn-h)', () => {
  const b = rule('.btn');
  assert.ok(b, '.btn がある');
  assert.ok(Number(b.match(/border:\s*(\d+)px solid/)[1]) >= 3, '縁は3px以上');
  assert.ok(Number(b.match(/border-radius:\s*(\d+)px/)[1]) >= 8, '角丸は8px以上');
  const shadow = b.match(/box-shadow:([^;]+);/);
  assert.ok(shadow, 'box-shadow がある');
  assert.ok((shadow[1].match(/inset/g) || []).length >= 2, '上と下の縁（inset が2つ以上）');
  assert.match(shadow[1], /var\(--hi\)/);
  assert.match(shadow[1], /var\(--lo\)/);
  assert.match(b, /min-height:\s*var\(--btn-h\)/);
  assert.match(b, /text-wrap:\s*balance/);   // 2行になるとき、1文字だけ残さない（走塁・守備 / 訓練）
  const a = rule('.btn:active');
  assert.ok(a, '.btn:active がある');
  assert.match(a, /transform:\s*translateY\(\s*\d+px\s*\)/);
});

test('ランクバッジ: 8段階とも、面と文字の色があり、文字と面は4.5以上、面はすべて違う色', () => {
  const faces = new Set();
  for (let g = 0; g < 8; g++) {
    const body = rule(`.rank[data-g="${g}"]`);
    assert.ok(body, `.rank[data-g="${g}"] がある`);
    const face = hexOf(body, 'rk'), on = hexOf(body, 'rk-on');
    assert.ok(contrast(on, face) >= 4.5, `段階${g}: ${contrast(on, face).toFixed(2)}`);
    faces.add(face);
  }
  assert.equal(faces.size, 8);
});

test('ランクバッジの形: 角丸のラベル。文字が太く、幅の最小がある', () => {
  const r = rule('.rank');
  assert.ok(r, '.rank がある');
  assert.ok(Number(r.match(/border-radius:\s*(\d+)px/)[1]) >= 4);
  assert.match(r, /font-weight:\s*(700|bold)/);
  assert.match(r, /min-width:\s*\d+px/);
  assert.match(r, /background:\s*var\(--rk\)/);
  assert.match(r, /color:\s*var\(--rk-on\)/);
});

test('カード: 羊皮紙の面、太い縁、角丸、立体の縁と影、インクの文字。見出しの帯がある', () => {
  const c = rule('.card');
  assert.ok(c, '.card がある');
  assert.match(c, /background:\s*var\(--paper\)/);
  assert.match(c, /color:\s*var\(--ink\)/);
  assert.ok(Number(c.match(/border:\s*(\d+)px solid/)[1]) >= 3);
  assert.ok(Number(c.match(/border-radius:\s*(\d+)px/)[1]) >= 8);
  assert.match(c, /box-shadow:[^;]*inset/);
  assert.match(c, /box-shadow:[^;]*var\(--paper-hi\)/);
  assert.match(c, /box-shadow:[^;]*var\(--paper-lo\)/);
  const t = rule('.card-title');
  assert.ok(t, '.card-title がある');
  assert.match(t, /background:\s*var\(--bar\)/);
  assert.match(t, /color:\s*var\(--bar-text\)/);
});

test('本文パネルの地は濃い紺。ボタンの列は2列のグリッドで、全幅（.wide）と、奇数の最後は2列ぶん', () => {
  const p = rule('.panel');
  assert.ok(p);
  assert.match(p, /background:\s*var\(--navy-1\)/);
  assert.match(p, /color:\s*var\(--cream\)/);
  const a = rule('.actions');
  assert.ok(a);
  assert.match(a, /display:\s*grid/);
  assert.match(a, /grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /\.actions\s*>\s*\.wide\s*,\s*\.actions\s*>\s*:last-child:nth-child\(odd\)\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/);
});

test('能力のカードは2列。ボタンの中の絵と文字は、2列の狭い幅でも収まる（文字は折り返せる）', () => {
  const s = rule('.stats');
  assert.ok(s, '.stats がある');
  assert.match(s, /display:\s*grid/);
  assert.match(s, /grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  const b = rule('.btn');
  assert.match(b, /overflow-wrap:\s*anywhere|word-break:\s*(break-all|keep-all)|line-height:\s*1\.\d/);
});

test('入力欄: 明るい紙色の地と濃いインクの文字。案内文の色も、地との比が4.5以上', () => {
  const t = rule('textarea');
  assert.ok(t);
  assert.match(t, /background:\s*var\(--field\)/);
  assert.match(t, /color:\s*var\(--ink\)/);
  const ph = rule('textarea::placeholder');
  assert.ok(ph, 'textarea::placeholder がある');
  assert.match(ph, /color:\s*var\(--ink-soft\)/);
});

test('勝敗の帯（.result-label）: 勝利・敗北・引き分けで色が違い、文字と地は4.5以上', () => {
  for (const w of ['away', 'home', 'draw']) {
    const body = rule(`.result-label[data-w="${w}"]`);
    assert.ok(body, `.result-label[data-w="${w}"] がある`);
    const face = hexOf(body, 'vd'), on = hexOf(body, 'vd-on');
    assert.ok(contrast(on, face) >= 4.5, `${w}: ${contrast(on, face).toFixed(2)}`);
  }
  const f = ['away', 'home', 'draw'].map(w => hexOf(rule(`.result-label[data-w="${w}"]`), 'vd'));
  assert.equal(new Set(f).size, 3);
});

test('訓練結果の帯（.result-label）: 会心・成果・不首尾の色があり、文字と地は4.5以上', () => {
  for (const w of ['great', 'good', 'fail']) {
    const body = rule(`.result-label[data-w="${w}"]`);
    assert.ok(body, `.result-label[data-w="${w}"] がある`);
    const face = hexOf(body, 'vd'), on = hexOf(body, 'vd-on');
    assert.ok(contrast(on, face) >= 4.5, `${w}: ${contrast(on, face).toFixed(2)}`);
  }
  const base = rule('.result-label');
  assert.ok(base, '.result-label がある');
  assert.match(base, /background:\s*var\(--vd\)/);
  assert.match(base, /color:\s*var\(--vd-on\)/);
  assert.match(base, /box-shadow:[^;]*inset/);
});
