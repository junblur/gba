import assert from 'node:assert/strict';
import test from 'node:test';
import { BUDGET, candidatesFor, draftPool, isFull, poolMember, randomPicks, SLOTS, usedCost } from '../js/draft_pool.js';
import { composeCheer } from '../js/cheer.js';
import { idlePose } from '../js/duel_motion.js';
import { composeDuel, composeFace } from '../js/duel_view.js';
import { createHeroAndTeam } from '../js/flow.js';
import { choosePick, MATCH_COUNT, newRun, prepareRun, runTeam, settleRun, startRun, takeOffer } from '../js/gauntlet.js';
import { clearFoe, readyFoe, swapsOf } from '../js/gauntlet_foe.js';
import { addRun, INHERIT, inherit, legacyAbilities, loadMerit, meritsFor, MERIT_KEY, saveMerit } from '../js/merit.js';
import { lookOf } from '../js/player_looks.js';
import { rivalPitches } from '../js/pitch_types.js';
import { rivalTeam } from '../js/rivals.js';
import { applyMatchTactic, createRoyalMatchState, ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { renderGauntletScreen } from '../js/ui_gauntlet.js';
import { closeVersus, openVersus, versusMatch } from '../js/versus.js';

function createStorage() {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: (key) => data.delete(key) };
}
const withRun = (run) => ({ screen: 'gauntlet', versus: { run } });
const begin = () => prepareRun(withRun(startRun({ ...newRun(), picks: randomPicks() })));
const settle = (state, team, enemy, storage) => settleRun({ ...state, royalMatch: { score: { team, enemy }, enemyTeam: state.versus.match.enemyTeam } }, storage);

test('どの席にも候補が2人以上いて、安い9人なら必ず組める', () => {
  assert.ok(draftPool().length >= 60);
  let cheapest = 0;
  for (const slot of new Set(SLOTS)) {
    const men = candidatesFor(slot);
    assert.ok(men.length >= 2, slot);
    cheapest += Math.min(...men.map(({ cost }) => cost)) * SLOTS.filter((one) => one === slot).length;
  }
  assert.ok(cheapest <= BUDGET);
});

test('くじ引きは、いつも点数の中で、違う9人になる', () => {
  for (let i = 0; i < 50; i += 1) {
    const picks = randomPicks();
    assert.ok(isFull(picks));
    assert.equal(new Set(picks).size, 9);
    assert.ok(usedCost(picks) <= BUDGET);
    picks.forEach((id, at) => assert.ok(candidatesFor(SLOTS[at]).some((one) => one.id === poolMember(id).id)));
  }
});

test('選ぶと次の空いた席へ進み、もう一度押すと外れる', () => {
  const { id } = candidatesFor('投')[0];
  const chosen = choosePick({ ...newRun(), slot: 0 }, id);
  assert.equal(chosen.picks[0], id);
  assert.equal(chosen.slot, 1);
  assert.equal(choosePick({ ...chosen, slot: 0 }, id).picks[0], null);
});

test('選抜隊で試合を最後まで進められ、異変が敵だけに効く', () => {
  const state = begin();
  assert.equal(state.team.length, 9);
  const match = createRoyalMatchState(state, versusMatch(state), state.matchPrep);
  const playing = { ...state, royalMatch: match };
  for (let i = 0; i < 400 && !match.done; i += 1) applyMatchTactic(playing, match, match.tactics[0]?.id ?? 'auto_atk');
  assert.equal(match.done, true);
  assert.ok(state.versus.match.buffs.every(({ target, effect }) => target === 'enemy' && effect));
});

test('勝つと戦利品3つ、選ぶと次の相手。引き分けは同じ相手、負けると終わる', () => {
  const storage = createStorage();
  const state = begin();
  const won = settle(state, 3, 1, storage);
  assert.equal(won.versus.run.offers.length, 3);
  const next = takeOffer(won.versus.run, 0);
  assert.equal(next.wins, 1);
  assert.equal(next.offers, null);
  assert.equal(runTeam(next).length, 9);
  const drawn = settle(state, 2, 2, storage).versus.run;
  assert.equal(drawn.phase, 'road');
  assert.equal(drawn.wins, 0);
  assert.equal(loadMerit(storage).runs, 0);
  const lost = settle(prepareRun(withRun(next)), 0, 5, storage).versus.run;
  assert.equal(lost.phase, 'over');
  assert.equal(lost.earned, 1);
  assert.deepEqual(loadMerit(storage), { points: 1, best: 1, runs: 1, clears: 0 });
});

test('対戦を出ても、勝ち抜き戦の続きが残る。終わった記録は残さない', () => {
  const storage = createStorage();
  const story = { screen: 'title', week: 1, team: createHeroAndTeam('前田', '遊') };
  const { run } = begin().versus;
  closeVersus(storage, run);
  assert.deepEqual(openVersus(story, storage).versus.run, JSON.parse(JSON.stringify(run)));
  closeVersus(storage, { ...run, phase: 'over' });
  assert.equal(openVersus(story, storage).versus.run, null);
});

test('6つ勝つと制覇になり、どの場面も描ける', () => {
  const storage = createStorage();
  globalThis.window = { localStorage: storage };
  let state = withRun(newRun());
  assert.match(renderGauntletScreen(state), /選抜隊の編成/);
  state = begin();
  for (let i = 0; i < MATCH_COUNT; i += 1) {
    assert.match(renderGauntletScreen(state), /敵の異変/);
    state = settle(state, 1, 0, storage);
    if (i === MATCH_COUNT - 1) break;
    assert.match(renderGauntletScreen(state), /戦利品/);
    state = prepareRun(withRun(takeOffer(state.versus.run, i % 3)));
  }
  assert.equal(state.versus.run.isWin, true);
  assert.equal(loadMerit(storage).points, meritsFor(MATCH_COUNT));
  assert.match(renderGauntletScreen(state), /全軍制覇/);
});

test('武勲は、経験点と能力に換えられ、足りなければ何も起きない', () => {
  const storage = createStorage();
  const state = { points: 5, team: createHeroAndTeam('前田', '遊') };
  const plan = { times: 2, abilityId: legacyAbilities('遊')[0].id };
  assert.equal(inherit(state, plan, storage), state);
  addRun(6, storage);
  const heir = inherit(state, plan, storage);
  assert.equal(heir.points, 5 + INHERIT.points * 2);
  assert.ok(heir.team[0].abilities.some(({ id }) => id === plan.abilityId));
  assert.equal(loadMerit(storage).points, meritsFor(6) - INHERIT.pointCost * 2 - INHERIT.abilityCost);
  assert.equal(inherit(state, undefined, storage), state);
});

test('武勲の記録がこわれていても、0から始まる', () => {
  const storage = createStorage();
  for (const text of ['{', 'null', '{"points":-3,"best":"x"}']) {
    storage.setItem(MERIT_KEY, text);
    assert.equal(loadMerit(storage).points, 0);
  }
  saveMerit({ points: 4, best: 1, runs: 1, clears: 0 }, storage);
  assert.equal(loadMerit(storage).points, 4);
});

test('ほかの部隊から選んだ選手は、その人の顔と自軍の服で、どの姿勢も描ける', () => {
  const men = draftPool().filter(({ id }) => id.startsWith('rv_'));
  assert.equal(new Set(men.map(({ id }) => lookOf(id))).size, men.length);
  assert.equal(poolMember(men.find(({ name }) => name === '天城').id).look, 'amagi');
  const [star, plain] = ['天城', '如月'].map((name) => composeFace(lookOf(men.find((one) => one.name === name).id), null, '第二遊撃隊', { width: 64, height: 64 }).data);
  assert.notDeepEqual(star, plain);
  for (const { id } of men) {
    const look = lookOf(id);
    composeDuel({ ...idlePose(true, 0), ownLook: look }, 200, '第二遊撃隊', 0);
    composeDuel({ ...idlePose(false, 0), ownLook: look, catcherLook: look }, 200, '第二遊撃隊', 0);
    for (const kind of ['hero', 'regret']) composeCheer({ kind, place: 'home', enemyTeam: '第二遊撃隊', main: look, catcher: null, mates: [look], isOver: true }, 1500);
  }
});

test('引き抜いた選手は敵から抜け、代わりが同じ守備に入る。試合のあとは元へ戻る', () => {
  const nameOf = (names) => names.map((name) => draftPool().find((one) => one.name === name).id);
  const picks = nameOf(['天城', '宝生', '獅子堂']);
  const last = ROYAL_MATCH_SCHEDULE.at(-1).enemyTeam;
  const before = rivalTeam(last);
  const fast = rivalPitches(last).speedKmh;
  assert.equal(swapsOf(last, picks).length, 3);
  const run = { ...newRun(), phase: 'road', picks: [...picks, ...randomPicks().filter((id) => !picks.includes(id)).slice(0, 6)], wins: ROYAL_MATCH_SCHEDULE.length - 1 };
  const state = prepareRun(withRun(run));
  const names = rivalTeam(last).players.map(({ name }) => name);
  assert.deepEqual(rivalTeam(last).players.map(({ pos }) => pos), before.players.map(({ pos }) => pos));
  for (const name of ['天城', '宝生', '獅子堂']) assert.ok(!names.includes(name));
  assert.equal(new Set(names).size, 9);
  assert.ok(rivalPitches(last).speedKmh < fast);
  clearFoe();
  readyFoe(state); // 途中のセーブを開いたとき
  assert.ok(!rivalTeam(last).players.some(({ name }) => name === '天城'));
  settle(state, 0, 1, createStorage());
  assert.equal(rivalTeam(last), before);
  assert.equal(rivalPitches(last).speedKmh, fast);
});

test('物語へ移ると、敵の名簿は元のまま', () => {
  const state = begin();
  const { enemyTeam } = state.versus.match;
  readyFoe({ week: 1 });
  assert.ok(rivalTeam(enemyTeam).players.every(({ isStandIn }) => !isStandIn));
});
