import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';
import { runRate, playHit, RUNNING_LABEL } from '../js/hit_play.js';
import { parkOf as sceneOf } from '../js/ballparks.js';
import { planField } from '../js/fielding.js';
import { composeField } from '../js/fielding_view.js';
import { clearFoe, readyFoe } from '../js/gauntlet_foe.js';
import { newRun, prepareRun, startRun, takeOffer } from '../js/gauntlet.js';
import { draftPool, SLOTS } from '../js/draft_pool.js';
import { metersOf } from '../js/homer_far.js';
import { insideFence, isOnOpenField, OPEN, setOpenField, traitsOf } from '../js/park_traits.js';
import { renderGauntletScreen } from '../js/ui_gauntlet.js';
import { OPEN_PARK } from '../js/weather.js';

globalThis.window = { localStorage: { getItem: () => null, setItem() {} } };
const TEAM = '鉄甲連隊';
afterEach(() => { setOpenField(false); clearFoe(); });

const hitOf = (speed, random, bases = [false, false, false]) => playHit({ enemyTeam: TEAM, half: 'top', outs: 0, score: { team: 0, enemy: 0 }, inningNum: 3 }, {
  bases, names: bases.map((is, i) => (is ? `走${i}` : null)), odds: { double: 0.2, triple: 1, score: 1 }, homerRate: 1, dive: null, fielders: [], speed, runSpeed: 50, batterName: '前田', ids: [], shift: 'normal', advances: false,
}, random);
const sequence = (...list) => () => (list.length > 1 ? list.shift() : list[0]);
const playOf = (kind, roll) => ({
  kind, runs: kind === 'homerun' ? 1 : 0, label: null, isOwnBatting: true,
  field: { shift: 'normal', tendency: 'slugger', trajectory: 4, before: [false, false, false], after: [false, false, kind === 'triple'], outsBefore: 0, outs: 0, isLeft: false, park: TEAM, roll, outAt: null },
});

test('飛行場のあいだだけ、どの相手でも、球場の決まりと景色が変わる', () => {
  const usual = traitsOf(TEAM);
  setOpenField(true);
  assert.equal(traitsOf(TEAM), OPEN);
  assert.equal(sceneOf(TEAM).name, 'airfield');
  assert.ok(insideFence(TEAM, [56, -30])[1] === -30, '柵がないので、奥まで行ける');
  setOpenField(false);
  assert.equal(traitsOf(TEAM), usual);
  assert.notEqual(sceneOf(TEAM).name, 'airfield');
});

test('柵ごえの当たりは、足が速ければ激走弾、遅ければ三塁打になる。ふつうの球場では、いつもの本塁打', () => {
  assert.ok(runRate(80, OPEN.run) > runRate(50, OPEN.run) && runRate(50, OPEN.run) > runRate(20, OPEN.run));
  setOpenField(true);
  const run = hitOf(70, sequence(0, 0), [true, false, true]);
  assert.deepEqual([run.kind, run.label, run.runs, run.runners, Boolean(run.wall), run.isPerfect], ['homerun', RUNNING_LABEL, 3, 'なし', false, false]);
  const stop = hitOf(70, sequence(0, 0.99), [true, false, true]);
  assert.deepEqual([stop.kind, stop.label, stop.runs, stop.runners], ['triple', '', 2, '3塁']);
  setOpenField(false);
  assert.equal(hitOf(70, sequence(0, 0.99)).label, '');
});

test('球は外野の奥へ転がり、画面から出ない。打者は、返球より先に本塁へ着く', () => {
  setOpenField(true);
  for (let i = 0; i < 60; i++) for (const kind of ['homerun', 'triple']) {
    const play = playOf(kind, [0.5, (i * 0.137) % 1, (i * 0.311) % 1]);
    const plan = planField(play);
    assert.equal(plan.type, 'hit');
    const rolled = plan.ball.filter(({ isGround }) => isGround).at(-1).to;
    assert.ok(rolled[0] >= 5 && rolled[0] <= 107 && rolled[1] >= -48, `${rolled}`);
    const batter = plan.runners.at(-1);
    assert.ok(plan.ball.at(-1).t1 >= batter.endMs, '返球は間に合わない');
    for (const one of plan.ball) assert.ok(one.t1 >= one.t0);
    assert.equal(metersOf(play), null, '飛距離は数えない');
  }
  const plan = planField(playOf('homerun', [0.5, 0.3, 0.4]));
  for (const ms of [0, 1500, 4000]) assert.ok(composeField({ plan, ms, isOwnBatting: true }, 290, TEAM).data.length > 0);
});

const fullRun = () => {
  const pool = draftPool();
  const picks = [];
  for (const slot of SLOTS) picks.push(pool.filter(({ pos, id }) => pos === slot && !picks.includes(id)).sort((a, b) => a.cost - b.cost)[0].id);
  return { ...newRun(), picks };
};
test('勝ち抜き戦で、たまに飛行場になる。続けては出ない。試合が終われば、もとに戻る', () => {
  const run = startRun(fullRun(), () => 0.1);
  assert.equal(run.isOpen, true);
  assert.equal(startRun(fullRun(), () => 0.9).isOpen, false);
  const state = { versus: { run } };
  assert.match(renderGauntletScreen({ versus: { run } }), /gn-open.*前線飛行場/);
  const ready = prepareRun(state, () => 0.5);
  assert.equal(isOnOpenField(), true);
  assert.equal(ready.matchPrep.weather.park, OPEN_PARK);
  clearFoe();
  assert.equal(isOnOpenField(), false);
  readyFoe(ready); // 途中のセーブを開いたとき
  assert.equal(isOnOpenField(), true);
  readyFoe({ versus: null });
  assert.equal(isOnOpenField(), false);
  const next = takeOffer({ ...run, offers: [{ kind: 'drill', title: '合同演習' }] }, 0, () => 0.1);
  assert.equal(next.isOpen, false);
});
