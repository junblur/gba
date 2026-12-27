import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DICE_SOUNDS } from '../js/dice_data.js';
import { createHeroAndTeam } from '../js/flow.js';
import { createDenHandler, renderDenScreen, ROLL_MS, tagsOf } from '../js/ui_den.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));

function setup() {
  const state = { week: 60, front: 'curse', screen: 'base', luck: 9, stamina: 50, food: 50, morale: 50, eventCounts: { well: 1, island: 1 }, eventFlags: {}, team: createHeroAndTeam('前田', '遊') };
  const log = [];
  const sound = { prepareDice: () => log.push('prepare'), playDice: () => log.push('play'), stopDice: () => log.push('stop') };
  return { state, log, handle: createDenHandler({ getState: () => state, commit() {}, sound }) };
}
const button = (dataset = {}) => ({ dataset });

test('出目の札は、偶数なら丁、奇数なら半。もう1枚は、以下・以上・総取りになる', () => {
  assert.deepEqual([2, 5, 7, 9, 12].map(tagsOf), [['chou', 'low'], ['han', 'low'], ['han', 'house'], ['han', 'high'], ['chou', 'high']]);
});

test('張ると音が鳴り、サイコロが止まると札が出る。途中でのぞくと、音も止まる', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, log, handle } = setup();
  handle('den-enter', button());
  handle('den-bet', button({ side: 'low' }));
  assert.doesNotMatch(renderDenScreen(state), /dn-tags/);
  t.mock.timers.tick(ROLL_MS);
  assert.deepEqual(log, ['prepare', 'play']);
  assert.match(renderDenScreen(state), /dn-tags is-falling/);

  handle('den-peek', button({ total: '3' }));
  assert.doesNotMatch(renderDenScreen(state), /is-falling/); // 説明を見ても、札は落ち直さない
  handle('den-next', button());
  handle('den-bet', button({ side: 'high' }));
  handle('den-open', button());
  assert.deepEqual(log, ['prepare', 'play', 'play', 'stop']);
});

test('サイコロの音の長さは、絵が止まるまでと同じで、音のファイルは番号と合っている', () => {
  assert.equal(Number(read('tools/sound/dice.py').toString().match(/^ROLL_SEC = ([\d.]+)/m)[1]) * 1000, ROLL_MS);
  const [path, version] = DICE_SOUNDS.roll.src.split('?v=');
  assert.equal(createHash('md5').update(read(path)).digest('hex').slice(0, 8), version);
});
