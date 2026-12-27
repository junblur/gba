import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { renderCommandButtons } from '../js/ui_command.js';
import { renderConfirmPanel } from '../js/ui_confirm.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const iconsIn = (html) => [...html.matchAll(/--icon:(-?\d+)/g)].map(([, index]) => Number(index));
const buttons = (state = {}) => renderCommandButtons({ isDone: false, denreiLeft: 3, canUnique: true, canChange: true, ...state });

test('絵の並びが、描く道具とボタンで同じ', () => {
  const drawn = [...read('tools/art/command_icons.py').toString().matchAll(/^ {4}'(\w+)': \[/gm)].map(([, id]) => id);
  assert.deepEqual(drawn, ['denrei', 'unique', 'change']);
  assert.deepEqual(iconsIn(buttons()), [0, 1, 2]);
  const png = read('img/commands.png');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [60, 18]);
});

test('使えないときは押せず、固有は済と出る', () => {
  assert.equal((buttons().match(/ disabled/g) ?? []).length, 0);
  assert.match(buttons({ canUnique: false }), /data-action="match-unique" disabled>.*固有\(済\)/);
  assert.match(buttons({ denreiLeft: 0 }), /data-action="match-denrei" disabled>.*伝令\(0\)/);
  assert.match(buttons({ isDone: true }), /data-action="match-denrei" disabled/);
  assert.match(buttons({ canChange: false }), /data-action="match-sub" disabled/);
});

test('使う前に確かめる欄にも、同じ絵が出る', () => {
  const names = { heroName: '前田', messengerName: '平田' };
  assert.deepEqual(iconsIn(renderConfirmPanel({ half: 'top', confirm: 'denrei', denreiAtk: 3 }, names)), [0]);
  assert.deepEqual(iconsIn(renderConfirmPanel({ half: 'bottom', confirm: 'unique' }, names)), [1]);
});
