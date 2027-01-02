import assert from 'node:assert/strict';
import test from 'node:test';
import { moundEdge, RISE, riseEdge, tryRise } from '../js/ash_rise.js';
import { composeRise, RISE_MS, riseLine } from '../js/ash_rise_view.js';
import { EXTRA_MATCHES, openExtraMatches } from '../js/extra_matches.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { traitsOf } from '../js/park_traits.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep } from '../js/royal_match.js';
import { enemyPitcherOf, rivalTeam } from '../js/rivals.js';
import { startRecap } from '../js/recap.js';
import { renderWarmBar } from '../js/ui_bullpen.js';

const TEAM = '灰燼特攻飛行隊';
const tired = (over = {}) => ({ enemyTeam: TEAM, half: 'top', stamina: { team: 90, enemy: 10 }, logs: [], ...over });

test('疲れ切ると、1試合に1度だけ立ち上がる。ほかの部隊の投手は、立ち上がらない', () => {
  const m = tired();
  assert.equal(tryRise(tired({ stamina: { team: 90, enemy: RISE.fallen + 1 } })), false);
  assert.equal(tryRise(m), true);
  assert.deepEqual([m.stamina.enemy, m.risen, m.riseScene.name], [RISE.stamina, '燃エル男', '燃エル男']);
  m.stamina.enemy = 0;
  assert.equal(tryRise(m), false);
  for (const over of [{ enemyTeam: '海王団' }, { half: 'bottom' }, { done: true }, { isGuest: true }]) assert.equal(tryRise(tired(over)), false);
});

test('甦ったあとは、球が速く三振も増えるが、制球が荒れて四球が増える。こちらの守りには効かない', () => {
  const m = tired();
  assert.deepEqual([riseEdge(m).walk, moundEdge(m).kmh], [0, 0]);
  tryRise(m);
  assert.ok(moundEdge(m).kmh > 0 && moundEdge(m).control < 0 && riseEdge(m).walk > 0 && riseEdge(m).strikeout > 0);
  assert.match(renderWarmBar(m), /燃エル男.*灰カラ甦ル.*荒れている/);
  assert.equal(riseEdge({ ...m, half: 'bottom' }).walk, 0);
});

test('灰燼特攻飛行隊は、足が速く、本拠地は柵のない飛行場。長い名簿の決まりにも合う', () => {
  const { players } = rivalTeam(TEAM);
  const average = (list) => list.reduce((sum, { speed }) => sum + speed, 0) / list.length;
  assert.equal(players.length, 9);
  for (const other of ['鉄甲連隊', '近衛独立隊', '黒鉄大隊']) assert.ok(average(players) > average(rivalTeam(other).players) + 8, other);
  assert.equal(traitsOf(TEAM).name, '前線飛行場');
  assert.equal(enemyPitcherOf({ enemyTeam: TEAM }).name, '燃エル男');
});

test('出会いの話を見るまでは、試合は起きない', () => {
  const match = EXTRA_MATCHES.find(({ enemyTeam }) => enemyTeam === TEAM);
  assert.ok(match.week > 104 && match.week < 156);
  assert.ok(!openExtraMatches({ eventCounts: {} }).includes(match));
  assert.ok(openExtraMatches({ eventCounts: { [match.metEvent]: 1 } }).includes(match));
});

test('本当の試合で、最後まで戦えて、投手が立ち上がる', () => {
  let risen = 0;
  for (let i = 0; i < 6; i++) {
    const match = EXTRA_MATCHES.find(({ enemyTeam }) => enemyTeam === TEAM);
    const state = ensureNineMembers({ week: match.week, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, eventCounts: { [match.metEvent]: 1 }, team: createHeroAndTeam('前田', '遊') });
    const m = state.royalMatch = createRoyalMatchState(state, match, createStoryPrep(state));
    for (let n = 0; n < 300 && !m.done; n++) applyMatchTactic(state, m, m.tactics?.[0]?.id ?? 'auto_atk');
    assert.ok(m.done);
    risen += Number(Boolean(m.risen));
  }
  assert.ok(risen >= 4, `${risen}`);
});

test('立ち上がる場面は、はじめから終わりまで描ける', () => {
  for (let ms = 0; ms < RISE_MS; ms += 250) {
    const image = composeRise({ rivalFace: 'moeruo', enemyTeam: TEAM }, ms);
    assert.equal(image.data.length, image.w * image.h * 4);
    assert.ok(riseLine('燃エル男', ms));
  }
});

test('場面が終わるまで、お知らせは見せない。指示した打席で立ち上がったら、途中経過の板より場面が先', () => {
  const m = tired({ inningNum: 6, risen: '燃エル男', riseScene: { name: '燃エル男' } });
  assert.match(renderWarmBar(m), /is-risen is-waiting/);
  startRecap(m);
  assert.equal(m.recap.isRiseFirst, true);
  m.riseScene = null;
  assert.doesNotMatch(renderWarmBar(m), /is-waiting/);
  startRecap(m);
  assert.equal(m.recap.isRiseFirst, false);
});
