import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { canHomeSteal, catcherGuardOf, HOME_STEAL, homeStealOdds, lookOfPitcher, orderHomeSteal } from '../js/home_steal.js';
import { composeHomeSteal, HOME_STEAL_MS, homeStealCues, homeStealWords } from '../js/home_steal_view.js';
import { MATCH_SOUNDS } from '../js/match_sound_data.js';
import { createRoyalMatchState } from '../js/royal_match.js';
import { nineOf } from '../js/rivals.js';
import { TEAM_NAMES } from '../js/team_colors.js';
import { renderRoyalMatchScreen } from '../js/ui.js';
import { isHomeStealAsked, renderHomeStealBar, renderHomeStealPanel } from '../js/ui_home_steal.js';

function setup(change = {}, runner = {}) {
  const state = ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const m = Object.assign(createRoyalMatchState(state), { half: 'top', outs: 2, runners: '3塁', runnerNames: [null, null, '平田'], tactics: [{ id: 'swing', lv: 3 }], needsIntervention: true }, change);
  const team = state.team.map((member) => (member.name === '平田' ? { ...member, speed: 60, abilities: [], ...runner } : member));
  return { state: { ...state, team, royalMatch: m }, m, team, rate: (isLeft = false) => homeStealOdds(m, team, isLeft).rate };
}
const hands = { redraw() {}, advance() {} };
// 投手の様子をそろえて比べる
const withLook = (look, change, runner) => { for (let i = 0; i < 200; i++) { const made = setup({ ...change, batterIndex: i }, runner); if (lookOfPitcher(made.m) === look) return made; } throw new Error(look); };

test('三塁に走者がいて一塁にいないときだけ、1試合に1回使える', () => {
  for (const [runners, can] of [['3塁', true], ['2・3塁', true], ['1・3塁', false], ['満塁', false], ['2塁', false], ['なし', false]]) assert.equal(canHomeSteal(setup({ runners }).m), can, runners);
  for (const change of [{ half: 'bottom' }, { done: true }, { hasHomeStolen: true }]) assert.ok(!canHomeSteal(setup(change).m));
});

test('走力・投手の様子・左投手・特殊能力で、成功の割合が変わる。内訳の合計は、割合と同じ', () => {
  const calm = withLook('calm');
  assert.ok(withLook('away').rate() > calm.rate() && calm.rate() > withLook('stare').rate());
  assert.ok(withLook('calm', {}, { speed: 85 }).rate() > calm.rate() + 0.15);
  assert.ok(withLook('calm', {}, { abilities: [ABILITY_DEFS.steal_pro] }).rate() > calm.rate() + 0.05);
  assert.ok(withLook('calm', {}, { abilities: [ABILITY_DEFS.straggler] }).rate() < calm.rate());
  assert.ok(calm.rate(false) > calm.rate(true), '右打者は、走者をかくす');
  const lefty = withLook('calm', { enemyTeam: '黒鉄大隊' }); // 左投手の氷室
  assert.equal(homeStealOdds(lefty.m, lefty.team, false).parts.find(([label]) => label === '左投手')?.[1], HOME_STEAL.lefty);
  assert.ok(!homeStealOdds(calm.m, calm.team, false).parts.some(([label]) => label === '左投手'));
  const { rate, parts } = homeStealOdds(calm.m, calm.team, false);
  assert.ok(Math.abs(parts.reduce((sum, [, part]) => sum + part, 0) - rate) < 0.011);
  for (const speed of [1, 100]) { const odds = withLook('away', {}, { speed }).rate(); assert.ok(odds >= HOME_STEAL.min && odds <= HOME_STEAL.max); }
});

test('捕手の守備力が高い相手ほど、決まりにくい。捕手の肩は関係ない', () => {
  const shares = TEAM_NAMES.map((enemyTeam) => {
    const { m, team } = withLook('calm', { enemyTeam });
    const share = homeStealOdds(m, team, false).parts.find(([label]) => label.startsWith('捕手'))?.[1] ?? 0;
    return [catcherGuardOf(m), share];
  }).sort(([a], [b]) => a - b);
  assert.ok(shares.every(([guard]) => Number.isFinite(guard)));
  shares.slice(1).forEach(([, share], i) => assert.ok(share <= shares[i][1]));
  assert.ok(shares[0][1] > shares.at(-1)[1]);
  const { m, team, rate } = withLook('calm');
  const before = rate();
  const catcher = nineOf(m).find(({ pos }) => pos === '捕');
  const kept = catcher.abilities;
  try {
    catcher.abilities = [ABILITY_DEFS.rifle_arm];
    assert.equal(homeStealOdds(m, team, false).rate, before);
    catcher.abilities = [ABILITY_DEFS.teppeki];
    assert.ok(homeStealOdds(m, team, false).rate < before);
  } finally { catcher.abilities = kept; }
});

test('決まれば1点で打席は続き、刺されると1死。二塁の走者は三塁へ進む', () => {
  const good = setup({ outs: 1, runners: '2・3塁', runnerNames: [null, '黒田', '平田'] });
  const before = good.m.score.team;
  assert.equal(orderHomeSteal(good.m, { team: good.team }, hands, () => 0).isSafe, true);
  assert.deepEqual([good.m.score.team - before, good.m.outs, good.m.runners, good.m.runnerNames[2]], [1, 1, '3塁', '黒田']);
  assert.ok(!canHomeSteal(good.m));
  const bad = setup({ outs: 0 });
  assert.equal(orderHomeSteal(bad.m, { team: bad.team }, hands, () => 0.999).isSafe, false);
  assert.deepEqual([bad.m.outs, bad.m.runners], [1, 'なし']);
});

test('ボタンと確かめる欄に、投手の様子と見こみの内訳が出る', () => {
  const { state, m, team } = withLook('away', { confirm: 'homesteal' });
  assert.match(renderRoyalMatchScreen(state), /成功の見こみは[^]*走れ！/, '試合の画面でも開ける');
  assert.match(renderHomeStealBar(m), /data-action="match-homesteal".*見ていない/);
  assert.ok(isHomeStealAsked(m));
  assert.match(renderHomeStealPanel(m, team, false), /投手が見ていない<b>＋12%/);
  assert.equal(renderHomeStealBar({ ...m, runners: 'なし' }), '');
});

test('場面は、どちらの結果でも、左右どちらの打者と投手でも描ける。音は、あるものだけ', () => {
  for (const isSafe of [true, false]) for (const isLeft of [true, false]) {
    const scene = { isSafe, name: '平田', thirdLook: 'hirata', batterLook: 'own', pitcher: { arm: 'side', isLeft, legend: 'none' }, catcherFace: 'round', isLeftBatter: isLeft, enemyTeam: TEAM_NAMES[2] };
    for (let ms = 0; ms < HOME_STEAL_MS; ms += 120) assert.ok(composeHomeSteal(scene, ms).data.length > 0);
    for (const [name, volume, ms] of homeStealCues(scene)) assert.ok(MATCH_SOUNDS[name] && volume > 0 && ms < HOME_STEAL_MS, name);
    assert.equal(homeStealWords(scene).paper.title, isSafe ? '本盗' : '本盗阻止');
  }
});
