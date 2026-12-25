import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { chooseShelter, resolveBomb } from '../js/flow.js';
import { renderBombFallScreen, renderBombScreen } from '../js/ui.js';
import { renderBombFallStage, renderBombStage } from '../js/ui_bomb.js';

const NOW = 1000;
const state = (extra = {}) => ({ week: 5, stamina: 60, luck: 2, front: 'north', message: '敵の爆撃機だ！', ...extra });
const always = (value) => () => value; // 0 なら壱番、0.99 なら四番に落ちる

test('選ぶ画面に、戦っている土地の景色と、4つの防空壕と、驚いた主人公が出る', () => {
  const html = renderBombScreen(state());
  assert.match(html, /stage-north/);
  assert.match(html, /stage-hero" style="--face:3"/);
  assert.equal([...html.matchAll(/class="bm-shelter"/g)].length, 4);
  assert.equal([...html.matchAll(/data-action="choose-shelter"/g)].length, 4);
});

test('選ぶ画面の絵は、当たりの場所が違っても同じ（手がかりを出さない）', () => {
  const [first, ...rest] = [0, 1, 2, 3].map((bombSafeIndex) => renderBombStage(state({ bombSafeIndex }), 0, NOW));
  rest.forEach((html) => assert.equal(html, first));
});

test('選んだだけでは体力は変わらず、落ちる場所が決まる', () => {
  const next = chooseShelter(state(), 2, always(0), NOW);
  assert.equal(next.screen, 'bomb_fall');
  assert.deepEqual(next.bomb, { choice: 2, hit: 0, at: NOW });
  assert.equal(next.stamina, 60);
});

test('絵で当たった場所と、結果が一致する', () => {
  const hit = resolveBomb(chooseShelter(state(), 0, always(0), NOW), 0, always(0.99));
  assert.equal(hit.stamina, 40);
  assert.equal(hit.screen, 'mission_result');
  assert.equal(hit.bomb, null);
  const safe = resolveBomb(chooseShelter(state(), 1, always(0), NOW), 1, always(0.99));
  assert.equal(safe.stamina, 60);
});

test('落ちる画面では、1つだけに当たり、結果に合った顔で出てくる', () => {
  const view = (choice) => renderBombFallStage(chooseShelter(state(), choice, always(0), NOW), NOW);
  assert.equal([...view(0).matchAll(/is-hit/g)].length, 1);
  assert.match(view(0), /is-back[^>]*><div class="stage-hero" style="--face:4"/);
  assert.match(view(1), /is-back[^>]*><div class="stage-hero" style="--face:1"/);
  assert.match(renderBombFallScreen(chooseShelter(state(), 3, always(0), NOW)), /data-action="resolve-bomb" data-choice="3"/);
});

test('爆撃の画面の絵が、そろっている', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  ['bomber', 'bomber_mid', 'bomber_far', 'bomb', 'blast', 'shelter'].forEach((name) => {
    assert.ok(css.includes(`img/bomb/${name}.png`));
    assert.ok(existsSync(new URL(`../img/bomb/${name}.png`, import.meta.url)));
  });
});
