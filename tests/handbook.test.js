// 手引書「野球操典」の試験
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { renderCover, renderPage } from '../js/handbook.js';
import { FIGURES, PICTURES } from '../js/handbook_figures.js';
import { LISTS } from '../js/handbook_lists.js';
import { PAGES, TACTIC_NOTES } from '../js/handbook_pages.js';
import { ITEM_DEFS } from '../js/items.js';
import { PITCH_TYPES } from '../js/pitch_types.js';
import { ATK_TACTICS, DEF_TACTICS } from '../js/tactics.js';

// 「あと◯個」にまとめた分も数える
const countRows = (id, state) => LISTS[id].flatMap(({ rows }) => rows(state)).reduce((sum, html) => sum + Number(html.match(/あと(\d+)個/)?.[1] ?? 1), 0);

test('表紙に、すべての章が並ぶ', () => {
  const html = renderCover();
  PAGES.forEach(({ title }) => assert.ok(html.includes(title), title));
});

test('どの章も開けて、絵がそろっている', () => {
  PAGES.forEach(({ title, figures = [] }, i) => {
    const html = renderPage(i + 1, {});
    assert.ok(html.includes(title));
    assert.ok(!/undefined|null|NaN/.test(html), title);
    figures.forEach(({ id }) => assert.ok(FIGURES[id] || PICTURES[id], id));
  });
});

test('章の番号は、最後まで漢数字で出る', () => {
  assert.equal(PAGES.length, 18); // 章を足したら、handbook.js の DIGITS も足す
  assert.match(renderPage(PAGES.length, {}), /第十八章/);
});

test('動く絵は、はじめから終わりまで描ける', () => {
  Object.entries(FIGURES).forEach(([id, { durationMs, compose, crop, width = 290, height = 200 }]) => {
    for (let ms = 0; ms < durationMs; ms += 90) assert.equal(compose(ms).data.length, width * height * 4, `${id} ${ms}`);
    assert.ok(crop.x + crop.w <= width && crop.y + crop.h <= height, id);
  });
});

test('一覧に、能力・変化球・道具・札の全部が1回ずつ出る', () => {
  assert.equal(countRows('abilities', {}), Object.keys(ABILITY_DEFS).length);
  assert.equal(countRows('balls', {}), Object.keys(PITCH_TYPES).length);
  assert.equal(countRows('items', {}), Object.keys(ITEM_DEFS).length);
  [...ATK_TACTICS, ...DEF_TACTICS].forEach(({ id, name }) => assert.ok(TACTIC_NOTES[id], `${name}の説明がない`));
});

test('出来事でだけ手に入る物は、持つまで名前を隠す', () => {
  const show = (id, state) => LISTS[id].map(({ rows }) => rows(state).join('')).join('');
  assert.ok(!show('abilities', {}).includes('紫煙一服'));
  assert.ok(show('abilities', { team: [{ abilities: [{ id: 'shien' }] }] }).includes('紫煙一服'));
  assert.ok(!show('balls', {}).includes('揺球'));
  assert.ok(show('balls', { team: [{ breakingBalls: [{ name: 'ナックル', lv: 2 }] }] }).includes('揺球'));
  assert.ok(!show('items', {}).includes('陽光の白球'));
  assert.ok(show('items', { items: [{ id: 'kikoku_ball_good', qty: 1 }] }).includes('陽光の白球'));
  assert.ok(!show('items', {}).includes('九条の茶葉'));
  assert.ok(show('items', { items: [{ id: 'kujo_tea', qty: 1 }] }).includes('九条の茶葉'));
});

test('手引書に、試合のボタンと判定の遊び方が、もれなく載っている', () => {
  const text = PAGES.map(({ title, items = [] }) => title + items.join('')).join('');
  for (const word of ['山張り', '返球の選択', '本盗', '敵の本盗', '前線飛行場', '激走弾', '肩慣ラシ', '欲張り走塁', '大記録', '全塁打達成', '伝説ノ型', '牽制', '隠し球', '挟殺', '重盗', '円陣', '敬遠', '内野飛球', '邪飛', '本塁併殺', '三重殺', '会心ノ一撃', '塀際の美技', '規定二塁打', '好捕', '対戦', '合言葉', '番付']) assert.ok(text.includes(word), word);
});
