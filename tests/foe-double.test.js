import assert from 'node:assert/strict';
import test from 'node:test';
import { FOE, FOE_CHOICES, foeLine, foeRates, playFoe, readFoe, startFoeDouble } from '../js/foe_double.js';
import { composeFoe, foePaper } from '../js/foe_double_view.js';
import { resultPhases } from '../js/double_view.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep, endFoeDouble, getMatchTeam } from '../js/royal_match.js';
import { createLine } from '../js/scoreboard.js';

const start = (over) => {
  const state = ensureNineMembers({ week: 16, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const m = createRoyalMatchState(state, null, createStoryPrep(state));
  state.royalMatch = m;
  Object.assign(m, { half: 'bottom', inning: '8回裏', inningNum: 8, outs: 0, done: false, needsIntervention: true, tactics: [{ id: 'auto_def', lv: 4 }], runners: '1・3塁', runnerNames: ['甲', null, '乙'], notices: [], moves: [], line: createLine(), score: { team: 1, enemy: 0 }, isSameBatter: false, foeDouble: null, foeDoubleKey: null, rundown: null, ...over });
  return { state, m };
};
const seeded = (isGoing) => { for (let seed = 1; ; seed++) if (readFoe({ seed }).isGoing === isGoing) return seed; };
const SURE = { second: 0, home: 0 }; // 走者は、必ず刺される

test('仕掛けるのは、守りの一・三塁だけ。同じ打者には1回だけ', () => {
  const { m } = start();
  assert.equal(startFoeDouble(m, false, () => 0), true);
  assert.deepEqual([m.foeDouble.first, m.foeDouble.third], ['甲', '乙']);
  m.foeDouble = null;
  assert.equal(startFoeDouble(m, false, () => 0), false);
  for (const over of [{ half: 'top' }, { runners: '満塁' }, { runners: '1塁' }, { isGuest: true }, { isSameBatter: true }, { score: { team: 9, enemy: 0 } }]) assert.equal(startFoeDouble(start(over).m, false, () => 0), false);
});

test('選び方で結果が変わる。3塁の走者が動かないときは、点は入らない', () => {
  const [go, stay] = [{ seed: seeded(true) }, { seed: seeded(false) }];
  assert.deepEqual(playFoe(go, 'cut', SURE, 0), { kind: 'cut', isSecondSafe: true, isHomeSafe: false });
  assert.deepEqual(playFoe(stay, 'second', SURE, 0), { kind: 'race', isSecondSafe: false, isHomeSafe: null });
  assert.equal(playFoe(go, 'second', { second: 1, home: 1 }, 0).isHomeSafe, true);
  assert.equal(playFoe(go, 'second', SURE, 2).isHomeSafe, null, '2死なら、二塁で刺した時点で終わる');
  for (const { id } of FOE_CHOICES) assert.notEqual(playFoe(stay, id, { second: 1, home: 1 }, 0).isHomeSafe, true);
  assert.equal(playFoe(go, 'hold', SURE, 0).kind, 'hold');
});

test('気配は、たいてい本当', () => {
  const list = Array.from({ length: 2000 }, (_, seed) => readFoe({ seed }));
  const share = list.filter(({ isGoing, seen }) => (seen === 'go') === isGoing).length / list.length;
  assert.ok(Math.abs(share - FOE.honest) < 0.05, `${share}`);
});

test('結果が試合に入る。点・死・残った走者', () => {
  const settle = (end, over) => {
    const { state, m } = start(over);
    startFoeDouble(m, false, () => 0);
    endFoeDouble(state, m, end);
    return m;
  };
  const cut = settle({ kind: 'cut', isSecondSafe: true, isHomeSafe: false });
  assert.deepEqual([cut.runners, cut.outs, cut.score.enemy, cut.foeDouble, cut.runnerNames], ['2塁', 1, 0, null, [null, '甲', null]]);
  const run = settle({ kind: 'race', isSecondSafe: false, isHomeSafe: true });
  assert.deepEqual([run.runners, run.outs, run.score.enemy], ['なし', 1, 1]);
  const hold = settle({ kind: 'hold', isSecondSafe: true, isHomeSafe: null });
  assert.deepEqual([hold.runners, hold.outs, hold.isSameBatter], ['2・3塁', 0, true]);
  const last = settle({ kind: 'race', isSecondSafe: false, isHomeSafe: null }, { outs: 2 });
  assert.ok(last.half === 'top' || last.done || last.inningNum > 8, '3死なら、攻守が替わる');
});

test('選ぶ前に閉じても、作戦を選べば自動で決まって先へ進む', () => {
  const { state, m } = start();
  startFoeDouble(m, false, () => 0);
  applyMatchTactic(state, m, 'auto_def');
  assert.equal(m.foeDouble, null);
  assert.match(m.logs.findLast((log) => log.includes('重盗')), /敵の重盗/);
});

test('どの結果にも、絵・紙・一行がある', () => {
  const { state, m } = start();
  startFoeDouble(m, false, () => 0);
  const rates = foeRates(m, getMatchTeam(state, m));
  assert.ok(rates.second > 0 && rates.home > 0);
  const scene = { firstFace: 0, thirdFace: 1, catcherLook: 'own', coverLook: 'own', enemyTeam: '第二遊撃隊' };
  for (const [kind, isSecondSafe, isHomeSafe] of [['hold', true, null], ['cut', true, null], ['cut', true, true], ['cut', true, false], ['race', true, true], ['race', true, null], ['race', false, null], ['race', false, true], ['race', false, false]]) {
    const end = { kind, isSecondSafe, isHomeSafe };
    assert.ok(foeLine({ first: '甲', third: '乙' }, end) && foePaper({ first: '甲', third: '乙' }, end).title);
    const total = resultPhases(end).reduce((sum, [, ms]) => sum + ms, 0);
    for (let ms = 0; ms < total + 300; ms += 170) assert.ok(composeFoe(scene, { phase: 'end', end }, ms).w > 100);
  }
});
