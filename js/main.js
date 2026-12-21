import {
  closeMissionResult,
  createHeroAndTeam,
  doEarlyReturn,
  doMission,
  resolveBomb,
  selectFront,
  upgradeHero,
} from './flow.js';
import { createInitialItems, useItem } from './items.js';
import {
  renderBaseScreen,
  renderBombScreen,
  renderCommandScreen,
  renderEndingScreen,
  renderMatchIntroScreen,
  renderMemberDetailScreen,
  renderMissionResultScreen,
  renderRosterScreen,
  renderSmokeInsertScreen,
  renderTitleScreen,
  renderUpgradeScreen,
} from './ui.js';

const SAVE_KEY = 'zensen_ijounashi_save_v1';

let state = createBlankState();

function createBlankState() {
  return {
    screen: 'title',
    prevScreen: 'base',
    hasSave: !!localStorage.getItem(SAVE_KEY),
    draftName: '前田',
    draftPos: '投',
    week: 1,
    tourWeeksLeft: 4,
    front: 'west',
    visitedFronts: [],
    stamina: 80,
    food: 60,
    morale: 60,
    rating: 40,
    luck: 3,
    points: 20,
    team: [],
    viewTab: 'team',
    items: createInitialItems(),
    activeSmoke: null,
    selectedMemberIndex: 0,
    lastMission: null,
    bombSafeIndex: 0,
    message: '',
  };
}

function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    state.hasSave = true;
    state.message = '記録を保存した。';
  } catch (e) {
    state.message = '保存に失敗した…';
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      state.message = '保存データが見つからない。';
      return false;
    }
    const parsed = JSON.parse(raw);
    const migrated = { ...createBlankState(), ...parsed, hasSave: true };
    if (!Array.isArray(migrated.items)) {
      migrated.items = createInitialItems();
    }
    if (!migrated.viewTab) {
      migrated.viewTab = 'team';
    }
    state = migrated;
    state.message = '記録を読み込んだ。';
    return true;
  } catch (e) {
    state.message = '読み込みに失敗した…';
    return false;
  }
}

function render() {
  const root = document.getElementById('app') || document.body;
  let body = '';

  switch (state.screen) {
    case 'title':
      body = renderTitleScreen(state);
      break;
    case 'command':
      body = renderCommandScreen(state);
      break;
    case 'base':
      body = renderBaseScreen(state);
      break;
    case 'mission_result':
      body = renderMissionResultScreen(state);
      break;
    case 'bomb':
      body = renderBombScreen(state);
      break;
    case 'upgrade':
      body = renderUpgradeScreen(state);
      break;
    case 'roster':
      body = renderRosterScreen(state);
      break;
    case 'member_detail':
      body = renderMemberDetailScreen(state);
      break;
    case 'smoke_insert':
      body = renderSmokeInsertScreen(state);
      break;
    case 'match_intro':
      body = renderMatchIntroScreen(state);
      break;
    case 'ending':
    case 'gameover':
      body = renderEndingScreen(state);
      break;
    default:
      body = renderTitleScreen(state);
      break;
  }

  root.innerHTML = body;
}

function handleAction(action, target) {
  switch (action) {
    case 'start-new': {
      const nameInput = document.getElementById('hero-name');
      const posInput = document.getElementById('hero-pos');
      const name = (nameInput && nameInput.value.trim()) || '前田';
      const pos = (posInput && posInput.value) || '投';
      const hadSave = !!localStorage.getItem(SAVE_KEY);
      state = createBlankState();
      state.hasSave = hadSave;
      state.team = createHeroAndTeam(name, pos);
      state.screen = 'command';
      state.message = `${name}（${pos}）よ、司令室へようこそ。最初の戦線を選べ！`;
      break;
    }

    case 'load-save': {
      if (loadState()) {
        if (!state.screen || state.screen === 'title') {
          state.screen = 'command';
        }
      }
      break;
    }

    case 'select-front': {
      const frontId = target.dataset.front;
      if (frontId) selectFront(state, frontId);
      break;
    }

    case 'early-return':
      doEarlyReturn(state);
      break;

    case 'mission': {
      const riskId = target.dataset.risk || 'normal';
      doMission(state, riskId);
      break;
    }

    case 'close-result':
      closeMissionResult(state);
      break;

    case 'bomb-choice': {
      const idx = Number(target.dataset.index ?? 0);
      resolveBomb(state, idx);
      break;
    }

    case 'goto-upgrade':
      state.prevScreen = state.screen;
      state.screen = 'upgrade';
      break;

    case 'upgrade': {
      const statKey = target.dataset.stat;
      if (statKey) upgradeHero(state, statKey);
      break;
    }

    case 'goto-roster':
      state.prevScreen = state.screen;
      state.screen = 'roster';
      break;

    case 'goto-roster-back':
      state.screen = 'roster';
      break;

    case 'switch-view-tab':
      state.viewTab = target.dataset.tab === 'items' ? 'items' : 'team';
      break;

    case 'open-member': {
      const idx = Number(target.dataset.index ?? 0);
      state.selectedMemberIndex = idx;
      state.screen = 'member_detail';
      break;
    }

    case 'use-item': {
      const itemId = target.dataset.item;
      if (itemId) useItem(state, itemId);
      break;
    }

    case 'close-smoke':
      state.activeSmoke = null;
      state.screen = 'roster';
      state.viewTab = 'items';
      break;

    case 'goto-prev':
      state.screen = state.prevScreen || 'base';
      break;

    case 'save-game':
      saveState();
      break;

    case 'finish-match-temp':
      state.week += 1;
      state.screen = 'command';
      state.message = '御前試合を終えて司令室に戻った。次の戦線を選べ！';
      break;

    case 'restart': {
      const hadSave = !!localStorage.getItem(SAVE_KEY);
      state = createBlankState();
      state.hasSave = hadSave;
      break;
    }

    case 'pad-b': {
      if (state.screen === 'smoke_insert') {
        state.activeSmoke = null;
        state.screen = 'roster';
        state.viewTab = 'items';
      } else if (state.screen === 'member_detail') {
        state.screen = 'roster';
      } else if (state.screen === 'roster' || state.screen === 'upgrade') {
        state.screen = state.prevScreen || 'base';
      }
      break;
    }

    default:
      break;
  }

  render();
}

document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;
  if (!action) return;
  handleAction(action, target);
});

render();
