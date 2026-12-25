import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { describeEffect } from '../js/match_effects.js';
import { playPose, TIMING } from '../js/duel_motion.js';
import { composeDuel } from '../js/duel_view.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { aimBonus, battedBallOdds, bestSide, BATTER_TYPES, pickEnemyPlan, pickEnemyShift, rateAim, resolveOut, SHIFTS, SIDES, suggestShifts } from '../js/shift.js';
import { playSmallBall } from '../js/small_ball.js';
import { TEAM_NAMES } from '../js/team_colors.js';
import { renderRoyalMatchScreen } from '../js/ui.js';

const FIRST = ['甲', null, null];
const count = (total, pick) => {
  const seen = {};
  for (let i = 0; i < total; i += 1) { const key = pick(); seen[key] = (seen[key] ?? 0) + 1; }
  return seen;
};
function start(scene = {}) {
  const state = ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const match = createRoyalMatchState(state);
  state.royalMatch = match;
  Object.assign(match, {
    half: 'top', inning: '8回表', inningNum: 8, outs: 0, runners: '1塁', runnerNames: ['佐伯', null, null], done: false,
    isSameBatter: false, needsIntervention: true, enemyShift: 'normal', enemyPlan: null, tactics: [{ id: 'bunt', name: '送りバント', lv: 4 }], ...scene,
  });
  return { state, match };
}

test('ねらい目: シフトの穴が良く、固めた所が悪い', () => {
  const best = (shift, bases = FIRST) => bestSide(shift, 'bunt', bases);
  assert.deepEqual([best('normal'), best('normal', ['甲', '乙', null]), best('bunt'), best('third'), best('first')], ['first', 'third', 'push', 'first', 'third']);
  for (const [id, side] of [['bunt', 'third'], ['bunt', 'first'], ['third', 'third'], ['first', 'first']]) {
    assert.equal(rateAim(aimBonus(id, side, 'bunt', FIRST)), 'bad');
  }
});

test('シフトごとに、得意なことと弱いことがある', () => {
  const odds = (shift, tendency = 'normal') => battedBallOdds(shift, tendency);
  const normal = odds('normal');
  assert.ok(odds('dp').dp > normal.dp * 1.5 && odds('dp').hit > 0);
  assert.ok(odds('in').sac < normal.sac / 2 && odds('in').score < normal.score && odds('in').hit > 0);
  assert.ok(odds('deep').double < normal.double / 2 && odds('deep').hit > 0);
  assert.ok(odds('five').double > normal.double && odds('five', 'ground').hit < 0 && odds('five', 'slugger').hit > 0);
  assert.ok(odds('pull', 'pull').hit < 0 && odds('pull', 'opposite').hit > 0);
  assert.ok(odds('shallow', 'contact').hit < 0 && odds('shallow', 'slugger').hit > 0);
});

test('弾道: 高いほど本塁打・二塁打・犠牲フライが増え、低いほど併殺が増える', () => {
  const [low, middle, high, top] = [1, 2, 3, 4].map((level) => battedBallOdds('normal', 'normal', level));
  for (const [a, b] of [[low, middle], [middle, high], [high, top]]) {
    assert.ok(a.homer < b.homer && a.double < b.double && a.sac < b.sac && a.dp > b.dp);
  }
  assert.ok(top.hit < middle.hit); // 高く上がるぶん、安打は少し減る
  assert.deepEqual(battedBallOdds('normal', 'normal'), middle);
});

test('弾道で、同じ当たりが本塁打になるかどうかが変わる', (t) => {
  const kindAt = (trajectory) => {
    const { state, match } = start({ inningNum: 7, runners: 'なし', runnerNames: [null, null, null], batterIndex: 0, activeBuffs: [], tactics: [{ id: 'center', name: 'センター返し', lv: 4 }] });
    state.team[0] = { ...state.team[0], trajectory, meet: 50, power: 60 };
    const rolls = [0.25, 0.09]; // 安打になる目と、本塁打かどうかの目
    t.mock.method(Math, 'random', () => rolls.shift() ?? 0.5);
    applyMatchTactic(state, match, 'center');
    t.mock.restoreAll();
    return match.instructedPlay.kind;
  };
  assert.deepEqual([1, 4].map(kindAt), ['single', 'homerun']);
});

test('併殺と犠牲フライ: 起きる場面と、そのあとの走者・得点', () => {
  const sure = { dp: 1, sac: 1 };
  assert.deepEqual(resolveOut([true, false, false], 0, sure), { bases: [false, false, false], outs: 2, runs: 0, label: '併殺打' });
  assert.deepEqual(resolveOut([true, true, true], 0, sure), { bases: [false, false, true], outs: 2, runs: 1, label: '併殺打' });
  assert.equal(resolveOut([true, false, true], 1, sure).runs, 0); // 3アウト目なので得点にならない
  assert.deepEqual(resolveOut([false, true, true], 1, sure), { bases: [false, true, false], outs: 1, runs: 1, label: '犠牲飛球' });
  assert.equal(resolveOut([true, false, true], 2, sure).label, '');
  assert.equal(resolveOut([false, false, false], 0, sure).label, '');
});

test('★の印: 場面と打者に合うシフトをすすめる', () => {
  const scene = { bases: [null, null, null], outs: 0, isClose: false, inningNum: 7, batter: BATTER_TYPES.normal };
  assert.deepEqual(suggestShifts(scene), ['normal']);
  assert.deepEqual(suggestShifts({ ...scene, batter: BATTER_TYPES.pull }), ['pull']);
  assert.ok(suggestShifts({ ...scene, bases: FIRST }).includes('dp'));
  assert.ok(suggestShifts({ ...scene, bases: FIRST, hasSign: true }).includes('bunt'));
  const pinch = suggestShifts({ ...scene, bases: [null, null, '丙'], isClose: true, inningNum: 9 });
  assert.ok(pinch.includes('in') && pinch.includes('five'));
});

test('送りバントの成功率が、シフトと方向で変わる', () => {
  const rate = (shift, side) => {
    let good = 0;
    for (let i = 0; i < 6000; i += 1) {
      good += playSmallBall('bunt', { bases: FIRST, outs: 0, batterName: '打', stats: { meet: 50, speed: 50, lv: 4 }, shift, side }).isGood;
    }
    return good / 6000;
  };
  for (const [shift, side, want] of [['normal', 'first', 0.77], ['normal', 'third', 0.62], ['bunt', 'first', 0.47], ['bunt', 'push', 0.82], ['third', 'push', 0.72]]) {
    assert.ok(Math.abs(rate(shift, side) - want) < 0.03, `${shift} ${side}`);
  }
});

test('相手のシフト: 走者がいると前に出やすく、セーフティを見せるほど三塁手が警戒する', () => {
  const shifts = (scene) => count(6000, () => pickEnemyShift({ bases: [null, null, null], outs: 0, ...scene }));
  assert.equal(shifts({}).bunt, undefined);
  assert.equal(shifts({ bases: FIRST, outs: 2 }).bunt, undefined);
  assert.ok(shifts({ bases: FIRST, isClose: true }).bunt > shifts({ bases: FIRST }).bunt);
  assert.ok(shifts({ safetyCount: 3 }).third > shifts({}).third * 2);
});

test('相手のねらい: 使えない場面ではバントしない。気配があるほうが、本当にバントしやすい', () => {
  const plans = (scene) => Array.from({ length: 5000 }, () => pickEnemyPlan({ outs: 0, ...scene }));
  assert.ok(plans({ bases: FIRST, outs: 2 }).every(({ tacticId }) => tacticId !== 'bunt'));
  const seen = plans({ bases: FIRST });
  const rate = (list) => list.filter(({ tacticId }) => tacticId).length / list.length;
  assert.ok(rate(seen.filter(({ hasSign }) => hasSign)) > 0.5);
  assert.ok(rate(seen.filter(({ hasSign }) => !hasSign)) < 0.15);
});

test('選んだ方向で送りバントをし、終わると選択が消える', () => {
  for (let i = 0; i < 60; i += 1) {
    const { state, match } = start({ enemyShift: 'bunt', aim: { tacticId: 'bunt', side: 'push' } });
    applyMatchTactic(state, match, 'bunt', 'push');
    assert.equal(match.aim, null);
    assert.ok(['gap', 'pitcher', 'pop'].includes(match.instructedPlay.bunt.ball));
  }
});

test('相手のバント: 守りのシフトが合えば防ぎやすく、成功はこちらに悪い知らせとして出る', () => {
  const rate = (ownShift) => {
    let good = 0;
    for (let i = 0; i < 1500; i += 1) {
      const { state, match } = start({ half: 'bottom', inning: '8回裏', ownShift, enemyPlan: { tacticId: 'bunt', side: 'first', hasSign: true }, tactics: [{ id: 'auto_def', name: 'おまかせ', lv: 4 }] });
      applyMatchTactic(state, match, 'auto_def');
      const play = match.instructedPlay;
      assert.equal(play.isOwnBatting, false);
      assert.equal(describeEffect(play).tone, play.isGood ? 'bad' : 'good');
      good += play.isGood;
    }
    return good / 1500;
  };
  assert.ok(rate('normal') > rate('first') + 0.15);
});

test('自軍のシフトは、守りの回が終わると通常に戻る', () => {
  const { state, match } = start({ half: 'bottom', inningNum: 7, outs: 2, ownShift: 'bunt', runners: 'なし', tactics: [{ id: 'auto_def', name: 'おまかせ', lv: 4 }] });
  let guard = 0;
  while (match.half === 'bottom' && guard < 60) { guard += 1; applyMatchTactic(state, match, 'auto_def'); }
  assert.equal(match.ownShift, 'normal');
});

test('画面: 相手の守備の図、方向の目安、自軍のシフトのボタンが出る', () => {
  const { state, match } = start({ enemyShift: 'third' });
  assert.match(renderRoyalMatchScreen(state), /三塁手が前/);
  match.aim = { tacticId: 'bunt', side: 'first' };
  const aiming = renderRoyalMatchScreen(state);
  assert.equal(aiming.match(/data-action="match-aim"/g).length, SIDES.length);
  assert.match(aiming, /1塁側へ転がす/);
  Object.assign(match, { half: 'bottom', aim: null, enemyPlan: { tacticId: null, side: null, hasSign: true }, tactics: [{ id: 'auto_def', name: 'おまかせ', lv: 4 }] });
  assert.match(renderRoyalMatchScreen(state), /data-action="match-shift-open"/);
  match.isChoosingShift = true;
  assert.equal(renderRoyalMatchScreen(state).match(/data-action="match-shift"/g).length, Object.keys(SHIFTS).length);
});

test('相手のバントも、どの時刻でも絵を描ける', () => {
  for (const style of ['bunt', 'safety']) for (const ball of ['first', 'third', 'gap', 'push', 'pitcher', 'pop']) {
    const play = { isOwnBatting: false, kind: 'out', runs: 0, isGood: true, bunt: { style, ball } };
    for (let ms = 0; ms <= TIMING.contact + TIMING.end; ms += 200) composeDuel(playPose(play, ms), 290, TEAM_NAMES[0], ms);
  }
});
