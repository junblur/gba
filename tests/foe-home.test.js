import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { autoFoeHome, dashChance, FOE_HOME, FOE_HOME_CHOICES, foeHomeRates, playFoeHome, readFoeHome, startFoeHome } from '../js/foe_home.js';
import { composeFoeHome } from '../js/foe_home_view.js';
import { composeHomeSteal, homeStealCues, homeStealMsOf, homeStealWords } from '../js/home_steal_view.js';
import { MATCH_SOUNDS } from '../js/match_sound_data.js';
import { nineOf } from '../js/rivals.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep, endFoeHome, getMatchTeam, getOwnMemberOnField } from '../js/royal_match.js';
import { createLine } from '../js/scoreboard.js';

const start = (over) => {
  const state = ensureNineMembers({ week: 16, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const m = createRoyalMatchState(state, null, createStoryPrep(state));
  state.royalMatch = m;
  const runner = nineOf(m).find(({ type }) => type === 'speed').name;
  Object.assign(m, { half: 'bottom', inning: '8回裏', inningNum: 8, outs: 0, done: false, needsIntervention: true, tactics: [{ id: 'auto_def', lv: 4 }], runners: '3塁', runnerNames: [null, null, runner], notices: [], moves: [], line: createLine(), score: { team: 1, enemy: 0 }, isSameBatter: false, ...over });
  return { state, m, runner };
};
const seeded = (isGoing) => { for (let seed = 1; ; seed++) if (readFoeHome({ seed }).isGoing === isGoing) return { name: '甲', seed }; };
const NONE = { home: 0, pitch: 0, caught: 0, picked: 0, wild: 0 };
const ALL = { home: 1, pitch: 1, caught: 1, picked: 1, wild: 0 };

test('仕掛けるのは、守りで三塁に走者がいて、一塁にいないときだけ。1試合に1回まで', () => {
  const { m } = start();
  assert.equal(startFoeHome(m, () => 0), true);
  m.foeHome = null;
  m.enemyBatterIndex += 1;
  assert.equal(startFoeHome(m, () => 0), false);
  assert.equal(startFoeHome(start({ runners: '2・3塁', runnerNames: [null, '乙', '甲'] }).m, () => 0), true);
  for (const over of [{ half: 'top' }, { runners: '満塁' }, { runners: '1・3塁' }, { runners: '2塁' }, { isGuest: true }, { isSameBatter: true }, { score: { team: 9, enemy: 0 } }]) assert.equal(startFoeHome(start(over).m, () => 0), false);
});

test('足の速い走者ほど、よく仕掛ける。奪塁の得意な走者は、さらに多い', () => {
  const { m, runner } = start();
  const slow = nineOf(m).find(({ type }) => type === 'slugger').name;
  assert.ok(dashChance(m, runner) > dashChance(m, slow));
  const player = nineOf(m).find(({ name }) => name === runner);
  const [kept, before] = [player.abilities, dashChance(m, runner)];
  try {
    player.abilities = [ABILITY_DEFS.steal_pro];
    assert.ok(dashChance(m, runner) > before + 0.1);
  } finally { player.abilities = kept; }
});

test('気配は、たいてい本当', () => {
  const list = Array.from({ length: 2000 }, (_, seed) => readFoeHome({ seed }));
  assert.ok(Math.abs(list.filter(({ isGoing, seen }) => (seen === 'go') === isGoing).length / list.length - FOE_HOME.honest) < 0.05);
});

test('左投手は生還されやすく、捕手の守備力が高いと刺しやすい。肩は関係ない', () => {
  const { state, m, runner } = start();
  m.foeHome = { name: runner, seed: 1 };
  const team = getMatchTeam(state, m);
  const pitcher = { ...getOwnMemberOnField(state, m), abilities: [] };
  const rate = (change = {}, arm = {}) => foeHomeRates(m, team.map((member) => (member.pos === '捕' ? { ...member, ...change } : member)), { ...pitcher, throws: 'R', form: { throws: 'R' }, ...arm });
  assert.ok(rate({ defense: 90 }).home < rate({ defense: 20 }).home);
  assert.equal(rate({ arm: 90 }).home, rate({ arm: 10 }).home);
  assert.ok(rate({}, { abilities: [ABILITY_DEFS.slow_delivery] }).home > rate({}, { abilities: [ABILITY_DEFS.quick_draw_shot] }).home);
  assert.ok(rate().pitch > rate().home);
});

test('選び方と走者のつもりで、結果が変わる', () => {
  const [go, stay] = [seeded(true), seeded(false)];
  const kinds = (foe, rates) => FOE_HOME_CHOICES.map(({ id }) => playFoeHome(foe, id, rates).kind);
  assert.deepEqual(kinds(go, NONE), ['out', 'safe', 'out']);
  assert.deepEqual(kinds(go, ALL), ['safe', 'caught', 'safe']);
  assert.deepEqual(kinds(stay, ALL), ['back', 'picked', 'back']);
  assert.deepEqual(kinds(stay, NONE), ['back', 'back', 'back']);
  assert.equal(playFoeHome(stay, 'third', { ...NONE, wild: 1 }).kind, 'wild');
  assert.equal(autoFoeHome(go, NONE).choice, readFoeHome(go).seen === 'go' ? 'home' : 'third');
});

test('結果が試合に入る。点・死・残った走者・場面', () => {
  const settle = (choice, kind, over) => {
    const { state, m } = start({ runners: '2・3塁', runnerNames: [null, '乙', '甲'], ...over });
    startFoeHome(m, () => 0);
    endFoeHome(state, m, { choice, kind });
    assert.equal(m.foeHome, null);
    return m;
  };
  const show = (m) => [m.runners, m.outs, m.score.enemy];
  assert.deepEqual(show(settle('home', 'out')), ['3塁', 1, 0]);
  assert.deepEqual(show(settle('home', 'safe')), ['3塁', 0, 1]);
  assert.deepEqual(show(settle('third', 'picked')), ['2塁', 1, 0]);
  assert.deepEqual(show(settle('third', 'wild')), ['3塁', 0, 1]);
  const back = settle('third', 'back');
  assert.deepEqual([...show(back), back.pickoff.kind], ['2・3塁', 0, 0, 'safe']);
  const caught = settle('third', 'caught');
  assert.deepEqual([...show(caught), caught.rundown.from], ['2・3塁', 0, 0, 2]);
  assert.equal(settle('pitch', 'back').homeSteal ?? null, null, '打者と勝負して、走者も動かなければ、場面はない');
  const last = settle('home', 'out', { outs: 2 });
  assert.ok(last.half === 'top' || last.done || last.inningNum > 8, '3死なら、攻守が替わる');
});

test('選ぶ前に閉じても、作戦を選べば自動で決まって先へ進む', () => {
  const { state, m } = start();
  startFoeHome(m, () => 0);
  applyMatchTactic(state, m, 'auto_def');
  assert.equal(m.foeHome, null);
  assert.match(m.logs.findLast((log) => log.includes('本盗')), /敵の本盗/);
});

test('選ぶ画面と、どの結果の場面も描ける。音は、あるものだけで、時刻の順', () => {
  const { m } = start();
  for (const seen of ['go', 'stay']) assert.ok(composeFoeHome({ rivalFace: 'round', enemyTeam: m.enemyTeam }, { isAsking: true, seen }, 900).data.length > 0);
  for (const kind of [{ isSafe: true }, { isSafe: false }, { isSafe: false, isBack: true }, { isSafe: true, isThird: true }]) for (const isLeft of [true, false]) {
    const scene = { isFoe: true, name: '甲', ...kind, thirdLook: null, runnerFace: 'round', batterFace: 'round', catcherLook: 'own', pitcher: { arm: 'over', isLeft, look: 'own' }, isLeftBatter: isLeft, enemyTeam: m.enemyTeam };
    for (let ms = 0; ms < homeStealMsOf(scene); ms += 150) assert.ok(composeHomeSteal(scene, ms).data.length > 0);
    const cues = homeStealCues(scene);
    for (const [name, volume, ms] of cues) assert.ok(MATCH_SOUNDS[name] && volume > 0 && ms < homeStealMsOf(scene), name);
    assert.deepEqual(cues.map(([, , ms]) => ms), cues.map(([, , ms]) => ms).sort((a, b) => a - b));
    assert.ok(homeStealWords(scene).line);
  }
});
