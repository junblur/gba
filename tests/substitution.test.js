import assert from 'node:assert/strict';
import test from 'node:test';
import { ensureBench } from '../js/bench.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { createMatchPrep, fitOf } from '../js/lineup.js';
import { advanceUntilInterventionOrEnd, applyMatchTactic, createRoyalMatchState, getMatchTeam } from '../js/royal_match.js';
import {
  autoField, canSubstitute, commitSubstitution, getOutgoing, getReserves, isReady, needsDefense, openSubstitution, pickSubstitute, SUB_TABS,
} from '../js/substitution.js';
import { renderRoyalMatchScreen } from '../js/ui.js';
import { renderLineupScreen } from '../js/ui_lineup.js';
import { renderSubstitutionScreen } from '../js/ui_substitution.js';

const SLOTS = '一,三,二,外,外,外,投,捕,遊';
function start(pos = '遊', scene = {}) {
  const state = ensureBench(ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', pos) }));
  const match = createRoyalMatchState(state, null, createMatchPrep(state));
  state.royalMatch = match;
  Object.assign(match, { half: 'top', inning: '8回表', inningNum: 8, outs: 0, runners: 'なし', runnerNames: [null, null, null], done: false, ...scene });
  return { state, match };
}
// 控えの野手。おまかせで先発に選ばれる控えもいるので、残っている人から選ぶ
const fielderOnBench = (state, match) => match.bench.find((id) => !state.team.find((member) => member.id === id).speedKmh);
const nameOf = (state, id) => state.team.find((member) => member.id === id).name;
const slotsOf = ({ positions }) => Object.values(positions).sort().join();

function assertSound(state, m) {
  const { order } = m.lineup;
  assert.equal(new Set(order).size, 9);
  assert.equal(slotsOf(m.lineup), SLOTS);
  assert.deepEqual([...order, ...m.bench, ...m.retired].sort(), state.team.map(({ id }) => id).sort());
}

test('控えは4人で、2回呼んでも増えず、名前が重ならない', () => {
  const { state } = start();
  ensureBench(state);
  assert.equal(state.team.length, 13);
  assert.equal(new Set(state.team.map(({ name }) => name)).size, 13);
});

test('代打: 打順に入り、退いた選手は戻れず、次の守りの前に守備位置を決める', () => {
  const { state, match } = start();
  const outId = match.lineup.order[match.batterIndex % 9];
  const inId = fielderOnBench(state, match);
  openSubstitution(state, match);
  assert.equal(isReady(state.team, match), false);
  pickSubstitute(match, inId, state.team);
  assert.equal(commitSubstitution(state, match), true);
  assert.equal(getMatchTeam(state, match)[match.batterIndex % 9].id, inId);
  assert.deepEqual(match.retired, [outId]);
  assert.equal(needsDefense(match), false);
  match.half = 'bottom';
  assert.equal(needsDefense(match), true);
  const before = match.batterIndex;
  advanceUntilInterventionOrEnd(state, match);
  assert.deepEqual([match.batterIndex, match.tactics.length], [before, 0]);
  assert.match(renderRoyalMatchScreen(state), /守備位置を決める/);
  openSubstitution(state, match);
  assert.equal(match.sub.isForced, true);
  assert.equal(getReserves(match).includes(outId), false);
  assert.equal(commitSubstitution(state, match), true);
  assert.equal(needsDefense(match), false);
  assertSound(state, match);
});

test('投手に代打を出したら、控えの投手を次の守りに置く', () => {
  const { state, match } = start();
  match.batterIndex = match.lineup.order.findIndex((id) => match.lineup.positions[id] === '投');
  match.stamina.team = 20;
  const inId = fielderOnBench(state, match);
  openSubstitution(state, match);
  pickSubstitute(match, inId, state.team);
  commitSubstitution(state, match);
  match.half = 'bottom';
  openSubstitution(state, match);
  commitSubstitution(state, match);
  assert.equal(match.lineup.positions.bench_pitcher, '投');
  assert.equal(match.activePitcherName, nameOf(state, 'bench_pitcher'));
  assert.equal(match.stamina.team, 100);
  assertSound(state, match);
});

test('代走: 選んだ走者だけが代わり、打順はそのまま', () => {
  const { state, match } = start();
  const inId = fielderOnBench(state, match);
  const [first, second] = match.lineup.order.slice(4, 6);
  Object.assign(match, { batterIndex: 6, runners: '1・2塁', runnerNames: [nameOf(state, first), nameOf(state, second), null] });
  assert.deepEqual(getOutgoing(state.team, match, 'run'), [second, first]);
  openSubstitution(state, match, 'run');
  pickSubstitute(match, first, state.team);
  pickSubstitute(match, inId, state.team);
  commitSubstitution(state, match);
  assert.deepEqual(match.runnerNames, [nameOf(state, inId), nameOf(state, second), null]);
  assert.equal(match.lineup.order[4], inId);
  assertSound(state, match);
});

test('走者がいなければ、代走は決められない', () => {
  const { state, match } = start();
  openSubstitution(state, match, 'run');
  pickSubstitute(match, 'bench_runner', state.team);
  assert.equal(commitSubstitution(state, match), false);
});

test('投手交代: 打順を引き継ぎ、体力が戻る', () => {
  const { state, match } = start('遊', { half: 'bottom' });
  const [outId] = getOutgoing(state.team, match, 'pitch');
  const spot = match.lineup.order.indexOf(outId);
  match.stamina.team = 10;
  openSubstitution(state, match);
  pickSubstitute(match, 'bench_pitcher', state.team);
  commitSubstitution(state, match);
  assert.equal(match.lineup.order[spot], 'bench_pitcher');
  assert.deepEqual([match.activePitcherName, match.stamina.team], [nameOf(state, 'bench_pitcher'), 100]);
  assertSound(state, match);
});

test('守備交代: 決めるまでは試合に反映せず、控えに戻せる。位置だけの入れ替えもできる', () => {
  const { state, match } = start('遊', { half: 'bottom' });
  const original = match.lineup;
  const inId = fielderOnBench(state, match);
  const shortstop = original.order.find((id) => original.positions[id] === '遊');
  const second = original.order.find((id) => original.positions[id] === '二');
  openSubstitution(state, match, 'field');
  assert.equal(isReady(state.team, match), false);
  pickSubstitute(match, shortstop, state.team);
  pickSubstitute(match, inId, state.team);
  assert.equal(match.lineup, original);
  assert.ok(getReserves(match).includes(shortstop));
  commitSubstitution(state, match);
  assert.equal(match.lineup.positions[inId], '遊');
  assert.deepEqual(match.retired, [shortstop]);
  openSubstitution(state, match, 'field');
  pickSubstitute(match, inId, state.team);
  pickSubstitute(match, second, state.team);
  commitSubstitution(state, match);
  assert.deepEqual([match.lineup.positions[inId], match.lineup.positions[second], match.retired.length], ['二', '遊', 1]);
  assertSound(state, match);
});

test('どの主人公でも、好きなだけ交代しながら最後まで試合ができる', () => {
  for (const pos of ['投', '捕', '遊', '外']) for (let game = 0; game < 25; game += 1) {
    const { state, match } = start(pos, { inningNum: 1, inning: '1回表' });
    advanceUntilInterventionOrEnd(state, match);
    let guard = 0;
    while (!match.done && guard < 500) {
      guard += 1;
      assert.ok(renderRoyalMatchScreen(state));
      if (canSubstitute(match) && (needsDefense(match) || Math.random() < 0.3)) {
        const isWaiting = needsDefense(match);
        const tabs = SUB_TABS[match.half];
        openSubstitution(state, match, tabs[Math.floor(Math.random() * 2)].id);
        if (match.sub.tab === 'field' && Math.random() < 0.5) {
          const everyone = [...match.sub.lineup.order, ...getReserves(match)];
          for (let i = 0; i < 2; i += 1) pickSubstitute(match, everyone[Math.floor(Math.random() * everyone.length)], state.team);
          if (match.sub.selectedId) pickSubstitute(match, match.sub.selectedId, state.team);
          if (Math.random() < 0.5) autoField(state, match);
        } else if (match.sub.tab !== 'field') {
          pickSubstitute(match, match.bench[Math.floor(Math.random() * match.bench.length)], state.team);
        }
        assert.ok(renderSubstitutionScreen(state));
        const isDone = commitSubstitution(state, match);
        match.sub = null;
        assertSound(state, match);
        if (isDone && isWaiting) advanceUntilInterventionOrEnd(state, match);
        if (isWaiting) assert.equal(needsDefense(match), false);
        if (match.done) break;
      }
      applyMatchTactic(state, match, match.tactics[0]?.id);
      if (match.half === 'top') match.runnerNames.filter(Boolean).forEach((name) => assert.ok(getMatchTeam(state, match).some((member) => member.name === name), name));
    }
    assert.ok(match.done);
  }
});

test('オーダーのない途中の試合では、交代できない', () => {
  const { state, match } = start();
  Object.assign(match, { lineup: null });
  delete match.bench;
  delete match.pinch;
  assert.equal(canSubstitute(match), false);
  assert.ok(renderRoyalMatchScreen(state));
});

test('オーダー画面に控えが並び、主人公は先発のまま', () => {
  const { state } = start();
  state.matchPrep = createMatchPrep(state);
  assert.ok(state.matchPrep.lineup.order.includes('hero'));
  assert.equal(fitOf(state.team[0], state.matchPrep.lineup.positions.hero), 'good');
  assert.equal(renderLineupScreen(state).match(/od-chip/g).length, 4);
});

test('登板: 投手の適性がない控えは出てこず、選んでも登板できない。サブ守備に投手があれば登板できる', () => {
  const { state, match } = start('遊', { half: 'bottom' });
  const fielder = fielderOnBench(state, match);
  openSubstitution(state, match, 'pitch');
  assert.doesNotMatch(renderSubstitutionScreen(state), new RegExp(`data-member-id="${fielder}"`));
  pickSubstitute(match, fielder, state.team);
  assert.equal(isReady(state.team, match), false);
  assert.match(renderSubstitutionScreen(state), /投手の適性がない/);
  state.team = state.team.map((member) => (member.id === fielder ? { ...member, subPos: ['投'] } : member));
  assert.match(renderSubstitutionScreen(state), new RegExp(`data-member-id="${fielder}"`));
  assert.equal(commitSubstitution(state, match), true);
  assert.equal(match.lineup.positions[fielder], '投');
});

test('登板できる最後の1人は、代打で退かせられない', () => {
  const { state, match } = start();
  const pitcherId = match.lineup.order.find((id) => match.lineup.positions[id] === '投');
  match.batterIndex = match.lineup.order.indexOf(pitcherId);
  const isOther = (id) => !state.team.find((member) => member.id === id).speedKmh;
  match.bench = match.bench.filter(isOther);
  openSubstitution(state, match, 'bat');
  pickSubstitute(match, match.bench[0], state.team);
  assert.equal(commitSubstitution(state, match) || match.lineup.order.includes(match.bench[0]), false);
  assert.ok(match.lineup.order.includes(pitcherId));
});

test('交代画面では、投手には投げる力だけ、野手には打つ力だけが出る', () => {
  const { state, match } = start();
  const statsOfRow = (html, id) => html.split(`data-member-id="${id}"`)[1].match(/od-stats[^>]*>([\s\S]*?)<span class="od-condition/)[1];
  for (const [half, tab] of [['top', 'bat'], ['bottom', 'pitch']]) {
    match.half = half;
    openSubstitution(state, match, tab);
    const html = renderSubstitutionScreen(state);
    const shown = [...html.matchAll(/data-member-id="([^"]+)"/g)].map(([, id]) => id);
    assert.ok(shown.length > 1);
    shown.forEach((id) => {
      const isPitcher = tab === 'pitch' || (match.lineup.positions[id] ?? state.team.find((member) => member.id === id).pos) === '投';
      assert.deepEqual([/km/, /巧/].map((stat) => stat.test(statsOfRow(html, id))), [isPitcher, !isPitcher]);
    });
  }
});

test('守備交代の画面には、先発にも控えにも守る力が出る', () => {
  const { state, match } = start('遊', { half: 'bottom' });
  openSubstitution(state, match, 'field');
  const rows = renderSubstitutionScreen(state).split('data-member-id="').slice(1);
  assert.equal(rows.length, 13);
  rows.forEach((row) => {
    const id = row.slice(0, row.indexOf('"'));
    const position = match.lineup.positions[id] ?? state.team.find((member) => member.id === id).pos;
    assert.match(row, position === '投' ? /od-fielding">\d+km/ : /od-fielding">肩.*守.*捕/);
  });
  assert.doesNotMatch(renderLineupScreen({ ...state, matchPrep: { ...createMatchPrep(state), tab: 'field' } }), /od-fielding/);
});
