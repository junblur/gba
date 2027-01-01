import assert from 'node:assert/strict';
import test from 'node:test';
import { CONTACT_MS, swingForm, takeForm } from '../js/batting_form.js';
import { CARD_ART } from '../js/card_art.js';
import { bendFeint, feintOf, SLASH, twistPlan, useFeint, WAIT } from '../js/feint_tactics.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { rollPitchCalls } from '../js/pitch_sequence.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep } from '../js/royal_match.js';
import { createLine } from '../js/scoreboard.js';
import { SHIFTS } from '../js/shift.js';
import { isTacticUsable } from '../js/small_ball.js';
import { ATK_TACTICS } from '../js/tactics.js';
import { renderShiftPanel } from '../js/ui_shift.js';

const RATES = { strikeout: 0.18, hit: 0.27, homer: 0.05, walk: 0.08 };
const BOTTOM = { half: 'bottom', inningNum: 3, stamina: { team: 80, enemy: 80 } };

test('札は2枚。偽装軽打は、バントのありそうな場面だけ。消耗戦は、いつでも使える', () => {
  for (const id of [SLASH, WAIT]) {
    assert.ok(ATK_TACTICS.some((tactic) => tactic.id === id && tactic.name.length <= 4));
    assert.ok(CARD_ART[id]);
  }
  const usable = (id, bases, outs) => isTacticUsable(id, { bases, outs });
  assert.equal(usable(SLASH, ['甲', null, null], 1), true);
  assert.equal(usable(SLASH, ['甲', null, null], 2), false);
  assert.equal(usable(SLASH, [null, null, null], 0), false);
  assert.equal(usable(SLASH, [null, null, '甲'], 0), false);
  assert.equal(usable(WAIT, [null, null, null], 2), true);
});

test('消耗戦は、四球がふえて安打と本塁打がへる。三振を狙われると、三振がふえる', () => {
  const wait = bendFeint(WAIT, RATES, 'normal');
  assert.ok(wait.walk > RATES.walk * 1.5 && wait.hit < RATES.hit && wait.homer < RATES.homer && wait.strikeout > RATES.strikeout);
  assert.ok(bendFeint(WAIT, { ...RATES, walk: 0.15 }, 'normal').walk - 0.15 > wait.walk - RATES.walk, '制球の悪い投手ほど、よく効く');
  assert.ok(bendFeint(WAIT, RATES, 'normal', 'strikeout').strikeout > wait.strikeout);
});

test('偽装軽打は、前に出た守りによく効き、ふつうの守りには弱い。本塁打は、ほとんど出ない', () => {
  const hit = (shift) => bendFeint(SLASH, RATES, shift).hit;
  assert.ok(hit('normal') < RATES.hit);
  for (const shift of ['bunt', 'in', 'third', 'first']) assert.ok(SHIFTS[shift] && hit(shift) > RATES.hit, shift);
  assert.ok(hit('bunt') > hit('first'));
  assert.ok(bendFeint(SLASH, RATES, 'bunt').homer < RATES.homer / 2);
  assert.equal(bendFeint(null, RATES, 'bunt'), RATES);
});

test('粘られた投手は、2人分疲れる。偽装軽打には、絵の目印が付く', () => {
  for (const [half, side] of [['top', 'enemy'], ['bottom', 'team']]) {
    const m = { half, stamina: { team: 80, enemy: 80 }, enemyShift: 'normal', ownShift: 'normal', enemyPlan: { tacticId: WAIT } };
    const labels = [];
    useFeint(m, feintOf(m, { id: WAIT }), RATES, { tactic: { id: WAIT }, forms: { batter: {} }, labels, stat: 45 });
    assert.deepEqual([m.stamina[side], labels], [76, ['消耗戦']]);
  }
  const forms = { batter: {} };
  useFeint({ half: 'top', stamina: {}, enemyShift: 'bunt' }, SLASH, RATES, { tactic: { id: SLASH }, forms, labels: [], stat: 45 });
  assert.equal(forms.batter.isSlash, true);
});

test('敵は、バントのつもりの一部を偽装軽打に変える。気配は変わらない。元気な投手を、早い回に粘って疲れさせる', () => {
  const bunt = { tacticId: 'bunt', side: 'first', hasSign: true };
  assert.deepEqual(twistPlan(BOTTOM, bunt, () => 0), { tacticId: SLASH, side: null, hasSign: true });
  assert.equal(twistPlan(BOTTOM, bunt, () => 0.9), bunt);
  const calm = { tacticId: null, side: null, hasSign: false };
  assert.equal(twistPlan(BOTTOM, calm, () => 0).tacticId, WAIT);
  for (const change of [{ inningNum: 9 }, { stamina: { team: 10, enemy: 80 } }, { half: 'top' }]) assert.equal(twistPlan({ ...BOTTOM, ...change }, calm, () => 0), calm);
  assert.equal(twistPlan(BOTTOM, { ...calm, hasSign: true }, () => 0).tacticId, null);
  const m = { ...BOTTOM, enemyTeam: '第二遊撃隊', enemyBatterIndex: 0, ownShift: 'normal', enemyPlan: twistPlan(BOTTOM, calm, () => 0) };
  assert.match(renderShiftPanel(m, { id: 'hero', name: '前田', pos: '投', abilities: [] }), /じっくり見ている/);
});

test('粘る打席は、球数が多い', () => {
  const average = (isLong) => Array.from({ length: 600 }, () => rollPitchCalls('single', Math.random, isLong).length).reduce((sum, n) => sum + n, 0) / 600;
  assert.ok(average(true) > average(false) + 0.8);
  for (let i = 0; i < 200; i++) for (const { balls, strikes } of rollPitchCalls('walk', Math.random, true)) assert.ok(balls <= 3 && strikes <= 2);
  for (let i = 0; i < 100; i++) assert.ok(rollPitchCalls('strikeout', Math.random, true).every(({ call }) => call !== 'swinging'), '空振りしない');
});

test('バントの構えから引いて、いつもの形で打つ。つなぎ目で、体が飛ばない', () => {
  const style = { isSlash: true };
  const flat = ({ lift }) => lift < 20;
  assert.equal(flat(swingForm(CONTACT_MS - 700, style)), true);
  assert.equal(flat(swingForm(CONTACT_MS - 250, style)), false);
  assert.equal(flat(takeForm(CONTACT_MS - 700, style)), true, '見送るときも、いちど構える');
  assert.deepEqual(swingForm(CONTACT_MS, style), swingForm(CONTACT_MS, {}));
  for (let ms = 0; ms < CONTACT_MS - 100; ms += 16) {
    const [a, b] = [swingForm(ms, style), swingForm(ms + 16, style)];
    for (const key of ['handX', 'handY', 'headY', 'hipX', 'frontX']) assert.ok(Math.abs(a[key] - b[key]) < 9, `${key} ${ms}`);
  }
});

test('試合でも、どちらの札も、味方と敵の両方で使える', () => {
  const start = (half) => {
    const state = ensureNineMembers({ week: 16, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
    const m = createRoyalMatchState(state, null, createStoryPrep(state));
    state.royalMatch = m;
    Object.assign(m, { half, inningNum: 4, inning: half === 'top' ? '4回表' : '4回裏', outs: 0, done: false, needsIntervention: true, runners: '1塁', runnerNames: [half === 'top' ? state.team[1].name : '楠', null, null], rundown: null, foeDouble: null, foeHome: null, notices: [], line: createLine(), isSameBatter: false });
    return { state, m };
  };
  for (const id of [SLASH, WAIT]) for (let i = 0; i < 20; i++) {
    const own = start('top');
    own.m.tactics = [{ ...ATK_TACTICS.find((tactic) => tactic.id === id), lv: 4 }];
    applyMatchTactic(own.state, own.m, id);
    assert.equal(Boolean(own.m.instructedPlay.forms.batter.isSlash), id === SLASH);
    const foe = start('bottom');
    Object.assign(foe.m, { tactics: [{ id: 'auto_def', lv: 4 }], enemyPlan: { tacticId: id, side: null, hasSign: false } });
    applyMatchTactic(foe.state, foe.m, 'auto_def');
    assert.ok(foe.m.logs.some((log) => log.includes(id === SLASH ? '【偽装軽打】' : '【消耗戦】')));
  }
});
