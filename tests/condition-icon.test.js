import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CONDITIONS } from '../js/lineup.js';
import { renderBench, renderDetail, renderMember } from '../js/ui_lineup.js';

const ICON_SIZE = 22;
const VIEWS = { 1: ['絶好調', 'best'], 0.5: ['好調', 'good'], 0: ['普通', 'normal'], '-0.5': ['不調', 'poor'], '-1': ['絶不調', 'worst'] };
const member = { id: 'hirata', name: '平田', pos: '外', subPos: [], abilities: [] };
const lineup = { order: ['hirata'], positions: { hirata: '外' } };

test('調子の印の絵は、調子の段階と同じ数だけある', () => {
  const png = readFileSync(new URL('../img/condition.png', import.meta.url));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [ICON_SIZE * CONDITIONS.length, ICON_SIZE]);
});

test('一覧と控えは調子を印だけで出し、名前は絵の説明に入れる', () => {
  CONDITIONS.forEach(({ value }) => {
    const [name, cls] = VIEWS[value];
    const conditions = { 平田: value };
    const icon = `<span class="od-condition is-${cls}" role="img" aria-label="${name}"></span>`;
    assert.ok(renderMember(member, { tag: 1, position: '外', conditions, action: 'lineup-pick' }).includes(icon), name);
    assert.ok(renderBench([member], { conditions, action: 'lineup-pick' }).includes(icon), name);
  });
});

test('詳しい画面では、調子の印に名前を添える', () => {
  CONDITIONS.forEach(({ value }) => {
    const [name, cls] = VIEWS[value];
    assert.match(renderDetail(member, { lineup, conditions: { 平田: value } }), new RegExp(`is-${cls}" aria-hidden="true"></span>${name}</span>`));
  });
});
