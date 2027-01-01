import assert from 'node:assert/strict';
import test from 'node:test';
import { ensureBench } from '../js/bench.js';
import { INITIAL_STATE } from '../js/config.js';
import { renderControlSwitch, setControl } from '../js/control_switch.js';
import { fieldPose } from '../js/fielding.js';
import { memberAt } from '../js/fielding_skill.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { composeDive } from '../js/dive_view.js';
import { DIVE_TRADE, diveOf, diveWide, diveWord, isClosePlay, skillOdds } from '../js/manual_rules.js';
import { skillWord } from '../js/manual_view.js';
import { createPlayTimeline } from '../js/match_scene.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep, getMatchTeam, previewPlay, ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';

function start() {
  const state = { ...structuredClone(INITIAL_STATE), week: 16, team: createHeroAndTeam('前田', '投') };
  ensureBench(ensureNineMembers(state));
  state.matchPrep = createStoryPrep(state);
  const match = createRoyalMatchState(state, { ...ROYAL_MATCH_SCHEDULE[0] }, state.matchPrep);
  Object.assign(match, { half: 'bottom', inningNum: 7, inning: '7回裏', outs: 0, runners: '2塁', runnerNames: [null, '走', null], enemyPlan: null, rundown: null, foeDouble: null, foeHome: null, tactics: [{ id: 'low_ball', name: '低め中心', lv: 4 }] });
  state.royalMatch = match;
  return { state, match };
}

// 飛びつける打球になるまで、種を変えて探す
function findClose(state, match, kind) {
  for (let seed = 1; seed < 4000; seed += 1) {
    const skill = { quality: 'good', ball: null, seed, isDiving: true };
    const play = previewPlay(state, match, 'low_ball', skill);
    if (isClosePlay(play, 0) && play.kind === kind) return { skill, play };
  }
  throw new Error('見つからない');
}

test('先に見ても試合は変わらず、同じ種なら同じ打球になる', () => {
  const { state, match } = start();
  const before = JSON.stringify(match);
  const { skill, play } = findClose(state, match, 'single');
  assert.equal(JSON.stringify(match), before);
  const { random } = Math;
  applyMatchTactic(state, match, 'low_ball', null, skill);
  assert.equal(Math.random, random);
  assert.deepEqual([match.instructedPlay.kind, match.instructedPlay.field], [play.kind, play.field]);
});

test('捕ればアウトで走者は動かず、止めれば単打で2塁の走者は生還しない。届かなければ、もとのまま', () => {
  for (const kind of ['single', 'double']) {
    for (const dive of ['catch', 'stop', 'miss']) {
      const { state, match } = start();
      const { skill, play } = findClose(state, match, kind);
      const score = match.score.enemy;
      applyMatchTactic(state, match, 'low_ball', null, { ...skill, dive, diver: '佐伯' });
      const result = match.instructedPlay;
      if (dive === 'catch') assert.deepEqual([result.kind, result.runs, result.diver, result.field.outs, result.field.after], ['out', 0, '佐伯', 1, result.field.before]);
      if (dive === 'stop') assert.deepEqual([result.kind, result.runs], ['single', 0]);
      if (dive === 'miss') assert.deepEqual([result.kind, result.runs], [kind, play.runs]);
      assert.equal(match.score.enemy - score >= result.runs, true);
      const { plan, diveMs, durationMs, poseAt } = createPlayTimeline({ ...result, pitches: [] });
      assert.ok(diveMs > 0 && diveMs < durationMs);
      assert.ok(fieldPose(plan, plan.diveMs).people.find(({ name }) => name === plan.dives[0].name).isSliding);
      assert.ok(memberAt(getMatchTeam(state, match), plan.dives[0].name));
      for (let ms = 0; ms < durationMs; ms += 80) poseAt(ms);
    }
  }
});

test('ずれが小さいほど良い守り。守備が上手いほど、合わせやすい', () => {
  assert.deepEqual([0, 50, 200, null].map((gap) => diveOf(gap, 1)), ['catch', 'stop', 'miss', 'miss']);
  assert.equal(diveOf(-50, 1), diveOf(50, 1));
  assert.ok(diveWide(80) > diveWide(50) && diveWide(50) > diveWide(20));
  assert.equal(diveWide(50), 1);
  assert.equal(new Set([80, 50, 20].map((defense) => diveWord(diveWide(defense)))).size, 3, '捕りやすさが、言葉でも分かる');
});

test('飛びつく大写しは、どの球場・利き手・結果でも描ける。球が届く所は、左投げなら左右が逆', () => {
  for (const { enemyTeam } of ROYAL_MATCH_SCHEDULE) for (const isLeft of [true, false]) for (const width of [230, 291]) {
    for (const q of [0, 0.3, 0.7, 0.99]) assert.equal(composeDive({ look: 'own', isLeft, enemyTeam, q, ms: q * 1500, ring: { size: 20, outer: 40, color: 'wait' } }, width).data.length, width * 200 * 4);
    for (const result of ['catch', 'stop', 'miss']) for (const sinceMs of [0, 200, 800]) assert.equal(composeDive({ look: 'own', isLeft, enemyTeam, q: 1, ms: 1500, result, sinceMs }, width).w, width);
  }
});

test('好捕を使うときは、その分だけ安打性の当たりが増える', () => {
  const odds = { strikeout: 0.2, hit: 0.3, homer: 0.05, walk: 0.08 };
  const [usual, diving] = [false, true].map((isDiving) => skillOdds({ quality: 'good', isDiving }, odds));
  assert.ok(Math.abs(diving.hit / usual.hit - DIVE_TRADE) < 1e-9);
  assert.equal(diving.homer, usual.homer);
});

test('守る番には「好捕」、打つ番には「輪」と「狙い」のボタンが出る。ひとことは、結果に合う', () => {
  setControl({ isManual: true });
  assert.match(renderControlSwitch(false), /match-divemode/);
  assert.doesNotMatch(renderControlSwitch(false), /match-ring|match-aimmode/);
  assert.match(renderControlSwitch(true), /match-ring.*match-aimmode/s);
  setControl({ isManual: false });
  assert.deepEqual(['catch', 'stop', 'miss'].map((dive) => skillWord({ quality: 'good', dive })), ['好捕！', 'よく止めた！', 'あと一歩……']);
});
