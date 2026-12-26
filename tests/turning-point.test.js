import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { TURN_WORDS } from '../js/turn_words.js';
import { closeTurn, showTurn, SLOW, speedAt, turningPointOf } from '../js/turning_point.js';

const play = (change) => ({ isOwnBatting: true, inningNum: 5, leadBefore: 0, runs: 0, kind: 'single', isPinch: false, ...change });
const idOf = (change) => { const turn = turningPointOf(play(change)); return turn && `${turn.id}-${turn.tone}`; };

test('逆転・満塁本塁打は、回に関係なく、どちらの打者でも見せる', () => {
  assert.equal(idOf({ leadBefore: -1, runs: 2 }), 'gyakuten-good');
  assert.equal(idOf({ leadBefore: -1, runs: 2, isOwnBatting: false }), 'gyakuten-bad');
  assert.equal(idOf({ leadBefore: 3, runs: 4, kind: 'homerun' }), 'manrui-good');
  assert.equal(idOf({ leadBefore: -1, runs: 1 }), null); // 同点
  assert.equal(idOf({ leadBefore: 0, runs: 1 }), null); // 途中の回の勝ち越し
});

test('決勝打とピンチでの三振は7回から、相手のサヨナラは9回から見せる', () => {
  assert.equal(idOf({ inningNum: 7, runs: 1 }), 'kesshou-good');
  assert.equal(idOf({ inningNum: 6, runs: 1 }), null);
  assert.equal(idOf({ inningNum: 8, runs: 1, isOwnBatting: false }), null);
  assert.equal(idOf({ inningNum: 9, runs: 1, isOwnBatting: false }), 'sayonara-bad');
  assert.equal(idOf({ inningNum: 10, leadBefore: -3, runs: 4, kind: 'homerun', isOwnBatting: false }), 'sayonara-bad'); // 満塁本塁打より優先
  const strikeout = { inningNum: 7, leadBefore: -1, kind: 'strikeout', isOwnBatting: false, isPinch: true };
  assert.equal(idOf(strikeout), 'sanshin-good');
  assert.equal(idOf({ ...strikeout, isPinch: false }), null);
  assert.equal(idOf({ ...strikeout, inningNum: 6 }), null);
  assert.equal(idOf({ ...strikeout, leadBefore: 2 }), null); // もう負けている
  assert.equal(idOf({ ...strikeout, isOwnBatting: true }), null);
});

test('どの場面にも、その色の筆文字がある', () => {
  for (const [id, tone] of [['gyakuten', 'good'], ['gyakuten', 'bad'], ['manrui', 'good'], ['manrui', 'bad'], ['kesshou', 'good'], ['sayonara', 'bad'], ['sanshin', 'good']]) {
    assert.match(TURN_WORDS[id][tone], /^data:image\/png;base64,/);
    let html = '';
    const scene = { append: (layer) => { html = `${layer.className} ${layer.innerHTML}`; } };
    const stage = { querySelector: () => scene, classList: { add() {} }, ownerDocument: { createElement: () => ({}) } };
    showTurn(stage, play({ batterName: '前田', runs: 2 }), { id, tone });
    assert.match(html, new RegExp(`is-${tone}[\\s\\S]*alt="${TURN_WORDS[id].text}"[\\s\\S]*前田　2点`));
  }
});

test('打席が終わると、筆文字を片づける。出ていなければ何もしない', () => {
  let isRemoved = false;
  closeTurn({ querySelector: (selector) => (selector === '.tp-layer' ? { remove() { isRemoved = true; } } : null) });
  assert.ok(isRemoved);
  assert.doesNotThrow(() => closeTurn({ querySelector: () => null }));
});

test('ゆっくりになるのは、打つ瞬間の前後だけ', () => {
  assert.equal(speedAt(1000, 2000), 1);
  assert.equal(speedAt(2000 + SLOW.fromMs, 2000), SLOW.rate);
  assert.equal(speedAt(2000, 2000), SLOW.rate);
  assert.equal(speedAt(2000 + SLOW.toMs, 2000), 1);
});

test('本当の試合の記録からも見つかる。ピンチかどうかも、記録に必ず残る', () => {
  let count = 0;
  for (let i = 0; i < 80; i++) {
    const state = ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
    const match = createRoyalMatchState(state);
    state.royalMatch = match;
    for (let turn = 0; turn < 300 && !match.done; turn++) {
      applyMatchTactic(state, match, match.tactics[0]?.id ?? 'auto_atk');
      if (match.instructedPlay) assert.equal(typeof match.instructedPlay.isPinch, 'boolean'); // ないと「奪三振」が出ない
      if (turningPointOf(match.instructedPlay)) count += 1;
    }
  }
  assert.ok(count > 5);
});
