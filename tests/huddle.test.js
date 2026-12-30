import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { canHuddle, HUDDLE_GAIN, huddleLine, isHuddling, startHuddle } from '../js/huddle.js';
import { composeHuddle, HUDDLE_CUES, HUDDLE_MS, huddleCast } from '../js/huddle_view.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep, getMatchTeam, useConfirmed } from '../js/royal_match.js';
import { renderHuddleBar } from '../js/ui_confirm.js';
import { moveEffects, spendMoves } from '../js/unique_moves.js';

const late = (over) => ({ done: false, half: 'top', inningNum: 7, score: { team: 1, enemy: 2 }, moves: [], ...over });
const start = () => {
  const state = ensureNineMembers({ week: 40, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const m = createRoyalMatchState(state, null, createStoryPrep(state));
  state.royalMatch = m;
  return { state, m };
};

test('円陣は、7回から後の攻撃で、負けているときだけ、1試合に1回組める', () => {
  assert.equal(canHuddle(late()), true);
  for (const over of [{ inningNum: 6 }, { half: 'bottom' }, { score: { team: 2, enemy: 2 } }, { score: { team: 3, enemy: 2 } }, { done: true }, { huddleInning: 7 }]) {
    assert.equal(canHuddle(late(over)), false);
    assert.deepEqual(startHuddle(late(over)).moves, []);
  }
  const m = startHuddle(late());
  assert.equal(startHuddle(m).moves.length, 1);
  assert.equal(canHuddle({ ...m, inningNum: 9 }), false);
});

test('効き目は、その回の攻撃のあいだ全員に続き、守りや次の回には残らない。セーブしても消えない', () => {
  const m = JSON.parse(JSON.stringify(startHuddle(late())));
  const gain = (match) => { const { meet, power } = moveEffects(match, 'だれでも'); return [meet, power]; };
  for (let i = 0; i < 12; i++) spendMoves(m, 'top');
  assert.deepEqual(gain(m), [HUDDLE_GAIN, HUDDLE_GAIN]);
  assert.equal(isHuddling(m), true);
  assert.deepEqual(gain({ ...m, half: 'bottom' }), [0, 0]);
  const next = { ...m, inningNum: 8 };
  assert.deepEqual([gain(next), isHuddling(next)], [[0, 0], false]);
  spendMoves(next, 'top');
  assert.deepEqual(next.moves, []);
});

test('せりふは、負けている点差で変わる', () => {
  const line = (gap) => huddleLine({ score: { team: 2, enemy: 2 + gap } });
  assert.match(line(1), /あと一点/);
  assert.deepEqual([line(2), line(3)], ['逆転するぞ！', '逆転するぞ！']);
  assert.deepEqual([line(4), line(15)], ['一点ずつ返すぞ！', '一点ずつ返すぞ！']);
});

test('確かめる欄で「やめる」なら使わない。使うと、場面を見せる印と、効いている帯が出る', () => {
  const { state, m } = start();
  Object.assign(m, { half: 'top', inningNum: 8, score: { team: 0, enemy: 3 } });
  assert.match(renderHuddleBar(m), /data-action="match-huddle"/);
  m.confirm = 'huddle';
  useConfirmed(state, m, false);
  assert.deepEqual([m.confirm, m.huddleInning], [null, undefined]);
  m.confirm = 'huddle';
  useConfirmed(state, m, true);
  assert.deepEqual([m.huddleInning, m.isHuddleNew], [8, true]);
  assert.match(renderHuddleBar(m), /is-on/);
  assert.doesNotMatch(renderHuddleBar(m), /button/);
  for (let i = 0; i < 200 && !m.done; i++) applyMatchTactic(state, m, m.half === 'top' ? 'auto_atk' : 'auto_def');
  assert.equal(renderHuddleBar(m), '');
});

test('場面は、どの時刻でも描け、主人公が真ん中で、音は場面のあいだに鳴る', () => {
  const { state, m } = start();
  const { leader, looks } = huddleCast(getMatchTeam(state, m), 'kuroda');
  assert.deepEqual([leader.id, looks.length], ['hero', 5]);
  assert.equal(huddleCast(getMatchTeam(state, m).filter(({ id }) => id !== 'hero'), 'kuroda').leader.id, 'kuroda');
  for (let ms = 0; ms <= HUDDLE_MS; ms += 265) assert.ok(composeHuddle({ looks, enemyTeam: m.enemyTeam }, ms).data.length > 0);
  assert.ok(HUDDLE_CUES.every(([, volume, ms]) => volume <= 1 && ms < HUDDLE_MS));
});
