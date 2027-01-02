import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';
import { parkOf as sceneOf } from '../js/ballparks.js';
import { PICTURES } from '../js/handbook_figures.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { rollOut } from '../js/out_play.js';
import { hasOpenHome, isOnOpenField, OPEN, OPEN_HOMES, setOpenField, traitsOf } from '../js/park_traits.js';
import { rivalTeam } from '../js/rivals.js';
import { renderParkCard } from '../js/ui_park.js';
import { renderForecast } from '../js/ui_weather.js';
import { OPEN_PARK, parkOf, rollWeather } from '../js/weather.js';

const [HOME, OTHER] = [OPEN_HOMES[0], '鉄甲連隊'];
afterEach(() => setOpenField(false));

test('本拠地にした部隊だけ、球場の決まり・景色・風が、飛行場になる', () => {
  assert.equal(isOnOpenField(), false);
  assert.equal(traitsOf(HOME), OPEN);
  assert.equal(sceneOf(HOME).name, 'airfield');
  assert.ok(!hasOpenHome(OTHER) && traitsOf(OTHER) !== OPEN && sceneOf(OTHER).name !== 'airfield');
  const weather = rollWeather(HOME, () => 0.5);
  assert.equal(weather.park, OPEN_PARK);
  assert.equal(parkOf(weather).name, '草原ノ風');
  assert.equal(rollWeather(OTHER, () => 0.5).park, OTHER);
});

test('試合の前の画面に、柵のない球場の形と説明が出る', () => {
  const html = renderForecast(rollWeather(HOME, () => 0.5));
  assert.ok(html.includes(OPEN.name) && html.includes('pf-strip'));
  assert.match(renderParkCard(HOME), /前線飛行場.*どこまでも転がる/);
  assert.ok(!renderParkCard(OTHER).includes('pf-strip'));
});

test('柵がないので、塀ぎわで捕る邪飛は起きない', () => {
  const scene = { names: [null, null, null], shift: 'normal', fielders: [], tendency: 'normal' };
  const walls = (park) => Array.from({ length: 3000 }, () => rollOut([false, false, false], 0, { dp: 0, sac: 0, advance: 0 }, { ...scene, park })).filter(({ wall }) => wall).length;
  assert.equal(walls(HOME), 0);
  assert.ok(walls(OTHER) > 0);
});

test('まだ名簿にない部隊は、手引書に出さない', () => {
  for (const team of OPEN_HOMES) if (rivalTeam(team).name !== team) assert.ok(!PICTURES.grounds.includes(team), team);
  assert.ok(PICTURES.grounds.includes(OTHER));
});

test('走打の本塁打も、柵のない球場では激走弾とよぶ', () => {
  const state = ensureNineMembers({ week: 40, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const labels = (enemyTeam) => {
    const found = new Set();
    for (let i = 0; i < 3000; i++) {
      const now = structuredClone(state);
      const m = now.royalMatch = createRoyalMatchState(now);
      Object.assign(m, { enemyTeam, half: 'top', inning: '4回表', inningNum: 4, outs: 0, runners: '1塁', runnerNames: ['平田', null, null], rundown: null, foeDouble: null, foeHome: null, needsIntervention: true, tactics: [{ id: 'hit_and_run', name: '走打', lv: 9 }] });
      applyMatchTactic(now, m, 'hit_and_run');
      if (m.instructedPlay?.kind === 'homerun') found.add(m.instructedPlay.label);
      if (found.size) break;
    }
    return [...found];
  };
  assert.deepEqual(labels(HOME), ['走打が激走弾！']);
  assert.deepEqual(labels(OTHER), ['走打が本塁打！']);
});
