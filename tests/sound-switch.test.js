import assert from 'node:assert/strict';
import test from 'node:test';
import { loadSoundSwitch, saveSoundSwitch, startOnFirstTap } from '../js/sound_switch.js';

function fakeStorage() {
  const values = new Map();
  return () => ({ getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) });
}
const broken = () => { throw new Error('使えない'); };

test('はじめて開いたときは切、入にしたあとは入、切にしたあとは切で始まる', () => {
  const storage = fakeStorage();
  assert.equal(loadSoundSwitch(storage), false);
  saveSoundSwitch(true, storage);
  assert.equal(loadSoundSwitch(storage), true);
  saveSoundSwitch(false, storage);
  assert.equal(loadSoundSwitch(storage), false);
});

test('覚える場所が使えない端末でも、止まらずに切で始まる', () => {
  assert.equal(loadSoundSwitch(broken), false);
  assert.equal(saveSoundSwitch(true, broken), false);
});

test('はじめて画面を押したときに、1回だけ音を始める', () => {
  const target = new EventTarget();
  let count = 0;
  startOnFirstTap(target, () => { count += 1; });
  assert.equal(count, 0);
  target.dispatchEvent(new Event('click'));
  target.dispatchEvent(new Event('click'));
  assert.equal(count, 1);
});

test('はじめに押したのが音のスイッチなら、切り替えに任せる', () => {
  let listener;
  let count = 0;
  startOnFirstTap({ addEventListener: (_, added) => { listener = added; } }, () => { count += 1; });
  listener({ target: { closest: (selector) => (selector.includes('toggle-sound') ? {} : null) } });
  assert.equal(count, 0);
});
