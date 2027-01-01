import assert from 'node:assert/strict';
import test from 'node:test';
import { EXTRA_OUT, extraRate, outfielderOf, tryExtra } from '../js/extra_base.js';
import { planField } from '../js/fielding.js';
import { playHit } from '../js/hit_play.js';
import { askHome } from '../js/home_play.js';
import { protestLine, protestOf } from '../js/protest.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { createTacticPlay } from '../js/home_order.js';
import { createRoyalMatchState } from '../js/royal_match.js';
import { crowdOf } from '../js/match_cues.js';

const POSITIONS = ['投', '捕', '内', '内', '内', '内', '外', '外', '外'];
const nine = (stats = {}) => POSITIONS.map((pos, i) => ({ id: `m${i}`, name: `隊員${i}`, pos, arm: 50, defense: 50, ...stats }));
const TOP = { half: 'top', inningNum: 3, outs: 0, score: { team: 0, enemy: 0 }, enemyTeam: '第三歩兵大隊' };
const always = (value) => () => value;
const dice = (value) => Array(4).fill(value);
const SINGLE = { kind: 'single', next: [true, false, false], speed: 60, fielders: nine(), batterName: '韋駄天' };
// 本塁打・長打・三塁打にしない乱数のあと、残りは rest
const hitBy = (m, over = {}, rest = 0.5) => playHit(m, {
  bases: [false, false, false], names: [null, null, null], odds: { double: 0, triple: 1, score: 0 }, homerRate: 0, fielders: nine(), speed: 60, runSpeed: 50, batterName: '韋駄天', ids: ['m0'], shift: 'normal', advances: false, ...over,
}, always(rest));

test('足が速いほど間に合い、肩と守備の良い外野手ほど刺される', () => {
  const rate = (speed, arm, defense) => extraRate(2, { speed, guard: { arm, defense }, depth: 0.5 });
  assert.ok(rate(80, 50, 50) > rate(40, 50, 50));
  assert.ok(rate(50, 80, 50) < rate(50, 40, 50));
  assert.ok(rate(50, 50, 80) < rate(50, 50, 40));
  for (const one of [rate(99, 1, 1), rate(1, 99, 99)]) assert.ok(one > 0 && one < 1);
});

test('先の塁が空いているときだけ、きかれる。きくのは、きわどいときだけ', () => {
  const asked = (over) => tryExtra(TOP, { ...SINGLE, ...over }, dice(0.5));
  assert.equal(asked().home.isAsked, true);
  assert.equal(asked().home.kind, 'second');
  assert.equal(asked({ kind: 'double', next: [false, true, false] }).home.kind, 'third');
  assert.equal(asked({ next: [true, true, false] }), null, '一塁の走者が二塁にいる');
  assert.equal(asked({ kind: 'triple', next: [false, false, true] }), null);
  assert.equal(asked({ speed: 1, fielders: nine({ arm: 99, defense: 99 }) }), null, '見こみがなければ、きかない');
});

test('答えると走る。きいたときの外野手と割合は、答えたあとも同じ', () => {
  const before = hitBy(TOP);
  assert.equal(before.kind, 'single');
  assert.equal(before.home.isAsked, true);
  const safe = hitBy({ ...TOP, homeChoice: true });
  assert.equal(safe.kind, 'double');
  assert.equal(safe.runners, '2塁');
  assert.deepEqual([safe.home.guard, safe.home.rate], [before.home.guard, before.home.rate]);
  const stay = hitBy({ ...TOP, homeChoice: false });
  assert.deepEqual([stay.kind, stay.runners, stay.home.isShown], ['single', '1塁', false]);
});

test('刺されると、1死ふえて塁が空く。かえった点は、なくならない', () => {
  const play = hitBy({ ...TOP, homeChoice: true }, { bases: [false, false, true], names: [null, null, '甲'], speed: 35 }, 0.68);
  assert.deepEqual([play.kind, play.label, play.outs, play.runs, play.runners], ['single', EXTRA_OUT[2], 1, 1, 'なし']);
  assert.match(play.text, /二塁憤死/);
});

test('本塁へ走るかの答えを、打者の走りに使わない', () => {
  const late = { ...TOP, inningNum: 9 };
  const over = { bases: [false, true, false], names: [null, '甲', null], runSpeed: 50 };
  const stay = hitBy({ ...late, homeChoice: false }, over, 0.4);
  assert.equal(stay.home.guard, undefined);
  assert.equal(stay.extra, undefined);
});

test('敵は、見こみがあれば自分から走る。敵の外野手には、個人差がある', () => {
  const foe = tryExtra({ ...TOP, half: 'bottom' }, { ...SINGLE, speed: 70 }, dice(0.3));
  assert.ok(foe.isGoing && !foe.home.isAsked && foe.home.isShown);
  const names = ['鬼塚', '氷室', '権藤', '久我', '早乙女'];
  const arms = names.map((name) => outfielderOf(nine().map((one) => ({ ...one, name })), '中', true).arm);
  assert.ok(new Set(arms).size > 2);
  assert.ok(arms.every((arm) => Math.abs(arm - 50) <= 16));
  assert.equal(outfielderOf(nine(), '中', false).arm, 50, '自軍は、本人の数字のまま');
});

test('三塁で刺されると、抗議の言葉も三塁になる', () => {
  const home = { isShown: true, isSafe: false, name: '韋駄天', place: '三塁' };
  assert.match(protestLine(protestOf({}, { play: { isOwnBatting: true, home } })), /三塁でアウト/);
  assert.match(protestLine(protestOf({}, { play: { isOwnBatting: true, home: { ...home, place: undefined } } })), /本塁でアウト/);
});

test('映像は、きいた外野手が追う。勝負の大写しは、きく時刻より後', () => {
  const field = { shift: 'normal', tendency: 'spray', trajectory: 2, before: [false, false, false], outsBefore: 0, isLeft: false, park: TOP.enemyTeam, outAt: null, roll: [0.3, 0.4, 0.6] };
  for (const at of ['左', '中', '右']) for (const isSafe of [true, false]) for (const [from, base, big] of [['single', 2, 'double'], ['double', 3, 'triple']]) {
    const plan = (isGoing) => planField({
      kind: isGoing && isSafe ? big : from, label: isGoing && !isSafe ? EXTRA_OUT[base] : '', runs: 0, isOwnBatting: true,
      field: { ...field, outs: Number(isGoing && !isSafe), after: [1, 2, 3].map((n) => n === (isGoing ? (isSafe ? base : 0) : base - 1)), extra: { from, base, isGoing, isSafe, at }, home: { isShown: isGoing, isSafe, isGoing, from: 0 } },
    });
    const [asking, going] = [plan(false), plan(true)];
    assert.equal(asking.homeAskMs, going.homeAskMs);
    assert.deepEqual(asking.ball[0], going.ball[0], '打球は、答える前と同じ');
    assert.ok(going.clashMs > 0 && going.clashMs < going.endMs);
    assert.ok(going.homeAskMs < going.clashMs, `${at}${from}`);
  }
});

test('きく画面に、外野手の名前・肩・守備が出る。歓声は、勝負の中で上がる', () => {
  let html = '';
  const layer = { set innerHTML(text) { html = text; }, get innerHTML() { return html; }, querySelector: () => ({}), querySelectorAll: () => [], remove() {} };
  const scene = { ownerDocument: { createElement: () => layer }, append() {} };
  askHome({ querySelector: () => scene }, { name: '韋駄天', rate: 0.6, kind: 'second', guard: { name: '<鬼塚>', at: '中', arm: 82, defense: 45 } }, () => {});
  for (const word of ['中堅', '&lt;鬼塚&gt;', 'rank-A', 'rank-E', '二塁へ！', '止まれ', '六割']) assert.ok(html.includes(word), word);
  assert.equal(crowdOf({ kind: 'double', isOwnBatting: true, home: { isShown: true } }), null);
});

test('本当の試合で、きかれてから答えると、同じ打席・同じ打球の続きになる', () => {
  let asked = 0;
  for (let i = 0; i < 3000 && asked < 12; i++) {
    const state = ensureNineMembers({ week: 40, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
    const m = createRoyalMatchState(state);
    state.royalMatch = Object.assign(m, { half: 'top', inning: '4回表', inningNum: 4, outs: 0, score: { team: 2, enemy: 2 }, runners: 'なし', runnerNames: [null, null, null], needsIntervention: true });
    let preview = null;
    const player = createTacticPlay({ getState: () => state, ask: (play) => { preview = play; } });
    const before = JSON.stringify(m);
    if (player.start({ tacticId: 'swing' })) continue;
    asked += 1;
    assert.equal(JSON.stringify(m), before, '答えるまで、試合は進まない');
    const isGoing = asked % 2 === 0;
    const play = player.answer(isGoing);
    assert.deepEqual([play.field.roll, play.home.guard, play.home.isGoing, play.field.extra.from], [preview.field.roll, preview.home.guard, isGoing, preview.kind]);
    const [a, b] = [planField(preview), planField(play)];
    assert.deepEqual([a.ball[0], a.homeAskMs], [b.ball[0], b.homeAskMs]);
    assert.equal(m.homeChoice, undefined);
  }
  assert.ok(asked >= 6, `${asked}回`);
});
