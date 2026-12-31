import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_STATE } from '../js/config.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { applyMatchTactic, createRoyalMatchState, ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { decodeTeam } from '../js/team_code.js';
import { renderTitleScreen } from '../js/ui_title.js';
import { renderCommandDock } from '../js/command_dock.js';
import { loadVersus, openVersus, ownTeams, STORY_KEY, VERSUS_KEY, versusAction, versusMatch } from '../js/versus.js';

const createStorage = (items = {}) => ({ items, getItem: (key) => items[key] ?? null, setItem: (key, value) => { items[key] = value; }, removeItem: (key) => { delete items[key]; } });
const story = () => ({ ...structuredClone(INITIAL_STATE), week: 9, screen: 'base', team: ensureNineMembers({ team: createHeroAndTeam('山田', '遊') }).team });

test('表紙で、物語と対戦を選べる。続きがあれば、週を出す', () => {
  assert.match(renderTitleScreen({ screen: 'create_hero', team: [] }), /title-story[\s\S]*入隊届[\s\S]*title-versus/);
  assert.match(renderTitleScreen(story()), /続きから（9週）/);
  assert.match(renderTitleScreen(story(), { isVersusOpen: true }), /試合の途中から/);
});

test('「保」から、セーブして表紙へ行ける。帰還できる週でも同じ', () => {
  for (const canReturn of [false, true]) {
    assert.match(renderCommandDock({ cursorIndex: 0, canReturn }), canReturn ? /save-menu/ : /save-base/);
    assert.match(renderCommandDock({ saveAsk: canReturn ? 'menu' : 'base', cursorIndex: 0, canReturn }), /manual-save[\s\S]*save-title[\s\S]*save-close/);
  }
});

test('物語を始めていなくても、助っ人部隊で6つの相手と戦える', () => {
  const storage = createStorage();
  assert.deepEqual(ownTeams(storage).map(({ kind }) => kind), ['helper']);
  for (const { week, enemyTeam } of ROYAL_MATCH_SCHEDULE) {
    let state = versusAction(openVersus(story(), storage, true), 'versus-foe', { week: String(week), storage });
    assert.equal(state.versus.ownKind, 'helper');
    state = versusAction(state, 'versus-prepare', { storage });
    assert.equal(state.screen, 'match_intro');
    assert.equal(state.matchPrep.weather.park, enemyTeam);
    const m = createRoyalMatchState(state, versusMatch(state), state.matchPrep);
    state.royalMatch = m;
    assert.deepEqual([m.enemyTeam, Boolean(m.isGuest)], [enemyTeam, false]);
    for (let i = 0; i < 400 && !m.done; i++) applyMatchTactic(state, m, m.tactics[0]?.id ?? 'auto_atk');
    assert.ok(m.done);
    const after = versusAction(state, 'versus-finish', { storage });
    assert.deepEqual([after.screen, after.royalMatch, after.versus.isFromTitle], ['versus', null, true]);
    assert.match(after.versus.message, new RegExp(enemyTeam));
  }
});

test('物語の途中の部隊でも戦える。物語のセーブは変わらない', () => {
  const storage = createStorage({ [STORY_KEY]: JSON.stringify(story()) });
  const before = storage.items[STORY_KEY];
  let state = openVersus(story(), storage, true);
  assert.equal(state.versus.ownKind, 'story');
  assert.equal(decodeTeam(state.versus.ownCode).team[0].name, '山田');
  state = versusAction(state, 'versus-next-own', { storage });
  assert.equal(state.versus.ownKind, 'helper');
  state = versusAction(versusAction(state, 'versus-next-own', { storage }), 'versus-foe', { week: 40, storage });
  assert.deepEqual([state.versus.ownKind, state.versus.rivalWeek], ['story', 40]);
  storage.setItem(VERSUS_KEY, JSON.stringify(versusAction(state, 'versus-prepare', { storage })));
  assert.equal(loadVersus(storage).screen, 'match_intro', '途中から開き直せる');
  assert.equal(storage.items[STORY_KEY], before);
});
