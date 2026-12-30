import test from 'node:test';
import assert from 'node:assert/strict';
import { gameoverMessage } from '../js/gameover.js';
import { renderEndScreen } from '../js/ui.js';
import { renderGameover } from '../js/ui_gameover.js';

const fallen = (name, extra = {}) => ({ screen: 'gameover', week: 33, team: [{ id: 'hero', name }], pyoTotal: 12, morale: 40, message: '第33週。', ...extra });
const letterOf = (html) => Number(html.match(/--letter:([\d.]+)/)[1]);

test('倒れ方で、文が変わる', () => {
  assert.equal(gameoverMessage(fallen('前田'), 'stamina'), '第33週。\n前田は、補給地に帰らなかった。');
  assert.equal(gameoverMessage(fallen('前田'), 'bomb'), '第33週。\n爆撃のあと、軍帽だけが見つかった。');
});

test('墓標に名前を書き、集めたピョー・士気と、やり直すボタンを出す', () => {
  const html = renderEndScreen(fallen('前田'), true);
  assert.match(html, /class="go-name"[^>]*>前田</);
  assert.match(html, /第33週。/);
  assert.match(html, /集めたピョー 12　士気 40/);
  assert.match(html, /data-action="restart"/);
});

test('長い名前ほど字を小さくして、板に収める', () => {
  const sizes = ['前田', '小比類巻', 'あいうえおかきく'].map((name) => letterOf(renderGameover(fallen(name))) * [...name].length);
  sizes.forEach((height) => assert.ok(height <= 44.1, String(height)));
});

test('名前と文に入った記号は、画面の命令として働かない', () => {
  const html = renderGameover(fallen('<b>x', { message: gameoverMessage(fallen('<b>x'), 'stamina') }));
  assert.doesNotMatch(html, /<b>x/);
});
