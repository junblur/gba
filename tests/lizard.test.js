// 闇競蜥蜴の決まり（賭け・精算・派遣ごとの入れ替わり）と、せりふの抜け
import assert from 'node:assert/strict';
import test from 'node:test';
import { ambienceFor } from '../js/ambience.js';
import { selectFront } from '../js/flow.js';
import { cuesOf, marginOf, voicesOf } from '../js/lizard_lines.js';
import { isAtTrack, oddsOn, openMeet, payOf, placeBet, programFor, racesLeft, runOf, settleRace, watchRace } from '../js/lizard_meet.js';
import { BETS, FIELD, isHit, LIZARDS, NENS, programOf, runRace } from '../js/lizard_race.js';
import { createBlankState } from '../js/save_store.js';

const visit = (extra = {}) => openMeet({ ...createBlankState(), front: 'south', tourWeeksLeft: 4, pyo: 10, pyoTotal: 30, ...extra }, () => 0.37);
const bet = (extra = {}) => ({ type: 'win', picks: [0], stake: 3, nen: 'none', ...extra });

test('番組は種で決まり、1・2レースで12匹が1回ずつ走る', () => {
  const { cards } = programOf(4321);
  assert.deepEqual(programOf(4321).cards, cards);
  assert.equal(new Set([...cards[0].entrants, ...cards[1].entrants]).size, LIZARDS.length);
  assert.ok(cards.every(({ entrants }) => new Set(entrants).size === FIELD));
});

test('賭けたとき、すぐに手持ちから引く。着順は、保存して読み直しても変わらない', () => {
  const state = visit();
  assert.equal(placeBet(state, bet()), true);
  assert.equal(state.pyo, 7);
  assert.deepEqual(runOf(JSON.parse(JSON.stringify(state))).order, runOf(state).order);
  assert.equal(placeBet(state, bet()), false, '走っている間は、もう1つ賭けられない');
  assert.equal(state.pyo, 7);
});

test('手持ちより多く・6ピョー以上・0ピョー・預かり中の分では、賭けられない', () => {
  for (const [pyo, stake] of [[2, 3], [10, 6], [10, 0], [10, 1.5], [0, 1]]) {
    const state = visit({ pyo, pyoPending: 50 });
    assert.equal(placeBet(state, bet({ stake })), false);
    assert.equal(state.pyo, pyo);
  }
  assert.equal(placeBet(visit(), bet({ type: 'wide', picks: [1] })), false, '広は2匹');
});

test('当たりは掛け率どおりに受け取り、外れは戻らない。集めた合計には、もうけだけを足す', () => {
  for (const [type, picks] of [['win', [0]], ['place', [1]], ['wide', [2, 4]]]) for (let n = 0; n < 12; n += 1) {
    const state = visit({ lizard: { seed: n * 991, race: n % 3, winners: [], bet: null } });
    const card = programFor(state).cards[n % 3];
    assert.equal(placeBet(state, bet({ type, picks, nen: 'late' })), true);
    const { run, prize } = settleRace(state);
    const expected = isHit(type, picks, run.order) ? payOf(oddsOn(card, type, picks), 3) : 0;
    assert.equal(prize, expected);
    assert.equal(state.pyo, 7 + expected);
    assert.equal(state.pyoTotal, 30 + Math.max(0, expected - 3));
    assert.equal(state.lizard.bet, null);
  }
});

test('見物はピョーが動かず、3レースで終わる。戦線を選び直すと、また走れる', () => {
  const state = visit({ pyo: 0 });
  for (let n = 0; n < 3; n += 1) {
    assert.equal(watchRace(state), true);
    assert.equal(settleRace(state).isWatching, true);
  }
  assert.deepEqual([state.pyo, racesLeft(state), state.lizard.winners.length, watchRace(state)], [0, 0, 3, false]);
  selectFront(state, 'south');
  assert.deepEqual([state.lizard, racesLeft(state), isAtTrack(state)], [null, 3, true]);
  assert.equal(isAtTrack({ ...state, front: 'north' }), false);
});

test('レース中は波の音を止め、ほかの場面では流す', () => {
  const state = { ...visit(), screen: 'lizard' };
  assert.equal(ambienceFor(state), 'south');
  watchRace(state);
  assert.equal(ambienceFor(state), null);
});

test('実況と叫びに、抜けた文字がない', () => {
  for (let seed = 0; seed < 6; seed += 1) programOf(seed * 77).cards.forEach((card, race) => {
    for (const [type, { picks: size }] of Object.entries(BETS)) for (const nen of Object.keys(NENS)) for (const picks of [Array.from({ length: size }, (_, i) => i + 2), []]) {
      const run = runRace(card, picks.length ? nen : 'none', picks);
      const texts = [...cuesOf(run, picks, race), ...voicesOf(run, picks, type, race)].map(({ text }) => text);
      assert.ok(texts.length >= 10);
      for (const text of texts) assert.doesNotMatch(String(text), /undefined|null|NaN|\[object/);
      run.order.slice(1).forEach((i, n) => assert.ok(marginOf(run.times[i] - run.times[run.order[n]])));
    }
  });
});
