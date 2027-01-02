import assert from 'node:assert/strict';
import test from 'node:test';
import { aimOf } from '../js/batted_spots.js';
import { playHit } from '../js/hit_play.js';
import { fieldPose, planField } from '../js/fielding.js';
import { composeField } from '../js/fielding_view.js';
import { metersOf } from '../js/homer_far.js';
import { fenceY, FIRST, highAt, MAST_AT, PARK_TEAMS, parkOdds, rollGround, rollOffWall, traitsOf, wallAt } from '../js/park_traits.js';
import { createRng } from '../js/rng.js';
import { SHIFTS } from '../js/shift.js';
import { ICES } from '../js/snow_ground.js';
import { renderParkCard } from '../js/ui_park.js';
import { renderForecast } from '../js/ui_weather.js';
import { rollWall } from '../js/wall_catch.js';
import { composeWall } from '../js/wall_view.js';

const { next } = createRng(31);
const planOf = (kind, park, over = {}) => planField({
  kind, runs: kind === 'homerun' ? 1 : 0, label: over.label ?? '',
  field: { park, shift: 'normal', tendency: 'normal', trajectory: 2, before: [false, false, false], after: [kind === 'single', kind === 'double', false], outsBefore: 0, outs: Number(kind === 'out'), outAt: null, roll: [next(), next(), next()], ...over },
});

test('球場ごとに柵の形が違う。決まりのない相手は、ふつうの柵', () => {
  assert.ok(fenceY('第二遊撃隊', 56) > fenceY('近衛独立隊', 56) + 8, 'ヤシの球場はせまい');
  assert.ok(fenceY('鉄甲連隊', 85) > fenceY('鉄甲連隊', 27) + 6 && highAt('鉄甲連隊', 85) > highAt('鉄甲連隊', 27) * 2, '密林は、右翼だけ近くて高い');
  assert.deepEqual([wallAt('鉄甲連隊', 85), wallAt('鉄甲連隊', 27), wallAt('北嶺守備隊', 56), wallAt('第二遊撃隊', 56)], ['iron', 'plank', 'snow', 'sandbag']);
  assert.ok(fenceY('黒鉄大隊', 27) > fenceY('黒鉄大隊', 85) + 5);
  assert.deepEqual([fenceY('知らない隊', 56), rollOffWall('知らない隊', () => 0), rollGround('知らない隊', 0, () => 0)], [-4, null, null]);
});

test('どの球場でも、本塁打は柵の向こう、ほかの球と人は柵の手前', () => {
  for (const park of PARK_TEAMS) for (const shift of Object.keys(SHIFTS)) for (const kind of ['single', 'double', 'homerun', 'out']) for (let i = 0; i < 12; i++) {
    const plan = planOf(kind, park, { shift, ...(kind === 'double' && i % 2 ? { offWall: i % 3 } : {}) });
    const [x, y] = plan.ball[0].to;
    if (kind === 'homerun') assert.ok(y < fenceY(park, x), `${park} ${x} ${y}`);
    for (const ms of [0, plan.resultMs, plan.endMs]) for (const { at } of fieldPose(plan, ms).people) assert.ok(at[1] >= fenceY(park, at[0]) - 0.01, `${park} ${shift} ${kind} ${at}`);
    assert.ok(plan.endMs < 6200, `${park} ${kind} ${plan.endMs}`);
  }
});

test('飛ぶ向きで、本塁打の出やすさが変わる', () => {
  const homer = (team, tendency, isLeft) => parkOdds({ homer: 1, double: 1 }, team, { tendency, isLeft }).homer;
  assert.ok(homer('鉄甲連隊', 'pull', true) < homer('鉄甲連隊', 'pull', false) - 0.2, '右翼の壁は、左打ちにつらい');
  assert.ok(homer('黒鉄大隊', 'pull', false) > homer('黒鉄大隊', 'pull', true) + 0.1);
  assert.ok(homer('帝国選抜隊') < 0.6 && homer('第二遊撃隊') > 1.2);
  assert.deepEqual(parkOdds({ homer: 1, double: 0.3, dp: 0.1 }, '知らない隊', {}), { homer: 1, double: 0.3, dp: 0.1, triple: 1 });
});

test('柵に当たった球は、鉄なら跳ね返り、雪ならうまる。穴の球は、途中ではねる', () => {
  const rest = (plan) => plan.ball[1].to;
  const iron = planOf('double', '鉄甲連隊', { offWall: 2 });
  assert.ok(iron.ball[0].to[0] > 66 && rest(iron)[1] > iron.ball[0].to[1] + 4, '跳ね返る');
  const snow = planOf('double', '北嶺守備隊', { offWall: 1 });
  assert.deepEqual(rest(snow), snow.ball[0].to);
  const hole = planOf('single', '黒鉄大隊', { ground: 'hole' });
  assert.ok(hole.ball[0].isGround && hole.ball[1].arc > 10 && Math.abs(aimOf(hole)) <= 1);
  assert.equal(planOf('single', '鉄甲連隊', { label: '内野安打' }).ball[0].isGround, true);
});

test('雪にうまった球は、打者も走者も、ちょうど2つ進む。三塁打にはならない', () => {
  const hit = (bases) => playHit({ half: 'top', outs: 0, inningNum: 5, enemyTeam: '北嶺守備隊', score: { team: 0, enemy: 0 } }, { bases, names: bases.map((is, i) => (is ? ['甲', '乙', '丙'][i] : null)), odds: { double: 1, score: 0.5, triple: 99 }, homerRate: 0, fielders: [], speed: 99, runSpeed: 99, batterName: '丁', ids: [], shift: 'normal' }, next);
  let stuck = 0;
  for (let i = 0; i < 200; i++) {
    const [first, loaded] = [hit([true, false, false]), hit([true, true, true])];
    if (first.offWall !== null) {
      stuck += 1;
      assert.deepEqual([first.kind, first.label, first.runs, first.runners], ['double', '規定二塁打', 0, '2・3塁']);
    } else assert.equal(first.kind, 'triple');
    if (loaded.offWall !== null) assert.deepEqual([loaded.runs, loaded.runners], [2, '2・3塁']);
  }
  assert.ok(stuck > 60);
});

test('雪の球場は、失策が増え、ゴロが速く、白い球を見失う', () => {
  const { ice, lost, error } = traitsOf('北嶺守備隊');
  assert.ok(error > 1);
  assert.deepEqual([rollGround('北嶺守備隊', 0, () => 0).look, rollGround('北嶺守備隊', 0, () => ice + lost / 2).look, rollGround('北嶺守備隊', 0, () => ice + lost)], ['ice', 'lost', null]);
  const fast = planOf('single', '北嶺守備隊', { ground: 'ice' });
  assert.ok(fast.ball[0].isGround && fast.ball[0].t1 < 600);
  const lostBall = planOf('single', '北嶺守備隊', { ground: 'lost' });
  assert.ok(lostBall.ball[0].arc > 30 && lostBall.marks.some(({ isMiss }) => isMiss));
});

test('地面と柵のくじ。高い壁には、跳びつかない', () => {
  assert.equal(rollGround('鉄甲連隊', 0, () => 0).gloss, 'ぬかるみで止まる');
  assert.equal(rollGround('黒鉄大隊', 0, () => 0).look, 'hole');
  assert.equal(rollGround('黒鉄大隊', 1, () => 0).label, '内野安打');
  assert.equal(rollGround('近衛独立隊', 0, () => 0), null);
  const nine = ['左', '中', '右'].map((name) => ({ name, pos: '外', defense: 50 }));
  for (let i = 0; i < 300; i++) assert.notEqual(rollWall(nine, traitsOf('鉄甲連隊'), next)?.at, '右');
});

test('試合前の画面に、形と特徴が出る。どの球場も描ける', () => {
  for (const park of PARK_TEAMS) {
    assert.match(renderForecast({ sky: 'clear', from: 0, speed: 3, facing: 0, park }), new RegExp(traitsOf(park).name));
    assert.match(renderParkCard(park), /<svg/);
    assert.equal(composeField({ plan: planOf('double', park), ms: 500, isOwnBatting: true }, 290, park).data.length, 290 * 200 * 4);
    assert.equal(composeWall({ result: 'catch', at: '左', look: 'saeki', enemyTeam: park }, 1300, 230).data.length, 230 * 200 * 4);
  }
  assert.equal(renderParkCard('知らない隊'), '');
});

test('雪の球場は、内野にもうっすら雪が積もる。外野よりは少なく、白線と塁のまわりは土が見える', () => {
  const { w, data } = composeField({ plan: planOf('double', '北嶺守備隊'), ms: 0, isOwnBatting: true }, 290, '北嶺守備隊');
  const isSnowAt = ([x, y]) => { // 雪は青が強く、土は赤が強い
    const at = (Math.round(67 + (y + 5) * 1.36) * w + Math.round(w / 2 + (x - 56) * (w / 118))) * 4;
    return data[at + 2] >= data[at];
  };
  const shareOf = (left, right, top, bottom) => {
    let [snowy, all] = [0, 0];
    for (let x = left; x < right; x++) for (let y = top; y < bottom; y++) { all += 1; snowy += isSnowAt([x, y]); }
    return snowy / all;
  };
  const [infield, outfield] = [shareOf(26, 48, 70, 86), shareOf(35, 78, 3, 24)];
  assert.ok(infield > 0.1 && infield < 0.6 && outfield > infield + 0.3, `${infield} ${outfield}`);
  assert.ok([[69, 50], [43, 50], [70, 71], [42, 71]].every((at) => !isSnowAt(at)), '走る道');
});

test('滑リ球のゴロは、どの布陣でも、内野の氷の上を通る', () => {
  for (const shift of Object.keys(SHIFTS)) for (let i = 0; i < 30; i++) {
    const { to } = planOf('single', '北嶺守備隊', { ground: 'ice', shift }).ball[0];
    const near = Math.min(...ICES.slice(0, 3).map(([x, y]) => Math.abs((to[0] - 56) * (y - 87) - (to[1] - 87) * (x - 56)) / Math.hypot(to[0] - 56, to[1] - 87)));
    assert.ok(near < 4, `${shift} ${near}`);
  }
});

test('甲板の球場は、本塁打が海へ落ち、飛距離は伸びすぎない。帆柱に当たった球は、手前へ跳ね返る', () => {
  const deck = '海王団';
  for (let i = 0; i < 40; i++) {
    const plan = planOf('homerun', deck);
    assert.deepEqual(plan.splash.at, plan.ball[0].to);
    assert.ok(plan.splash.at[1] < fenceY(deck, plan.splash.at[0]) - 15 && plan.splash.at[0] > -3 && plan.splash.at[0] < 115, String(plan.splash.at));
    const [x, y] = plan.splash.at.map(Math.round);
    const far = metersOf({ kind: 'homerun', runs: 1, field: { park: deck, shift: 'normal', tendency: 'normal', trajectory: 2, before: [false, false, false], after: [false, false, false], outsBefore: 0, outs: 0, outAt: null, roll: [next(), next(), next()] } });
    assert.ok(far >= 98 && far < 150, `${far} ${x} ${y}`);
  }
  assert.equal(planOf('homerun', '第二遊撃隊').splash, null);
  const mast = planOf('double', deck, { offWall: 1 });
  assert.deepEqual(mast.ball[0].to, MAST_AT);
  assert.ok(MAST_AT[1] > fenceY(deck, MAST_AT[0]) && mast.ball[1].to[1] > MAST_AT[1] + 6);
});

test('甲板の球場は、船の揺れで、ゴロが途中から曲がって安打になる', () => {
  assert.equal(rollGround('海王団', 0, () => 0).look, 'sway');
  assert.equal(rollGround('海王団', 0, () => traitsOf('海王団').sway), null);
  const [first, second] = planOf('single', '海王団', { ground: 'sway' }).ball;
  assert.ok(first.isGround && second.isGround && first.t1 === second.t0);
  const angle = ({ from, to }) => Math.atan2(to[0] - from[0], from[1] - to[1]);
  assert.ok(Math.abs(angle(first) - angle(second)) > 0.2);
  for (let i = 0; i < 40; i++) { // 内野手の正面へ転がり、目の前で曲がる
    const { quirk, missMs, ball } = planOf('single', '海王団', { ground: 'sway' });
    assert.ok(['一', '二', '三', '遊'].includes(quirk.by) && missMs === quirk.atMs);
    assert.deepEqual(ball[0].to, quirk.at);
    assert.equal(Math.sign(angle(ball[1]) - angle(ball[0])), quirk.side);
  }
});

test('地面のくせで打球が変わる場面は、上からの画面の動きに合わせて決まる', () => {
  const cases = [['黒鉄大隊', { ground: 'hole' }, 'hop'], ['北嶺守備隊', { ground: 'ice' }, 'slip'], ['北嶺守備隊', { ground: 'lost' }, 'lost'], ['第二遊撃隊', { ground: 'dust' }, 'lost'], ['鉄甲連隊', { ground: 'mud', label: '内野安打' }, 'stuck']];
  for (const [park, more, kind] of cases) for (let i = 0; i < 40; i++) {
    const plan = planOf('single', park, more);
    const { quirk, ball, fielders, missMs } = plan;
    assert.equal(quirk.kind, kind);
    assert.ok(fielders[quirk.by] && missMs === quirk.atMs && missMs > 0 && missMs < plan.resultMs, kind);
    if (kind === 'hop') assert.equal(Math.sign(ball[1].to[0] - quirk.at[0]), quirk.side); // はねて、それる向き
    if (kind === 'stuck') assert.ok(ball[1].from === quirk.at && ball[1].to === quirk.at); // 野手が来るまで、動かない
  }
  let crashed = 0;
  for (let i = 0; i < 200; i++) crashed += planOf('double', '第二遊撃隊').quirk?.kind === 'crash';
  assert.ok(crashed > 20 && crashed < 180, `${crashed}`);
  for (let i = 0; i < 60; i++) assert.equal(planOf('double', '近衛独立隊').quirk, null); // よく手入れされた球場では、何も起きない
});

test('映像が出る打席では、球場のくせを1度見るまで起きやすい。くせのない球場と、雪の壁は変わらない', () => {
  for (const [team, id] of [['鉄甲連隊', 'mud'], ['黒鉄大隊', 'hole'], ['海王団', 'sway'], ['北嶺守備隊', 'ice']]) {
    const roll = () => (traitsOf(team)[id] + traitsOf(team).lost + FIRST[id]) / 2;
    assert.ok(FIRST[id] > traitsOf(team)[id]);
    assert.notEqual(rollGround(team, 0, roll)?.look, id);
    assert.equal(rollGround(team, 0, roll, false, true).look, id);
  }
  const wall = (team, isFirst) => { let n = 0; return rollOffWall(team, () => [0.45, 0][n++], isFirst); };
  for (const team of ['鉄甲連隊', '海王団', '黒鉄大隊']) assert.deepEqual([wall(team, false), wall(team, true) !== null], [null, true]);
  assert.equal(wall('近衛独立隊', true), null);
  assert.equal(rollOffWall('北嶺守備隊', () => 0.6, true), null);
});
