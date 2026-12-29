import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DESCENT_MS, isFirstVisit, renderDescent } from '../js/descent.js';
import { createHeroAndTeam } from '../js/flow.js';
import { createInserts } from '../js/insert.js';
import { createDenHandler } from '../js/ui_den.js';
import { WELL_SOUNDS } from '../js/well_data.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));

function setup(change = {}) {
  const state = { week: 60, front: 'curse', screen: 'base', luck: 9, eventCounts: { well: 1, island: 1 }, eventFlags: {}, team: createHeroAndTeam('前田', '遊'), ...change };
  const shown = [];
  const sound = { prepareDice() {}, playDice() {}, stopDice() {} };
  const handle = createDenHandler({ getState: () => state, commit() {}, sound, showEntrance: (onEnd) => shown.push(onEnd) });
  return { state, shown, handle };
}

test('はじめて入るときは、井戸を下り終えてから賭場の画面に替わる。同じ派遣の2回目は出ない', () => {
  const { state, shown, handle } = setup();
  handle('den-enter');
  assert.deepEqual([shown.length, state.screen, isFirstVisit(state)], [1, 'base', true]);
  shown[0]();
  assert.deepEqual([shown.length, state.screen, isFirstVisit(state)], [1, 'den', false]);
  handle('den-leave');
  handle('den-enter');
  assert.deepEqual([shown.length, state.screen], [1, 'den']);
});

test('ツキが足りなくて入れないときは、出ない', () => {
  const { state, shown, handle } = setup({ luck: 1 });
  handle('den-enter');
  assert.deepEqual([shown.length, state.screen], [0, 'base']);
});

test('押すと飛ばせて、音も止まる', () => {
  const log = [];
  const inserts = createInserts({
    sound: { playBugle: (name) => log.push(name), stopBugle: () => log.push('音を止める') },
    render: () => {}, screenOf: () => null,
    start: ({ totalMs, onDone }) => { log.push(totalMs); return { tap: () => onDone(true) }; },
  });
  inserts.descend(() => log.push('賭場'));
  inserts.tap();
  assert.deepEqual(log, ['well', DESCENT_MS, '音を止める', '賭場']);
});

test('音は新しく、灯りが消える・面が浮かぶ・目が光る時刻が、絵とそろっている', () => {
  const [path, version] = WELL_SOUNDS.well.src.split('?v=');
  assert.equal(createHash('md5').update(read(path)).digest('hex').slice(0, 8), version, 'tools/sound/well.py を実行してください');
  const tool = read('tools/sound/well.py').toString();
  const css = read('style.css').toString();
  const drop = Number(renderDescent().match(/--drop:(\d+)ms/)[1]);
  const near = (sec, ratio) => assert.ok(Math.abs(sec * 1000 - ratio * drop) < 30, `${sec}秒`);
  const [out, , eyes] = tool.match(/OUT_AT, TITLE_AT, EYES_AT = ([\d., ]+\d)/)[1].split(',').map(Number);
  near(out, Number(css.match(/@keyframes weOut .*? ([\d.]+)% \{ opacity: 1; \} 100%/)[1]) / 100);
  near(eyes, Number(css.match(/@keyframes weEyes .*? ([\d.]+)%, 100%/)[1]) / 100);
  const masks = [...renderDescent().matchAll(/--at:(\d+)ms/g)].map(([, ms]) => Number(ms) / drop);
  tool.match(/MASKS_AT = \(([\d., ]+)\)/)[1].split(',').map(Number).forEach((sec, i) => near(sec, masks[i]));
});

test('紅い幕は、面と題字が消えてから開き、差し込みが終わる前に開き切る。音の時刻もそろっている', () => {
  const css = read('style.css').toString();
  const [openSec, openAt] = css.match(/weDraw ([\d.]+)s step-end ([\d.]+)s both/).slice(1).map(Number);
  const [at, sec] = read('tools/sound/well.py').toString().match(/OPEN_AT, OPEN_SEC = ([\d.]+), ([\d.]+)/).slice(1).map(Number);
  assert.deepEqual([at, sec], [openAt, openSec]);
  const goneAt = (name) => Number(css.match(new RegExp(`@keyframes ${name} .*? ([\\d.]+)%, 100%`))[1]) / 100 * DESCENT_MS;
  for (const name of ['weMasksOut', 'weTitleOut']) assert.ok(goneAt(name) <= openAt * 1000, name);
  assert.ok((openAt + openSec) * 1000 < DESCENT_MS);
});

test('幕の後ろで始まるのは賭場の景色で、面と題字は幕より手前にある', () => {
  const html = renderDescent();
  const order = ['we-black', 'we-den', 'we-curtain is-left', 'we-masks', 'we-title'].map((name) => html.indexOf(`"${name}`) < 0 ? html.indexOf(name) : html.indexOf(`"${name}`));
  assert.ok(order.every((place, i) => place > (order[i - 1] ?? 0)), order.join());
});
