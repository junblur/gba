import assert from 'node:assert/strict';
import test from 'node:test';
import { composeDouble, doubleBase, doubleMs, HOME_PIVOT_MS } from '../js/dp_view.js';
import { withHands } from '../js/fielder_hands.js';
import { fieldPose, planField } from '../js/fielding.js';
import { fenceFar } from '../js/batted_spots.js';
import { measureHomer, metersOf, metersText } from '../js/homer_far.js';
import { createPlayTimeline } from '../js/match_scene.js';
import { canCallInfieldFly, FOUL, HOME_DOUBLE, INFIELD_FLY, OUTS, rollOut, TRIPLE } from '../js/out_play.js';
import { totalOf } from '../js/player_record.js';

const NINE = ['投', '捕', '一', '二', '三', '遊', '外', '外', '外'].map((pos) => ({ pos, name: `${pos}の人`, id: pos }));
const SCENE = { names: ['甲', '乙', '丙'], shift: 'normal', fielders: NINE, tendency: 'normal' };
const [NONE, DP] = [{ dp: 0, sac: 0 }, { dp: 1, sac: 0 }];
const rolls = (...list) => () => list.shift() ?? 0.99;
const FIRST_SECOND = [true, true, false];
const FULL = [true, true, true];
const playOf = (out, before, over = {}) => ({
  kind: 'out', label: out.label, runs: out.runs, isOwnBatting: false, batterName: '打', pitches: [], ...(out.wall ? { wall: out.wall } : {}),
  field: { park: '第二遊撃隊', shift: 'normal', tendency: 'normal', trajectory: 2, before, after: out.bases, outsBefore: 0, outs: out.outs, outAt: out.outAt ?? null, isLeft: false, roll: [0.5, 0.4, 0.6], ...out.field, ...over },
});

test('内野飛球の条件: 無死か1死で、走者が一・二塁か満塁のときだけ', () => {
  for (const outs of [0, 1]) for (const bases of [FIRST_SECOND, FULL]) assert.equal(canCallInfieldFly(bases, outs), true);
  assert.equal(canCallInfieldFly(FULL, 2), false);
  for (const bases of [[true, false, false], [false, true, true], [true, false, true], [false, false, false]]) assert.equal(canCallInfieldFly(bases, 0), false);
});

test('内野飛球: 落としても落とさなくても、打者だけがアウトで、走者は動かない', () => {
  for (const drop of [0, 0.99]) {
    const out = rollOut(FULL, 1, { ...NONE }, SCENE, rolls(0.99, 0.99, 0.99, 0.99, 0, drop));
    assert.deepEqual([out.label, out.outs, out.runs, out.bases, out.field.infieldFly.isDropped], [INFIELD_FLY, 1, 0, FULL, drop === 0]);
    const plan = planField(playOf(out, FULL));
    const batter = plan.runners.find(({ from }) => from === 0);
    assert.ok(batter.outMs === plan.callMs && plan.callMs < plan.ball[0].t1, '捕るより前に、宣告でアウトになる');
    assert.ok(plan.runners.filter(({ from }) => from > 0).every(({ from, to, outMs }) => from === to && outMs === undefined));
    assert.equal(plan.marks.some(({ isMiss }) => isMiss), drop === 0);
  }
});

test('邪飛: 線の外で捕る。塀ぎわの大写しは、一塁手と三塁手だけ', () => {
  for (const [roll, at] of [[0.1, '捕'], [0.5, '一'], [0.9, '三']]) for (const wall of [0, 0.99]) {
    const out = rollOut([false, false, false], 2, NONE, SCENE, rolls(0, roll, wall));
    assert.deepEqual([out.label, out.outs, out.field.foul.at, Boolean(out.wall)], [FOUL, 1, at, wall === 0 && at !== '捕']);
    assert.match(out.text, new RegExp(`${at}の人`));
    for (const r3 of [0, 0.5, 0.99]) for (const r2 of [0.1, 0.9]) {
      const { ball: [{ to: [x, y] }] } = planField(playOf(out, [false, false, false], { roll: [0.5, r2, r3] }));
      assert.ok(Math.abs(x - 56) > 87 - y, `${at} ${x},${y} は、線の外`);
    }
    const line = createPlayTimeline(playOf(out, [false, false, false]));
    assert.equal(line.clashAtMs !== null, Boolean(out.wall));
  }
});

test('本塁併殺: 満塁で、3塁の走者と打者がアウト。残りの走者は1つ進み、点は入らない', () => {
  const out = rollOut(FULL, 1, DP, SCENE, rolls(0, 0));
  assert.deepEqual([out.label, out.outs, out.runs, out.bases, out.names], [HOME_DOUBLE, 2, 0, [false, true, true], ['甲', '乙', null]]);
  const play = withHands(playOf(out, FULL), NINE, () => ({ look: null, rivalFace: 0 }));
  const { pivot, marks } = planField(play);
  assert.ok(pivot.isHome && pivot.at === '捕');
  assert.deepEqual(marks.map(({ isOut }) => isOut), [true, true]);
  const line = createPlayTimeline(play);
  assert.equal(line.clashEndMs - line.clashAtMs, HOME_PIVOT_MS);
  assert.ok(line.poseAt(line.clashAtMs + 50).double.isHome && line.poseAt(line.clashEndMs + 5).field && line.resultMs > line.clashEndMs);
  assert.equal(composeDouble({ ...pivot, cast: play.cast, enemyTeam: '第二遊撃隊' }, 600, 230).data.length, 230 * 200 * 4);
});

test('三重殺: 無死で一・二塁が埋まったときだけ。三塁・二塁・一塁の順にとる', () => {
  const out = rollOut(FIRST_SECOND, 0, DP, SCENE, rolls(0, 0));
  assert.deepEqual([out.label, out.outs, out.runs, out.bases], [TRIPLE, 3, 0, [false, false, false]]);
  assert.notEqual(rollOut(FIRST_SECOND, 1, DP, SCENE, rolls(0, 0)).label, TRIPLE);
  const { marks, runners } = planField(playOf(out, FIRST_SECOND));
  assert.deepEqual(marks.map(({ at }) => at), [[30, 61], [56, 37], [82, 61]]);
  assert.ok(marks[0].atMs < marks[1].atMs && marks[1].atMs < marks[2].atMs && runners.every(({ isOut }) => isOut));
  assert.ok(OUTS.triple <= 0.2, 'めったに出ない');
});

test('どの場面も、最後まで位置が決まる', () => {
  const list = [[rollOut(FULL, 0, DP, SCENE, rolls(0, 0.99, 0)), FULL], [rollOut(FIRST_SECOND, 0, DP, SCENE, rolls(0, 0)), FIRST_SECOND], [rollOut(FULL, 1, NONE, SCENE, rolls(0.99, 0.99, 0.99, 0.99, 0, 0)), FULL]];
  for (const [out, before] of list) for (let i = 0; i < 30; i++) {
    const plan = planField(playOf(out, before, { roll: [0.5, (i * 0.37) % 1, (i * 0.61) % 1] }));
    for (let ms = 0; ms < plan.endMs; ms += 90) {
      const { people, ball } = fieldPose(plan, ms);
      assert.ok(people.every(({ at }) => at.every(Number.isFinite)) && ball.at.every(Number.isFinite));
    }
  }
});

test('大写しの札は、いま見せている塁の名前になる。三重殺の3つ目は一塁', () => {
  assert.equal(doubleBase({ isHome: true }, 500), '本塁');
  assert.deepEqual([doubleBase({}, 100), doubleBase({}, doubleMs(false) - 100)], ['二塁', '一塁']);
});

const homer = (r3, over = {}) => ({ kind: 'homerun', runs: 1, isOwnBatting: true, field: { park: '第二遊撃隊', shift: 'normal', tendency: 'normal', before: [], after: [], outsBefore: 0, outs: 0, outAt: null, roll: [0.5, 0.5, r3] }, ...over });

test('飛距離: 柵より遠く、会心と打力でのびる。本塁打でなければ出ない', () => {
  for (let i = 0; i < 40; i++) {
    const far = metersOf(homer(i / 40));
    assert.ok(Number.isInteger(far) && far >= 99 && far <= 150, `${far}`);
    assert.ok(metersOf(homer(i / 40), 90) >= far && metersOf(homer(i / 40, { isPerfect: true })) >= far);
  }
  assert.equal(metersOf({ ...homer(0.5), kind: 'double' }), null);
  assert.ok(fenceFar(0, '第二遊撃隊') > 40);
  assert.equal(metersText(128), '一二八');
});

test('自己最長: 記録があって、それを越えたときだけ知らせる。成績に残る', () => {
  const m = { box: { batting: {}, pitching: {} } };
  const batter = { name: '前田', record: { games: 1 } };
  const first = measureHomer(m, homer(0.5), { batter, power: 50 });
  assert.deepEqual([first.isFarthest, m.box.far.前田], [false, first.meters]);
  const next = measureHomer(m, homer(0.5), { batter, power: 90 });
  assert.equal(next.isFarthest, next.meters > first.meters);
  assert.equal(totalOf(batter, m.box).far, next.meters);
  assert.equal('far' in totalOf({ name: '乙' }, m.box), false);
  assert.equal(measureHomer(m, homer(0.5, { isOwnBatting: false }), { batter: null, power: 50 }).isFarthest, undefined);
});
