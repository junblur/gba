import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyPlay, describeEffect } from '../js/match_effects.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';

const play = (over = {}) => ({
  kind: 'single', runs: 0, isOwnBatting: true, inningNum: 3, leadBefore: 0, batterName: '前田', ...over,
});

test('普通の安打と凡退は小、二塁打と得点は中、本塁打は大になる', () => {
  assert.equal(classifyPlay(play()), 'small');
  assert.equal(classifyPlay(play({ kind: 'out' })), 'small');
  assert.equal(classifyPlay(play({ kind: 'double' })), 'medium');
  assert.equal(classifyPlay(play({ runs: 1 })), 'medium');
  assert.equal(classifyPlay(play({ kind: 'homerun', runs: 1 })), 'large');
});

test('7回以降の勝ち越しだけが大になり、同点打や追加点は中のまま', () => {
  assert.equal(classifyPlay(play({ runs: 1, inningNum: 7 })), 'large');
  assert.equal(classifyPlay(play({ runs: 1, inningNum: 6 })), 'medium');
  assert.equal(classifyPlay(play({ runs: 1, inningNum: 9, leadBefore: -1 })), 'medium');
  assert.equal(classifyPlay(play({ runs: 1, inningNum: 9, leadBefore: 2 })), 'medium');
});

test('自軍に良い結果か悪い結果かを、攻守に合わせて分ける', () => {
  assert.equal(describeEffect(play()).tone, 'good');
  assert.equal(describeEffect(play({ kind: 'out' })).tone, 'bad');
  assert.equal(describeEffect(play({ isOwnBatting: false })).tone, 'bad');
  assert.equal(describeEffect(play({ isOwnBatting: false, kind: 'strikeout' })).tone, 'good');
});

test('本塁打では粒を出し、結果・打者・得点を文字で示す', () => {
  const effect = describeEffect(play({ kind: 'homerun', runs: 2 }));
  assert.ok(effect.particleCount > 0);
  assert.equal(effect.title, '本塁打！');
  assert.match(effect.detail, /前田.*2点/);
});

test('指示した打席の結果が、自動で進んだ打席に上書きされずに残る', (t) => {
  const state = { week: 16, morale: 50, team: [{ name: '前田', pos: '投' }, { name: '平田', pos: '捕' }] };
  const match = createRoyalMatchState(state);
  t.mock.method(Math, 'random', () => 0); // 必ず三振
  const batterName = state.team[match.batterIndex % 2].name;
  applyMatchTactic(state, match, 'auto_atk');
  assert.equal(match.instructedPlay.kind, 'strikeout');
  assert.equal(match.instructedPlay.batterName, batterName);
  assert.equal(match.instructedPlay.isOwnBatting, true);
});

test('結果の文章には、次の打者ではなく、打った本人の名前が出る', (t) => {
  // 最初の乱数で結果が変わる（小さい順に、三振・安打・凡退）
  for (const [first, kind] of [[0, 'strikeout'], [0.25, 'hit'], [0.99, 'out']]) {
    for (const half of ['top', 'bottom']) {
      const state = { week: 16, morale: 50, team: [{ name: '前田', pos: '投' }, { name: '平田', pos: '捕' }] };
      const match = createRoyalMatchState(state);
      Object.assign(match, { half, inningNum: 9, outs: 0, runners: 'なし', tactics: [] }); // 9回以降は、次の打席の前で必ず止まる。札は引いていないことにして、レベル4で進める
      const random = t.mock.method(Math, 'random', () => 0.5);
      random.mock.mockImplementationOnce(() => first);
      applyMatchTactic(state, match, 'auto_atk');
      t.mock.restoreAll();

      const { batterName, kind: actual } = match.instructedPlay;
      assert.equal(actual, kind === 'hit' ? 'single' : kind);
      assert.ok(match.logs.at(-1).includes(`：${batterName} `), `${half} ${kind}: ${match.logs.at(-1)}`);
    }
  }
});
