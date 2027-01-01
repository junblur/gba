import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { describeEffect } from '../js/match_effects.js';
import { throwPitch } from '../js/pitch_types.js';
import { applyMatchTactic, createRoyalMatchState, previewPitch } from '../js/royal_match.js';
import { bendSit, isSitGood, kindOf, noteBalls, pickFoeSit, seenBalls, sitWord, straightMix } from '../js/sit_on.js';
import { renderRoyalMatchScreen } from '../js/ui.js';
import { renderSitBar } from '../js/ui_sit_on.js';

const RATES = { strikeout: 0.18, hit: 0.27, homer: 0.05, walk: 0.08 };
const BALL = { type: 'カーブ', lv: 2 };
const STRAIGHT = { type: null };
const ready = (over = {}) => {
  const state = ensureNineMembers({ week: 40, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  state.royalMatch = Object.assign(createRoyalMatchState(state), { half: 'top', inning: '4回表', inningNum: 4, outs: 0, runners: 'なし', runnerNames: [null, null, null], needsIntervention: true, tactics: [{ id: 'swing', name: '強振多用', lv: 4 }] }, over);
  return state;
};

test('当たれば打てて、外れると打てない。四球は変わらず、確率は行き過ぎない', () => {
  const [right, wrong] = [bendSit(true, RATES), bendSit(false, RATES)];
  assert.ok(right.hit > RATES.hit && right.homer > RATES.homer && right.strikeout < RATES.strikeout);
  assert.ok(wrong.hit < RATES.hit && wrong.homer < RATES.homer && wrong.strikeout > RATES.strikeout);
  assert.equal(right.walk, RATES.walk);
  const most = bendSit(true, { strikeout: 0.5, hit: 0.62, homer: 0.25, walk: 0.05 });
  assert.ok(most.hit <= 0.66 && most.homer <= 0.3);
});

test('投げた球を、直球と変化球に分けて数える。投手が代わると、数え直す', () => {
  const m = { half: 'top' };
  noteBalls(m, '甲', [STRAIGHT, STRAIGHT, BALL]);
  noteBalls(m, '甲', [BALL]);
  assert.deepEqual([seenBalls(m, '甲').fast, seenBalls(m, '甲').bend], [2, 2]);
  assert.equal(seenBalls(m, '乙').fast, 0);
  noteBalls(m, '乙', [STRAIGHT]);
  assert.deepEqual([seenBalls(m, '乙').fast, seenBalls(m, '乙').bend], [1, 0]);
  noteBalls({ ...m, half: 'bottom' }, '味方', [BALL]);
  assert.equal(seenBalls(m, '乙').fast, 1, '味方の球とは、別に数える');
});

test('敵は、同じ球が続くと、その球を待つ', () => {
  const after = (balls) => { const m = { half: 'bottom' }; noteBalls(m, '味方', balls); return m; };
  const many = Array(8).fill(STRAIGHT);
  assert.equal(pickFoeSit(after(many), '味方', () => 0.4), 'fast');
  assert.equal(pickFoeSit(after(Array(8).fill(BALL)), '味方', () => 0.4), 'bend');
  assert.equal(pickFoeSit(after([...many.slice(4), ...Array(4).fill(BALL)]), '味方', () => 0.4), null, '半々なら、しぼれない');
});

test('緩急重視は変化球を、内角攻めは直球をふやす。相手の投手の好みは、試合のあいだ変わらない', () => {
  const pitcher = { speedKmh: 135, breakingBalls: [{ name: 'カーブ', lv: 3 }] };
  const bends = (option) => { let n = 0; for (let i = 0; i < 1000; i++) n += Number(kindOf(throwPitch(pitcher, option, (() => { const q = [i / 1000, 0.5]; return () => q.shift() ?? 0.5; })())) === 'bend'); return n; };
  assert.ok(bends({ tacticId: 'changeup' }) > bends({}) && bends({}) > bends({ tacticId: 'inside' }));
  assert.ok(bends({ mix: 0.5 }) > bends({ mix: 2 }));
  const m = { half: 'top', enemyFaces: ['round', 'sharp'] };
  assert.equal(straightMix(m, '甲'), straightMix(m, '甲'));
  assert.ok(straightMix(m, '甲') >= 0.5 && straightMix(m, '甲') <= 2);
  assert.equal(straightMix({ ...m, half: 'bottom' }, '甲'), 1, '味方の投手には、付けない');
});

test('試合で使うと、答え合わせが映像に付き、次の打者では「なし」に戻る。軽打では使わない', () => {
  let count = 0;
  for (let i = 0; i < 60; i++) {
    const state = ready({ sit: 'fast' });
    const m = state.royalMatch;
    const { pitch } = previewPitch(state, m, 'swing');
    applyMatchTactic(state, m, 'swing');
    const play = m.instructedPlay;
    assert.deepEqual(play.sit, { kind: 'fast', isRight: kindOf(pitch) === 'fast', isOwn: true }, '先に見た球と、同じ球で答え合わせをする');
    assert.equal(m.sit, null);
    count += Number(play.sit.isRight);
  }
  assert.ok(count > 5 && count < 58, `${count}`);
  const state = ready({ sit: 'fast', runners: '1塁', runnerNames: ['平田', null, null], tactics: [{ id: 'bunt', name: '送り軽打', lv: 4 }] });
  applyMatchTactic(state, state.royalMatch, 'bunt');
  assert.equal(state.royalMatch.instructedPlay?.sit, undefined);
});

test('帯に、選ぶボタンと球の数が出る。敵が待っているときは、裏のかき方を教える', () => {
  const m = { half: 'top', sit: 'bend' };
  noteBalls(m, '甲', [STRAIGHT, STRAIGHT, BALL]);
  const html = renderSitBar(m, { name: '甲' }, [BALL]);
  for (const word of ['山張り', 'data-sit="bend" aria-pressed="true"', 'data-sit="" aria-pressed="false"', '直球2', '変化球1']) assert.ok(html.includes(word), word);
  assert.equal(renderSitBar(m, { name: '甲' }, []), '', '変化球のない投手には、出さない');
  assert.match(renderSitBar({ half: 'bottom', foeSit: 'fast' }, { name: '味方' }, [BALL]), /直球を待っている.*緩急重視/);
  assert.equal(renderSitBar({ half: 'bottom', foeSit: null }, { name: '味方' }, [BALL]), '');
  assert.match(renderRoyalMatchScreen(ready()), /data-action="match-sit"/);
});

test('言葉は、味方と敵で逆になる', () => {
  const words = [[true, true], [false, true], [true, false], [false, false]].map(([isRight, isOwn]) => sitWord({ kind: 'fast', isRight, isOwn })[0]);
  assert.equal(new Set(words).size, 4);
  assert.deepEqual([isSitGood({ isRight: true, isOwn: true }), isSitGood({ isRight: true, isOwn: false })], [true, false]);
  assert.equal(describeEffect({ kind: 'single', runs: 0, isOwnBatting: true, batterName: '前田', sit: { kind: 'fast', isRight: true, isOwn: true } }).gloss, '読ミ通リ！');
});
