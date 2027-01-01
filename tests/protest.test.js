import assert from 'node:assert/strict';
import test from 'node:test';
import { answerProtest, PROTEST, PROTEST_LINES, protestOf, resultTitle } from '../js/protest.js';
import { composeProtest, composeProtestAsk, PROTEST_CUES, protestMs } from '../js/protest_view.js';
import { moveEffects, spendMoves } from '../js/unique_moves.js';

const match = (more = {}) => ({ done: false, half: 'top', inningNum: 5, activePitcherName: '泉水', moves: [], ...more });

test('味方に不利な、きわどい判定だけに抗議できる。1試合に1回', () => {
  const of = (play, more) => protestOf(match(more), { play })?.kind ?? null;
  const close = (isOwnBatting, isSafe, isShown = true) => ({ isOwnBatting, home: { isShown, isSafe, name: '前田' } });
  assert.equal(of({ isOwnBatting: true, judge: 'strikeout' }), 'strikeout');
  assert.equal(of({ isOwnBatting: false, judge: 'strikeout' }), null);
  assert.equal(of({ isOwnBatting: false, judge: 'walk' }), 'walk');
  assert.equal(of({ isOwnBatting: true, judge: 'walk' }), null);
  assert.equal(of(close(true, false)), 'out');
  assert.equal(of(close(true, true)), null);
  assert.equal(of(close(false, true)), 'safe');
  assert.equal(of(close(false, false)), null);
  assert.equal(of(close(true, false, false)), null);
  assert.equal(of({ isOwnBatting: true }), null);
  assert.equal(of({ isOwnBatting: true, judge: 'strikeout' }, { hasProtest: true }), null);
  assert.equal(of({ isOwnBatting: true, judge: 'strikeout' }, { done: true }), null);
  const steal = (more) => protestOf(match(), { steal: { runner: '早瀬', isOwnBatting: true, isSafe: false, ...more } })?.kind ?? null;
  assert.equal(steal(), 'steal');
  for (const more of [{ isSafe: true }, { isOwnBatting: false }, { isCaught: true }]) assert.equal(steal(more), null);
});

test('抗議は、燃える・怒られる・聞き流されるのどれか。こらえれば、必ず少し上がる', () => {
  const answer = (isProtesting, roll, half = 'top') => { const m = match({ half }); const id = answerProtest(m, isProtesting, () => roll); return [id, moveEffects(m, ''), m]; };
  assert.equal(answer(true, 0)[0], 'stirred');
  assert.equal(answer(true, 0)[1].meet, PROTEST.gain);
  assert.equal(answer(true, 0, 'bottom')[1].enemyMeet, -PROTEST.gain);
  assert.equal(answer(true, PROTEST.stirred)[0], 'warned');
  assert.equal(answer(true, PROTEST.stirred)[1].meet, -PROTEST.gain);
  assert.equal(answer(true, PROTEST.stirred, 'bottom')[1].enemyMeet, PROTEST.gain);
  assert.equal(answer(true, 0.99)[0], 'ignored');
  assert.equal(answer(true, 0.99)[2].moves.length, 0);
  assert.equal(answer(false, 0.99)[0], 'calm');
  assert.equal(answer(false, 0.99)[1].power, PROTEST.calm);
  assert.ok(answer(false, 0)[2].hasProtest);
  assert.equal(Math.round((PROTEST.stirred - PROTEST.warned) * PROTEST.gain * 100) / 100, PROTEST.calm); // 平均の効き目は、どちらを選んでも同じ
});

test('効き目は、回をまたいでも、同じ攻守の続く3人まで', () => {
  const m = match();
  answerProtest(m, false);
  spendMoves(m, 'top');
  Object.assign(m, { half: 'bottom' });
  spendMoves(m, 'bottom');
  assert.equal(moveEffects(m, '').enemyMeet, 0);
  Object.assign(m, { half: 'top', inningNum: 6 });
  spendMoves(m, 'top');
  assert.equal(moveEffects(m, '').meet, PROTEST.calm);
  spendMoves(m, 'top');
  assert.equal(moveEffects(m, '').meet, 0);
});

test('選ぶ絵と、4つの結果の絵が、始めから終わりまで描ける', () => {
  const cast = { look: 'hirata', mates: ['own', 'kuroda', 'hayase'] };
  for (const kind of Object.keys(PROTEST_LINES)) for (const ms of [0, 300, 2000]) assert.equal(composeProtestAsk({ ...cast, kind, enemyTeam: '海王団' }, ms).w, 210);
  for (const id of Object.keys(PROTEST_CUES)) {
    assert.ok(resultTitle(id));
    for (const enemyTeam of ['海王団', '鉄甲連隊']) for (let ms = 0; ms < protestMs(id); ms += 260) assert.equal(composeProtest({ ...cast, id, enemyTeam }, ms).w, 210);
    assert.ok(PROTEST_CUES[id].every(([, volume, ms]) => volume > 0 && ms < protestMs(id)));
  }
});
