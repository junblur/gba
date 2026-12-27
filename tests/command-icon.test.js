import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { renderCommandButtons } from '../js/ui_command.js';
import { renderConfirmPanel } from '../js/ui_confirm.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const iconsIn = (html) => [...html.matchAll(/--icon:(-?\d+)/g)].map(([, index]) => Number(index));
const move = { id: 'resolve', name: '一念発起', state: 'ready', left: 0 };
const buttons = (state = {}) => renderCommandButtons({ isDone: false, denreiLeft: 3, move, canChange: true, ...state });

test('絵の並びが、描く道具とボタンで同じ', () => {
  const drawn = [...read('tools/art/command_icons.py').toString().matchAll(/^ {4}'(\w+)': \[/gm)].map(([, id]) => id);
  assert.deepEqual(drawn, ['denrei', 'unique', 'change']);
  assert.deepEqual(iconsIn(buttons()), [0, 2]); // 固有は、技の絵（unique-moves.test.js）
  const png = read('img/commands.png');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [60, 18]);
});

test('使えないときは押せず、固有は、済・残りの人数・使えないわけが出る', () => {
  assert.equal((buttons().match(/ disabled/g) ?? []).length, 0);
  assert.match(buttons({ move: { ...move, state: 'used' } }), /data-action="match-unique" disabled>.*一念発起<small>済/);
  assert.match(buttons({ move: { ...move, state: 'active', turns: 3, left: 2 } }), /data-action="match-unique" disabled>.*あと2人/);
  assert.match(buttons({ move: { ...move, state: 'active', turns: 1, left: 1 } }), /data-action="match-unique" disabled>.*発動中/);
  assert.match(buttons({ move: { ...move, state: 'off' } }), /data-action="match-unique" disabled>.*登板中だけ/);
  assert.match(buttons({ denreiLeft: 0 }), /data-action="match-denrei" disabled>.*伝令\(0\)/);
  assert.match(buttons({ isDone: true }), /data-action="match-denrei" disabled/);
  assert.match(buttons({ canChange: false }), /data-action="match-sub" disabled/);
});

test('使う前に確かめる欄にも、同じ絵が出る', () => {
  const names = { member: { id: 'hero', name: '前田' }, messengerName: '平田' };
  assert.deepEqual(iconsIn(renderConfirmPanel({ half: 'top', confirm: 'denrei', denreiAtk: 3 }, names)), [0]);
  assert.match(renderConfirmPanel({ half: 'bottom', confirm: 'unique' }, names), /class="move-icon" style="--move:0"/);
});
