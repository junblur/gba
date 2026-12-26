import assert from 'node:assert/strict';
import test from 'node:test';
import { ensureBench } from '../js/bench.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { enemyBatting, enemyPitching, rivalTeam } from '../js/rivals.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { decodeTeam, encodeTeam } from '../js/team_code.js';
import { closeVersus, loadVersus, openVersus, savedTeams, versusAction, versusMatch, VERSUS_KEY } from '../js/versus.js';

const teamOf = (name) => ensureBench(ensureNineMembers({ team: createHeroAndTeam(name, '投') })).team;
const rivalCode = encodeTeam({ team: teamOf('山本') });
function createStorage() {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: (key) => data.delete(key) };
}
function ready(storage) {
  const opened = openVersus({ screen: 'ending', week: 201, team: teamOf('前田') }, storage);
  return versusAction(versusAction(opened, 'versus-rival', { draft: rivalCode, storage }), 'versus-prepare', { storage });
}

test('クリアした部隊が保存され、合言葉の部隊と最後まで戦える', () => {
  const storage = createStorage();
  const state = ready(storage);
  assert.equal(savedTeams(storage).length, 1);
  assert.equal(state.screen, 'match_intro');

  const match = createRoyalMatchState(state, versusMatch(state), state.matchPrep);
  const playing = { ...state, royalMatch: match };
  for (let i = 0; i < 400 && !match.done; i += 1) applyMatchTactic(playing, match, match.tactics[0]?.id ?? 'auto_atk');
  assert.equal(match.done, true);

  const after = versusAction(playing, 'versus-finish', { storage });
  assert.equal(after.screen, 'versus');
  assert.equal(after.royalMatch, null);
  assert.match(after.versus.message, /^山本隊に \d+対\d+ で/);
});

test('相手の9人にも調子が付き、打撃と制球に効く', () => {
  const { matchPrep, versus } = ready(createStorage());
  const { players } = rivalTeam('山本隊');
  assert.deepEqual(Object.keys(matchPrep.enemyConditions).sort(), players.map(({ name }) => name).sort());

  const scene = { inning: 5, isScoring: false, lead: 0 };
  const matchWith = (value) => ({
    ...versus.match, enemyBatterIndex: 0, stamina: { team: 100, enemy: 100 },
    enemyConditions: Object.fromEntries(players.map(({ name }) => [name, value])),
  });
  assert.ok(enemyBatting(matchWith(1), scene).meet > enemyBatting(matchWith(-1), scene).meet);
  assert.ok(enemyPitching(matchWith(1), scene).control > enemyPitching(matchWith(-1), scene).control);
});

test('相手の隊員には専用の絵を付けず、物語に戻ると相手の部隊も消える', () => {
  const storage = createStorage();
  ready(storage);
  assert.ok(rivalTeam('山本隊').players.every(({ look }) => look === undefined));
  closeVersus(storage);
  assert.notEqual(rivalTeam('山本隊').name, '山本隊');
});

test('対戦の途中から開き直せる。相手の合言葉が壊れていたら、物語に戻る', () => {
  const storage = createStorage();
  const state = ready(storage);
  closeVersus(storage);
  storage.setItem(VERSUS_KEY, JSON.stringify(state));
  assert.equal(loadVersus(storage).screen, 'match_intro');
  assert.equal(rivalTeam('山本隊').name, '山本隊');
  storage.setItem(VERSUS_KEY, JSON.stringify({ ...state, versus: { ...state.versus, rivalCode: 'HK1.x' } }));
  assert.equal(loadVersus(storage), null);
});

test('おかしな合言葉では進めず、貼った文字を残して知らせる', () => {
  const storage = createStorage();
  const state = versusAction(openVersus({ screen: 'create_hero', team: [] }, storage), 'versus-rival', { draft: 'こんにちは', storage });
  assert.equal(state.versus.rivalCode, null);
  assert.equal(state.versus.draft, 'こんにちは');
  assert.equal(state.versus.message, decodeTeam('こんにちは').message);
  assert.equal(versusAction(state, 'versus-prepare', { storage }).screen, 'versus');
});
