import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { bombHitRate, chooseShelter, resolveBomb } from '../js/flow.js';
import { renderBombFallScreen, renderBombScreen } from '../js/ui.js';
import { renderBombFallStage, renderBombStage } from '../js/ui_bomb.js';

const NOW = 1000;
const state = (extra = {}) => ({ week: 5, stamina: 60, luck: 2, front: 'north', message: '敵の爆撃機だ！', ...extra });
const HIT = () => 0; // 必ず、隠れた壕に当たる
const MISS = () => 0.99; // 必ず、隠れていない壕に落ちる

test('選ぶ画面に、戦っている土地の景色と、4つの防空壕と、驚いた主人公が出る', () => {
  const html = renderBombScreen(state());
  assert.match(html, /stage-north/);
  assert.match(html, /stage-hero" style="--face:3"/);
  assert.equal([...html.matchAll(/class="bm-shelter"/g)].length, 4);
  assert.equal([...html.matchAll(/data-action="choose-shelter"/g)].length, 4);
});

test('選ぶ画面の絵は、当たりの場所が違っても同じ（手がかりを出さない）', () => {
  const [first, ...rest] = [0, 1, 2, 3].map((bombSafeIndex) => renderBombStage(state({ bombSafeIndex }), 0, NOW));
  rest.forEach((html) => assert.equal(html, first));
});

test('選んだだけでは体力は変わらず、落ちる場所が決まる', () => {
  const next = chooseShelter(state(), 2, MISS, NOW);
  assert.equal(next.screen, 'bomb_fall');
  assert.deepEqual(next.bomb, { choice: 2, hit: 1, at: NOW });
  assert.equal(next.stamina, 60);
});

test('絵で当たった場所と、結果が一致する', () => {
  const hit = resolveBomb(chooseShelter(state(), 0, HIT, NOW), 0, MISS);
  assert.equal(hit.stamina, 40);
  assert.equal(hit.screen, 'mission_result');
  assert.equal(hit.bomb, null);
  const safe = resolveBomb(chooseShelter(state(), 1, MISS, NOW), 1, MISS);
  assert.equal(safe.stamina, 60);
});

test('落ちる画面では、1つだけに当たり、結果に合った顔で出てくる', () => {
  const view = (rng) => renderBombFallStage(chooseShelter(state(), 1, rng, NOW), NOW);
  assert.equal([...view(HIT).matchAll(/is-hit/g)].length, 1);
  assert.match(view(HIT), /is-back[^>]*><div class="stage-hero" style="--face:4"/);
  assert.match(view(MISS), /is-back[^>]*><div class="stage-hero" style="--face:1"/);
  assert.match(renderBombFallScreen(chooseShelter(state(), 3, HIT, NOW)), /data-action="resolve-bomb" data-choice="3"/);
});

test('爆撃の画面の絵が、そろっている', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  ['bomber', 'bomber_mid', 'bomber_far', 'bomb', 'blast', 'shelter'].forEach((name) => {
    assert.ok(css.includes(`img/bomb/${name}.png`));
    assert.ok(existsSync(new URL(`../img/bomb/${name}.png`, import.meta.url)));
  });
});

test('当たる確率は、ツキの星が0なら39%、10なら2%で、星が多いほど低い', () => {
  assert.equal(bombHitRate(0), 0.39);
  assert.ok(Math.abs(bombHitRate(10) - 0.02) < 1e-9);
  for (let luck = 1; luck <= 10; luck += 1) assert.ok(bombHitRate(luck) < bombHitRate(luck - 1));
  assert.equal(bombHitRate(50), bombHitRate(10));
});

test('外れたときは、隠れていない3つの壕のどれかに落ちる', () => {
  const missThen = (value) => { const rolls = [0.99, value]; return () => rolls.shift(); };
  [0, 1, 2, 3].forEach((choice) => {
    const targets = [0, 0.5, 0.99].map((value) => chooseShelter(state(), choice, missThen(value), NOW).bomb.hit);
    assert.deepEqual([...targets].sort(), [0, 1, 2, 3].filter((i) => i !== choice));
  });
});

test('直撃するとツキの星が1つ減り、0より下にも上にも動かない', () => {
  const luckAfter = (luck) => resolveBomb(chooseShelter(state({ luck }), 0, HIT, NOW), 0, HIT).luck;
  assert.equal(luckAfter(5), 4);
  assert.equal(luckAfter(0), 0);
});

const heroWith = (...ids) => [{ id: 'hero', abilities: ids.map((id) => ABILITY_DEFS[id]) }];
const isHitAt = (roll, extra) => chooseShelter(state({ luck: 5, ...extra }), 0, () => roll, NOW).bomb.hit === 0;

test('主人公が神速ならよけやすく、失投癖なら当たりやすい', () => {
  // ツキ5では 20.5%。神速で 5.5%、失投癖で 25.5%
  assert.deepEqual([isHitAt(0.2), isHitAt(0.21)], [true, false]);
  assert.deepEqual([isHitAt(0.05, { team: heroWith('shinsoku') }), isHitAt(0.06, { team: heroWith('shinsoku') })], [true, false]);
  assert.deepEqual([isHitAt(0.25, { team: heroWith('shittou') }), isHitAt(0.26, { team: heroWith('shittou') })], [true, false]);
  assert.equal(bombHitRate(10, 0.15), 0.02);
});

test('仲間の能力は、爆撃に効かない', () => {
  const team = [{ id: 'hero', abilities: [] }, { ...heroWith('shinsoku', 'shihei')[0], id: 'mate' }];
  assert.equal(isHitAt(0.2, { team }), true);
  assert.equal(resolveBomb(chooseShelter(state({ team, stamina: 10 }), 0, HIT, NOW), 0, HIT).screen, 'gameover');
});

test('死兵の意地は、体力が尽きる直撃を1回だけ体力1で耐える', () => {
  const bombed = (now) => resolveBomb(chooseShelter(now, 0, HIT, NOW), 0, HIT);
  const team = heroWith('shihei');
  const healthy = bombed(state({ team }));
  assert.equal(healthy.stamina, 40);
  assert.equal(healthy.eventFlags?.hasEnduredBomb, undefined);

  const first = bombed(state({ team, stamina: 10, eventFlags: { washioNextWeek: 8 } }));
  assert.equal(first.stamina, 1);
  assert.equal(first.screen, 'mission_result');
  assert.match(first.lastMission.logs[0], /死兵の意地/);
  assert.deepEqual(first.eventFlags, { washioNextWeek: 8, hasEnduredBomb: true });

  assert.equal(bombed(first).screen, 'gameover');
});

test('直撃は、体力15未満なら即死、15以上なら少なくとも1残り、減った分だけ記録に出る', () => {
  const bombed = (stamina) => resolveBomb(chooseShelter(state({ stamina }), 0, HIT, NOW), 0, HIT);
  assert.deepEqual([14, 15, 20, 21, 60].map((stamina) => bombed(stamina).stamina), [0, 1, 1, 1, 40]);
  assert.deepEqual([bombed(14).screen, bombed(15).screen], ['gameover', 'mission_result']);
  assert.match(bombed(15).lastMission.logs[0], /体力 -14／/);
});
