import assert from 'node:assert/strict';
import test from 'node:test';
import { planField } from '../js/fielding.js';
import { rollOut } from '../js/out_play.js';
import { CHOICE_LABEL, CUT_LABEL, flyRate, groundRate, isAskedThrow, playFly, playGrounder, playLateSecond, SAC_LABEL } from '../js/third_runner.js';

const nine = (arm) => ['投', '捕', '一', '二', '三', '遊', '外', '外', '外'].map((pos, i) => ({ name: `選手${i}`, pos, arm, defense: 50 }));
const names = ['一番', '二番', '三番'];
const scene = (third) => ({ names, fielders: nine(50), third: { speed: 50, isLate: false, asksRun: false, asksThrow: false, ...third } });
const rolls = (...list) => () => (list.length ? list.shift() : 0.5);
const FIELD = { shift: 'normal', tendency: 'normal', trajectory: 2, isLeft: false, park: '第二遊撃隊', roll: [0.4, 0.5, 0.5], outsBefore: 0 };
const fieldOf = (before, out) => ({ ...FIELD, before, after: out.bases.map(Boolean), outs: out.outs, outAt: out.outAt ?? null, ...out.field, ...(out.home ? { home: out.home } : {}) });

test('足が速いほど、フライが深いほど返りやすく、肩が強いほど返りにくい', () => {
  const at = (speed, arm, depth) => flyRate({ speed, fielders: nine(arm), depth });
  assert.ok(at(80, 50, 0.5) > at(40, 50, 0.5));
  assert.ok(at(50, 50, 0.9) > at(50, 50, 0.1));
  assert.ok(at(50, 80, 0.5) < at(50, 30, 0.5));
  assert.ok(groundRate({ speed: 80, fielders: nine(50), depth: 0.5 }) > groundRate({ speed: 40, fielders: nine(50), depth: 0.5 }));
});

test('外野フライは、返れば1点、刺されれば2死、止まれば走者が残る', () => {
  const bases = [true, false, true];
  const safe = playFly(bases, 0, scene({ choice: true }), rolls(0.5, 0));
  assert.deepEqual([safe.label, safe.runs, safe.outs, safe.bases], [SAC_LABEL, 1, 1, [true, false, false]]);
  const cut = playFly(bases, 0, scene({ choice: true }), rolls(0.5, 0.99));
  assert.deepEqual([cut.label, cut.runs, cut.outs, cut.outAt], [CUT_LABEL, 0, 2, 2]);
  const stay = playFly(bases, 0, scene({ choice: false }), rolls(0.5, 0));
  assert.deepEqual([stay.label, stay.runs, stay.outs, stay.bases], ['', 0, 1, [true, false, true]]);
});

test('内野ゴロは、本塁へ投げて間に合わなければ、だれもアウトにならない', () => {
  const bases = [true, false, true];
  const late = playGrounder(bases, scene({ choice: true }), rolls(0.5, 0));
  assert.deepEqual([late.label, late.runs, late.outs, late.bases], [CHOICE_LABEL, 1, 0, [true, true, false]]);
  const cut = playGrounder(bases, scene({ choice: true }), rolls(0.5, 0.99));
  assert.deepEqual([cut.label, cut.runs, cut.outs, cut.bases], [CUT_LABEL, 0, 1, [true, true, false]]);
  const first = playGrounder(bases, scene({ choice: false }), rolls(0.5, 0));
  assert.deepEqual([first.runs, first.outs, first.bases], [1, 1, [false, true, false]]);
});

test('選んでも選ばなくても、使う乱数の数は同じ（きく前と後で、同じ打球になる）', () => {
  for (const play of [(third, random) => playFly([false, false, true], 1, scene(third), random), (third, random) => playGrounder([false, false, true], scene(third), random)]) {
    const counts = [undefined, true, false].map((choice) => { let n = 0; play({ choice }, () => { n += 1; return 0.5; }); return n; });
    assert.equal(new Set(counts).size, 1);
  }
});

test('映像は、どの結果でも最後まで作れ、選ぶ時刻は結果より前になる', () => {
  const cases = [
    [[true, false, true], playFly([true, false, true], 0, scene({ choice: true }), rolls(0.5, 0))],
    [[true, false, true], playFly([true, false, true], 0, scene({ choice: true }), rolls(0.2, 0.99))],
    [[false, true, true], playFly([false, true, true], 0, scene({ choice: false }), rolls(0.1, 0))],
    [[false, false, true], playGrounder([false, false, true], scene({ choice: true }), rolls(0.5, 0))],
    [[true, true, true], playGrounder([true, true, true], scene({ choice: true }), rolls(0.5, 0.99))],
    [[true, false, true], playGrounder([true, false, true], scene({ choice: false }), rolls(0.5, 0))],
    [[true, false, false], playLateSecond([true, false, false])],
  ];
  for (const [before, out] of cases) for (const roll of [[0.1, 0.1, 0.1], [0.5, 0.5, 0.5], [0.95, 0.95, 0.95]]) {
    const plan = planField({ kind: 'out', label: out.label, runs: out.runs, field: { ...fieldOf(before, out), roll } });
    assert.ok(plan.homeAskMs < plan.resultMs);
    assert.ok(Number.isFinite(plan.endMs));
    assert.ok(plan.runners.every(({ startMs, endMs }) => Number.isFinite(startMs) && endMs >= startMs));
    if (out.home?.isShown) assert.ok(plan.clashMs > 0);
    assert.equal(plan.marks.filter(({ isOut }) => isOut).length, out.outs);
  }
});

test('3塁の走者の材料がなければ、これまでどおりの凡退になる', () => {
  const out = rollOut([false, false, true], 0, { dp: 0, sac: 1 }, { names, fielders: nine(50) }, rolls(0.1));
  assert.deepEqual([out.label, out.runs, out.home], [SAC_LABEL, 1, undefined]);
});

test('守りで選ぶのは、7回からの接戦か、主人公が投げているとき', () => {
  const m = { half: 'bottom', inningNum: 8, score: { team: 2, enemy: 1 } };
  assert.equal(isAskedThrow(m, 'x'), true);
  assert.equal(isAskedThrow({ ...m, inningNum: 3 }, 'x'), false);
  assert.equal(isAskedThrow({ ...m, inningNum: 3 }, 'hero'), true);
  assert.equal(isAskedThrow({ ...m, half: 'top' }, 'hero'), false);
});
