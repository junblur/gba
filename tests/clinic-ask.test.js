import assert from 'node:assert/strict';
import test from 'node:test';
import { operate } from '../js/clinic.js';
import { createHeroAndTeam } from '../js/flow.js';
import { askClinic, renderClinicScreen } from '../js/ui_clinic.js';

const onIsland = () => ({ week: 60, points: 50, luck: 50, stamina: 80, message: '', screen: 'clinic', clinic: {}, eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
const actionsOf = (html) => [...html.slice(html.lastIndexOf('cmd-dock')).matchAll(/data-action="([^"]+)"/g)].map(([, action]) => action);

test('手術を選んでも、すぐには受けない。確かめてから、受けるか考え直す', () => {
  const state = onIsland();
  assert.ok(actionsOf(renderClinicScreen(state)).every((action) => action === 'clinic-ask'));
  for (const [id, label] of [['safe', '「安全」の手術（成功85%）'], ['normal', '「普通」の手術（成功60%）'], ['danger', '「危険」の手術（成功35%）']]) {
    askClinic(state, id);
    const html = renderClinicScreen(state);
    assert.ok(html.includes(label) && html.includes('本当によいか？'));
    assert.deepEqual(actionsOf(html), ['clinic-ask', 'clinic-operate']);
    assert.equal(html.match(/is-asked/g).length, 1);
    assert.equal(state.stamina, 80);
  }
  assert.doesNotMatch(renderClinicScreen(state), /長打力|巧打|球速|制球|特殊能力/); // 危険な手術の中身は、確かめるときも書かない
  askClinic(state, undefined);
  assert.equal(state.clinic.asking, null);
  assert.doesNotMatch(renderClinicScreen(state), /本当によいか/);
});

test('断るときも確かめる。手術を受けたあとは、確かめずに島を出られる', () => {
  const state = onIsland();
  askClinic(state, 'leave');
  assert.deepEqual(actionsOf(renderClinicScreen(state)), ['clinic-ask', 'clinic-leave']);
  askClinic(state, 'safe');
  operate(state, 'safe', () => 0);
  askClinic(state, 'danger');
  assert.equal(state.clinic.asking, undefined);
  assert.deepEqual(actionsOf(renderClinicScreen(state)), ['clinic-leave']);
});
