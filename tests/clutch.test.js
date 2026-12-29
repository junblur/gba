// 好機と窮地の所作の試験
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARRIVE, CLUTCH_BAT, CLUTCH_PITCH, clutchOf, enterMs, walkAt, withClutch } from '../js/clutch_routines.js';
import { idlePose } from '../js/duel_motion.js';
import { composeDuel } from '../js/duel_view.js';
import { formsFor } from '../js/player_forms.js';

const score = (team, enemy) => ({ team, enemy });
const formsOf = (batter, pitcher, entrance, isLeft = false) => ({
  batter: { stance: 'square', method: 'normal', swing: 'normal', isLeft, routine: batter, entrance }, pitcher: { arm: 'over', isLeft: false, routine: pitcher },
});

test('2塁か3塁に走者がいて、3点差以内のときだけ', () => {
  assert.equal(clutchOf({ runners: '2塁', score: score(3, 3), half: 'top' }).word, '好機');
  assert.equal(clutchOf({ runners: '満塁', score: score(0, 3), half: 'bottom' }).word, '窮地');
  assert.equal(clutchOf({ runners: '1塁', score: score(3, 3), half: 'top' }), null);
  assert.equal(clutchOf({ runners: 'なし', score: score(3, 3), half: 'top' }), null);
  assert.equal(clutchOf({ runners: '3塁', score: score(5, 1), half: 'top' }), null);
});

test('したくをしてから歩き始め、打席で止まる。左打者だけ、捕手のうしろを回る', () => {
  const entrance = { deck: ['squat', 'swing'], arrive: null, isPan: true };
  [false, true].forEach((isLeft) => {
    const path = [];
    for (let ms = 0; walkAt(ms, entrance, isLeft); ms += 50) path.push(walkAt(ms, entrance, isLeft));
    assert.equal(path[40].share, 0); // 2秒では、まだ円の中
    path.slice(1).forEach(({ share }, i) => assert.ok(share >= path[i].share));
    assert.ok(path.at(-1).share > 0.97);
    assert.equal(Math.max(...path.map(({ up }) => up)) > 0, isLeft);
    assert.ok(path.at(-1).up <= 1);
    assert.ok(walkAt(enterMs(entrance, isLeft), entrance, isLeft) === null);
  });
});

test('歩くあいだは、どの構えの人も同じ、ふつうの足', () => {
  const entrance = { deck: [], arrive: null, isPan: true };
  const feet = (stance, method, ms) => {
    const { frontX, frontY, backX, backY } = idlePose(true, ms, { batter: { stance, method, routine: 'none', entrance }, pitcher: { arm: 'over' } }).batter.form;
    return [frontX, frontY, backX, backY];
  };
  [300, 1200, 2000, 3000].forEach((ms) => ['open', 'closed'].forEach((stance) => assert.deepEqual(feet(stance, 'pendulum', ms), feet('square', 'normal', ms))));
  assert.notDeepEqual(feet('open', 'normal', 6000), feet('closed', 'normal', 6000));
});

test('どの所作も、始めから終わりまで描ける', () => {
  const draw = (forms, isOwnBatting, toMs) => {
    for (let ms = 0; ms < toMs; ms += 170) {
      const pose = idlePose(isOwnBatting, ms, forms);
      Object.entries({ ...pose.batter.form, ...pose.pitcher.form }).forEach(([key, value]) => assert.ok(typeof value !== 'number' || Number.isFinite(value), `${key} ${ms}`));
      const image = composeDuel(pose, 290, '第二遊撃隊');
      assert.equal(image.w, 290);
      assert.equal(image.data.length, 290 * 200 * 4);
    }
  };
  [['squat', 'swing'], ['ring', 'brim'], ['look'], []].forEach((deck, i) => draw(formsOf('gaze', 'none', { deck, arrive: [...Object.keys(ARRIVE), null][i], isPan: true }, i % 2 === 1), true, 12000));
  [...Object.keys(CLUTCH_BAT), 'plate', 'feet'].forEach((id) => draw(formsOf(id, 'none'), true, 3000));
  [...Object.keys(CLUTCH_PITCH), 'powder'].forEach((id) => draw(formsOf('none', id), false, 3000));
});

test('同じ打席では同じ動き。打席が変われば、運で変わる', () => {
  const [batter, pitcher] = [{ id: 'hirata', name: '平田' }, { name: '風間' }];
  const at = (seed) => withClutch(formsFor(batter, pitcher), batter, pitcher, { isPan: true, seed });
  assert.deepEqual(at('16/8/top/3'), at('16/8/top/3'));
  const many = Array.from({ length: 400 }, (_, i) => at(`16/${i}`).batter);
  const share = (isIn) => many.filter(isIn).length / many.length;
  assert.ok(Math.abs(share(({ entrance }) => entrance.deck.includes('squat')) - 0.5) < 0.1);
  assert.ok(share(({ entrance }) => entrance.deck.length === 0) > 0.05);
  assert.ok(share(({ routine }) => routine === 'whirl') > 0.45); // 本人の所作が、いちばん多い
  assert.ok(new Set(many.map(({ routine }) => routine)).size > 6);
  many.forEach(({ entrance }) => assert.ok(entrance.deck.length + (entrance.arrive ? 1 : 0) <= 2));
});
