import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlow } from '../js/flow.js';
import { mount } from '../js/ui.js';

// DOMの代わりになる、最小の偽物。タップは、data-action を持つボタンを押した形で渡す。
function setup() {
  let t = 0;
  const root = {
    innerHTML: '',
    handler: null,
    addEventListener(type, fn) { this.handler = fn; },
    tap(action, menu) {
      const dataset = menu ? { action, menu } : { action };
      this.handler({ target: { closest: () => ({ dataset }) } });
    },
  };
  mount(root, createFlow(() => 123), { now: () => t, lockMs: 400 });
  return { root, setTime: v => { t = v; } };
}

test('画面が切り替わった直後のタップは無視される（連打で次の画面のボタンを押さない）', () => {
  const { root, setTime } = setup();
  root.tap('START');
  assert.match(root.innerHTML, /打撃練習/);
  setTime(100);                       // 切り替えの直後（ロック中）
  root.tap('TRAIN', 'batting');
  assert.match(root.innerHTML, /打撃練習/);   // 練習選択のまま
  assert.doesNotMatch(root.innerHTML, /試合へ/);
});
test('ロックが切れたあとのタップは受け付けられる', () => {
  const { root, setTime } = setup();
  root.tap('START');
  setTime(500);
  root.tap('TRAIN', 'batting');
  assert.match(root.innerHTML, /試合へ/);
});
test('試合へ進んだ直後の連打で、タイトルへ戻らない', () => {
  const { root, setTime } = setup();
  root.tap('START'); setTime(500);
  root.tap('TRAIN', 'batting'); setTime(1000);
  root.tap('PLAY');
  assert.match(root.innerHTML, /次の練習へ/);
  setTime(1050);
  root.tap('TITLE');                  // 直後の誤タップ
  assert.match(root.innerHTML, /次の練習へ/);   // 試合結果のまま
});
