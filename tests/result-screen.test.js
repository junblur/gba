import assert from 'node:assert/strict';
import test from 'node:test';
import { SPECIAL_ABILITIES } from '../js/config.js';
import { doRest, resolveBomb } from '../js/flow.js';
import { renderMissionResultScreen } from '../js/ui.js';
import { resultFace } from '../js/ui_result.js';

const [GOOD, BAD] = [SPECIAL_ABILITIES.positive[0], SPECIAL_ABILITIES.negative[0]];
const mission = (extra = {}) => ({ riskId: 'normal', label: '普通', logs: ['任務（普通）を遂行した。', '経験点 +8'], gainedAbility: null, troubleMember: null, ...extra });
const state = (extra = {}) => ({ week: 5, stamina: 60, food: 50, morale: 50, luck: 2, front: 'north', message: '', team: [], lastMission: mission(), ...extra });

test('帰還の画面は、天幕の中に主人公と戦果の紙が出る', () => {
  const html = renderMissionResultScreen(state());
  assert.match(html, /stage-tent/);
  assert.match(html, /stage-hero" style="--face:1"/);
  assert.match(html, /result-paper"><div>・任務（普通）を遂行した。<\/div><div>・経験点 \+8<\/div>/);
  assert.match(html, /data-action="close-mission"/);
});

test('記録のないセーブでも、画面が出る', () => {
  assert.match(renderMissionResultScreen(state({ lastMission: null })), /任務から帰還した。/);
});

test('隊員の負傷や、悪い能力が付いた週は、笑わない', () => {
  assert.equal(resultFace(mission({ troubleMember: { name: '平田', status: '負傷' } })), 'base');
  assert.equal(resultFace(mission({ gainedAbility: { name: '平田', ability: BAD } })), 'base');
  assert.equal(resultFace(mission({ gainedAbility: { name: '平田', ability: GOOD } })), 'smirk');
});

test('休養と、かわした爆撃はにやり、直撃は男泣きになる', () => {
  const never = () => 0.99;
  const faceAfterBomb = (choice) => resultFace(resolveBomb(state({ bomb: { choice, hit: 0, at: 0 } }), choice, never).lastMission);
  assert.equal(resultFace(doRest(state(), never).lastMission), 'smirk');
  assert.equal(faceAfterBomb(1), 'smirk');
  assert.equal(faceAfterBomb(0), 'cry');
});
