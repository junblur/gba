import assert from 'node:assert/strict';
import test from 'node:test';
import { STATUS_INJURED } from '../js/config.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { autoLineup, canPitch, createMatchPrep, fitOf, lineupTeam, misfitHitRate, pickMember, rollTeamConditions } from '../js/lineup.js';
import { applyMatchTactic, createRoyalMatchState, getMatchTeam, getOwnCatcherOnField } from '../js/royal_match.js';
import { renderLineupScreen } from '../js/ui_lineup.js';
import { renderRoyalMatchScreen } from '../js/ui.js';

const SLOTS = '一,三,二,外,外,外,投,捕,遊';
const makeState = (pos = '遊') => ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', pos) });
const slotsOf = ({ positions }) => Object.values(positions).sort().join();

test('おまかせ: どの主人公でも9つの守備位置が埋まり、投手は本職', () => {
  for (const pos of ['投', '捕', '一', '二', '三', '遊', '外']) {
    const { team } = makeState(pos);
    const lineup = autoLineup(team);
    assert.equal(slotsOf(lineup), SLOTS);
    assert.equal(new Set(lineup.order).size, 9);
    const starters = lineupTeam(team, lineup);
    assert.ok(starters.find((member) => member.pos === '投').speedKmh);
    assert.ok(starters.filter(({ fit }) => fit === 'bad').length <= 1, pos);
  }
});

test('入れ替え: 2人を順に押すと、打順か守備位置だけが入れ替わる。同じ人なら選び直し', () => {
  const { team } = makeState();
  const lineup = autoLineup(team);
  const [a, b] = lineup.order;
  const prep = { lineup, tab: 'order', selectedId: null };
  const swapped = pickMember(pickMember(prep, a), b);
  assert.deepEqual(swapped.lineup.order.slice(0, 2), [b, a]);
  assert.deepEqual(swapped.lineup.positions, lineup.positions);
  assert.equal(swapped.selectedId, null);
  const moved = pickMember(pickMember({ ...prep, tab: 'field' }, a), b);
  assert.deepEqual([moved.lineup.positions[a], moved.lineup.positions[b]], [lineup.positions[b], lineup.positions[a]]);
  assert.deepEqual(moved.lineup.order, lineup.order);
  assert.deepEqual(pickMember(pickMember(prep, a), a), prep);
});

test('調子: 5段階で、負傷は絶不調。士気が高いほど好調が増える', () => {
  const { team } = makeState();
  team[2].status = STATUS_INJURED;
  const average = (morale) => {
    let sum = 0;
    for (let i = 0; i < 1500; i += 1) {
      const conditions = rollTeamConditions(team, morale);
      assert.ok(Object.values(conditions).every((value) => [1, 0.5, 0, -0.5, -1].includes(value)));
      assert.equal(conditions[team[2].name], -1);
      sum += conditions[team[0].name];
    }
    return sum / 1500;
  };
  assert.ok(average(100) > average(50) + 0.05 && average(50) > average(0) + 0.05);
});

test('前の試合のオーダーを引き継ぎ、隊員が変わって組めなければ、おまかせにする', () => {
  const state = makeState();
  const lineup = autoLineup(state.team);
  state.savedLineup = { ...lineup, order: [...lineup.order].reverse() };
  assert.deepEqual(createMatchPrep(state).lineup, state.savedLineup);
  state.team[8] = { ...state.team[8], id: 'newcomer' };
  assert.equal(slotsOf(createMatchPrep(state).lineup), SLOTS);
  assert.ok(createMatchPrep(state).lineup.order.includes('newcomer'));
});

test('苦手な守備が多いほど、相手の安打が増える', () => {
  const { team } = makeState();
  const lineup = autoLineup(team);
  const catcher = lineup.order.find((id) => lineup.positions[id] === '捕');
  const hero = 'hero';
  const bad = pickMember(pickMember({ lineup, tab: 'field', selectedId: null }, hero), catcher).lineup;
  assert.equal(fitOf(team[0], bad.positions[hero]), 'bad');
  assert.ok(misfitHitRate(lineupTeam(team, bad)) > misfitHitRate(lineupTeam(team, lineup)) + 0.01);
});

test('試合: 決めた打順・投手・捕手で進み、画面にも出る', () => {
  const state = makeState();
  const prep = createMatchPrep(state);
  prep.lineup = { ...prep.lineup, order: [...prep.lineup.order].reverse() };
  const match = createRoyalMatchState(state, null, prep);
  state.royalMatch = match;
  const team = getMatchTeam(state, match);
  assert.deepEqual(team.map(({ id }) => id), prep.lineup.order);
  assert.equal(match.activePitcherName, team.find(({ pos }) => pos === '投').name);
  assert.equal(getOwnCatcherOnField(state, { ...match, half: 'bottom' }).pos, '捕');
  let guard = 0;
  while (!match.done && guard < 400) {
    guard += 1;
    assert.ok(renderRoyalMatchScreen(state).length > 0);
    applyMatchTactic(state, match, match.tactics[0].id);
  }
  assert.ok(match.done);
});

test('オーダーのない途中の試合も、名簿の順のまま続けられる', () => {
  const state = makeState();
  const match = createRoyalMatchState(state);
  delete match.lineup;
  assert.equal(getMatchTeam(state, match), state.team);
});

test('画面: 9人が並び、選んだ人が分かる', () => {
  const state = makeState();
  state.matchPrep = createMatchPrep(state);
  state.matchPrep.selectedId = 'hero';
  const html = renderLineupScreen(state);
  assert.equal(html.match(/data-action="lineup-pick"/g).length, 9);
  assert.equal(html.match(/is-selected/g).length, 1);
  assert.match(html, /前田を選択中/);
});

test('長押しの画面: 守れる位置と能力が出る。守備のタブでも守れる位置が並ぶ', () => {
  const state = makeState();
  state.matchPrep = { ...createMatchPrep(state), detailId: 'unique_shortstop' };
  const html = renderLineupScreen(state);
  assert.equal(html.match(/od-fit-cell is-good/g).length, 1);
  assert.equal(html.match(/od-fit-cell is-sub/g).length, 2);
  assert.equal(html.match(/is-now/g).length, 1);
  assert.match(html, /走力/);
  const pitcher = renderLineupScreen({ ...state, matchPrep: { ...state.matchPrep, detailId: 'unique_pitcher' } });
  assert.match(pitcher, /球速/);
  const field = renderLineupScreen({ ...state, matchPrep: { ...state.matchPrep, detailId: null, tab: 'field' } });
  assert.equal(field.match(/is-fits/g).length, 9);
  assert.doesNotMatch(field, /od-detail/);
});

test('投手の適性がない隊員は、マウンドに置けない。前のオーダーに残っていれば組み直す', () => {
  const state = makeState();
  const lineup = autoLineup(state.team);
  const pitcherId = lineup.order.find((id) => lineup.positions[id] === '投');
  const prep = { ...createMatchPrep(state), lineup, tab: 'field' };
  const refused = pickMember(pickMember(prep, 'hero', state.team), pitcherId, state.team);
  assert.deepEqual([refused.lineup, refused.refusedId], [lineup, 'hero']);
  state.matchPrep = refused;
  assert.match(renderLineupScreen(state), /投手の適性がない/);
  assert.equal(pickMember(refused, 'hero', state.team).refusedId, undefined);
  const positions = { ...lineup.positions, hero: '投', [pitcherId]: lineup.positions.hero };
  state.savedLineup = { ...lineup, positions };
  const fixed = createMatchPrep(state).lineup;
  assert.ok(canPitch(state.team.find(({ id }) => fixed.positions[id] === '投')));
});

test('長押しの画面には、野手にも投球の力、投手にも打撃の力が出る', () => {
  const state = makeState();
  const show = (detailId) => renderLineupScreen({ ...state, matchPrep: { ...createMatchPrep(state), detailId } });
  assert.match(show('hirata'), /投球（適性なし。登板できない）/);
  assert.match(show('hirata'), /118km/);
  assert.match(show('unique_pitcher'), /巧打/);
  assert.doesNotMatch(show('unique_pitcher'), /適性なし/);
});

test('打順の一覧では、投手には投げる力だけ、ほかの人には打つ力だけが出る', () => {
  const state = makeState();
  const prep = createMatchPrep(state);
  const html = renderLineupScreen({ ...state, matchPrep: prep });
  const statsOfRow = (id) => html.split(`data-member-id="${id}"`)[1].match(/od-stats[^>]*>([\s\S]*?)<span class="od-condition/)[1];
  prep.lineup.order.forEach((id) => {
    const isPitching = prep.lineup.positions[id] === '投';
    assert.deepEqual([/km/, /制/, /巧/, /長/].map((stat) => stat.test(statsOfRow(id))), [isPitching, isPitching, !isPitching, !isPitching]);
  });
});
