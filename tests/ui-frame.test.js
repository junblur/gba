// 段階3d: すべての画面が、本体（.shell）の中に、額縁つきの窓（.bezel）と本文パネル（.panel）を持つ。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupUi, samplePersisted } from './helpers.js';

const count = (html, re) => (html.match(re) || []).length;
const at = (html, s) => html.indexOf(s);

// 各画面まで進める手順。replay は偽の再生を渡す
function screens() {
  const fakeMake = () => ({ start() {}, skip() {}, stop() {}, setSpeed() {}, redraw() {} });
  const list = [];
  list.push(['題名', setupUi()]);
  { const c = setupUi({ persisted: samplePersisted('training') }); c.steps('NEW_ASK'); list.push(['入隊し直しの確認', c]); }
  { const c = setupUi(); c.steps('BACKUP'); list.push(['バックアップ', c]); }
  { const c = setupUi(); c.steps('BACKUP', 'ERASE_ASK'); list.push(['消去の確認', c]); }
  { const c = setupUi(); c.steps('START'); list.push(['訓練', c]); }
  { const c = setupUi(); c.steps('START', ['TRAIN', 'batting']); list.push(['訓練結果', c]); }
  { const c = setupUi({ persisted: samplePersisted('match') }); c.steps('CONTINUE'); list.push(['試合結果', c]); }
  { const c = setupUi({ makeReplay: fakeMake }); c.steps('START', ['TRAIN', 'batting'], 'PLAY'); list.push(['再生', c]); }
  return list;
}

test('どの画面も、本体の中に額縁が1つ（窓の canvas が1つ）、本文パネルが1つ。窓は本文より前、ボタンの列は本文パネルの中', () => {
  for (const [name, ctx] of screens()) {
    const h = ctx.root.innerHTML;
    assert.equal(count(h, /class="shell"/g), 1, `${name}: shell`);
    assert.equal(count(h, /class="bezel"/g), 1, `${name}: bezel`);
    assert.equal(count(h, /class="panel"/g), 1, `${name}: panel`);
    assert.equal(count(h, /<canvas class="scene"/g), 1, `${name}: 窓の canvas`);
    assert.ok(at(h, 'class="shell"') < at(h, 'class="bezel"'), name);
    assert.ok(at(h, 'class="bezel"') < at(h, '<canvas class="scene"'), `${name}: 窓は額縁の中`);
    assert.ok(at(h, '<canvas class="scene"') < at(h, 'class="panel"'), `${name}: 窓は本文パネルの前`);
    assert.ok(at(h, 'class="panel"') < at(h, '<main class="screen"'), name);
    assert.ok(at(h, '<main class="screen"') < at(h, 'class="actions"'), name);
    assert.ok(at(h, 'class="actions"') > at(h, 'class="panel"'), `${name}: ボタンの列はパネルの中`);
  }
});

test('額縁に、電源ランプと、自作の題名の印字がある（押せるボタンではない）', () => {
  for (const [name, ctx] of screens()) {
    const h = ctx.root.innerHTML;
    assert.match(h, /<span class="lamp" aria-hidden="true"><\/span>/, name);
    assert.match(h, /<p class="print" aria-hidden="true">外野戦線異状なし<\/p>/, name);
    assert.doesNotMatch(h, /<(button|a)[^>]*class="(lamp|print)/, name);
  }
});

test('場面のない画面（確認、バックアップ）は、窓に宿営地と基本の表情の主人公が出る', () => {
  for (const name of ['題名', '入隊し直しの確認', 'バックアップ', '消去の確認']) {
    const ctx = screens().find(([n]) => n === name)[1];
    const tag = ctx.root.innerHTML.match(/<canvas class="scene"[^>]*>/)[0];
    assert.match(tag, /data-scene="camp"/, name);
    assert.match(tag, /data-hero="base"/, name);
  }
});

test('場面のある画面は、これまで通りの場面（訓練 camp、試合結果 field）', () => {
  const by = Object.fromEntries(screens());
  assert.match(by['訓練'].root.innerHTML.match(/<canvas class="scene"[^>]*>/)[0], /data-scene="camp"/);
  assert.match(by['試合結果'].root.innerHTML.match(/<canvas class="scene"[^>]*>/)[0], /data-scene="field"/);
  assert.match(by['再生'].root.innerHTML, /<canvas class="scene"[^>]*data-replay="1"/);
});
