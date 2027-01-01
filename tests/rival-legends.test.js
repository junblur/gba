import assert from 'node:assert/strict';
import test from 'node:test';
import { BAT_LEGENDS, PITCH_LEGENDS } from '../js/legends.js';
import { formOf, isLeftBatter } from '../js/player_forms.js';
import { awakenRival, legendInUse, RIVAL_LEGENDS } from '../js/rival_legends.js';
import { createRivalStaff, manageRival } from '../js/rival_staff.js';
import { enemyBatterOf, enemyPitcherOf, nineOf, rivalTeam } from '../js/rivals.js';
import { TEAM_NAMES } from '../js/team_colors.js';
import { renderShiftPanel } from '../js/ui_shift.js';

const captains = TEAM_NAMES.flatMap((enemyTeam) => rivalTeam(enemyTeam).players.filter(({ rival }) => rival).map((player) => ({ enemyTeam, player })));
const matchOf = (enemyTeam, name, change = {}) => {
  const index = rivalTeam(enemyTeam).players.findIndex((player) => player.name === name);
  return {
    enemyTeam, enemyPower: 50, half: RIVAL_LEGENDS[name].pitchLegend ? 'top' : 'bottom', inningNum: 7, outs: 0, runners: 'なし', batterIndex: 0, enemyBatterIndex: index,
    score: { team: 1, enemy: 1 }, stamina: { team: 80, enemy: 80 }, pitchCount: { team: 0, enemy: 0 }, activeBuffs: [], ...createRivalStaff(), ...change,
  };
};
const seen = (m) => (m.half === 'top' ? enemyPitcherOf(m) : enemyBatterOf(m));

test('主将は全員、型を持つ。投手は投手の型、ほかは打者の型', () => {
  assert.deepEqual(captains.map(({ player }) => player.name).sort(), Object.keys(RIVAL_LEGENDS).sort());
  for (const { player } of captains) {
    const { batLegend, pitchLegend } = RIVAL_LEGENDS[player.name];
    assert.ok(player.pos === '投' ? PITCH_LEGENDS[pitchLegend] : BAT_LEGENDS[batLegend], player.name);
  }
});

test('勝負所に来ると本気になり、構えが変わって、試合が終わるまで続く。知らせは1回だけ', () => {
  for (const { enemyTeam, player } of captains) {
    const m = matchOf(enemyTeam, player.name);
    const before = formOf(seen(m));
    assert.equal(legendInUse(seen(m)), null);
    manageRival(m, true, () => 0.999);
    assert.deepEqual(m.awakened, [player.name]);
    assert.equal(m.notices[0].title, legendInUse(seen(m)).name);
    assert.match(m.notices[0].text, /得意：.+苦手：/);
    const after = formOf(seen(m));
    assert.notDeepEqual(after, before);
    assert.deepEqual([after.throws, after.bats], [before.throws, before.bats], '利き手は変わらない');
    assert.equal(seen(m), seen(m), '同じ人は、いつも同じもの');
    Object.assign(m, { inningNum: 8, batterIndex: 1 });
    manageRival(m, true, () => 0.999);
    assert.equal(m.notices.length, 1);
    assert.ok(legendInUse(seen(m)));
  }
});

test('早い回でも、得点圏に走者がいれば本気になる。いなければ、ならない', () => {
  const [name, enemyTeam] = ['獅子堂', captains.find(({ player }) => player.name === '獅子堂').enemyTeam];
  for (const [runners, isReady] of [['なし', false], ['1塁', false], ['2塁', true], ['1・3塁', true], ['満塁', true]]) {
    const m = matchOf(enemyTeam, name, { inningNum: 2, runners });
    assert.equal(Boolean(awakenRival(m, enemyBatterOf(m))), isReady, runners);
  }
});

test('ほかの打者や、対戦の相手は変わらない。もとの名簿も変わらない', () => {
  const m = matchOf(TEAM_NAMES[0], captains[0].player.name, { enemyBatterIndex: 1 });
  manageRival(m, true, () => 0.999);
  assert.equal(m.awakened, undefined);
  const guest = matchOf(TEAM_NAMES[0], captains[0].player.name, { isGuest: true });
  manageRival(guest, true, () => 0.999);
  assert.equal(guest.awakened, undefined);
  for (const { enemyTeam, player } of captains) {
    nineOf({ enemyTeam, awakened: [player.name] });
    assert.equal(legendInUse(player), null);
  }
});

test('本気の相手の得意と苦手が、画面に出る', () => {
  for (const { enemyTeam, player } of captains) {
    const m = matchOf(enemyTeam, player.name);
    const own = { id: 'hero', name: '前田', pos: '遊', abilities: [] };
    assert.doesNotMatch(renderShiftPanel(m, own), /sh-legend/);
    m.awakened = [player.name];
    assert.match(renderShiftPanel(m, own), /sh-legend.*得意：.*苦手：/);
    assert.equal(typeof isLeftBatter(seen(m), own), 'boolean');
  }
});
