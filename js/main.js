import { INITIAL_STATE } from './config.js';
import { migrateState } from './migrate.js';
import {
  closeMissionResult,
  createHeroAndTeam,
  doEarlyReturn,
  doMission,
  resolveBomb,
  selectFront,
  upgradeHero,
} from './flow.js';
import {
  renderBaseScreen,
  renderBombScreen,
  renderCommandScreen,
  renderCreateHeroScreen,
  renderEndScreen,
  renderGbaControls,
  renderMissionResultScreen,
  renderRosterScreen,
  renderTopBar,
  renderUpgradeScreen,
} from './ui.js';

const STORAGE_KEY = 'haiiro.war.save.v4';

function createBlankState() {
  return {
    ...INITIAL_STATE,
    screen: 'create_hero',
    prevScreen: 'command',
    tourWeeksLeft: 4,
    points: 10,
    visitedFronts: [],
    message: '名前と守備位置を決めて入隊せよ！',
    lastMission: null,
    team: [],
  };
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createBlankState();
    const migrated = migrateState(JSON.parse(raw));
    if (!migrated) return createBlankState();
    if (typeof migrated.tourWeeksLeft !== 'number') migrated.tourWeeksLeft = 4;
    if (typeof migrated.points !== 'number') migrated.points = 10;
    if (!migrated.prevScreen) migrated.prevScreen = 'base';
    return migrated;
  } catch {
    return createBlankState();
  }
}

function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

let state = loadState();
let soundEnabled = false;
let draftName = 'パワポケ';
let draftPos = '投';

function renderMatchIntroScreen(s) {
  return `
    <section class="pawa-screen">
      <div class="pawa-stage stage-result">
        <div class="result-log">
          <div>第${s.week}週：方面軍司令官・御前試合！</div>
          <div style="margin-top:4px;">現在の部隊員：${(s.team || []).length}名（不足分は補充兵が合流済み）</div>
          <div style="margin-top:4px; color:#555;">※ 試合パートの詳細は次ステップで実装します。</div>
        </div>
      </div>
      <div class="pawa-msg-bar">
        <div class="pawa-msg-inner">${s.message || '司令官の前で勝利を見せろ！'}</div>
      </div>
      <div class="pawa-dock">
        <button class="pawa-tile-btn tile-wide" data-action="finish-match-temp">
          <span class="tile-char">御前試合を終えて戻る（仮）</span>
        </button>
      </div>
    </section>
  `;
}

function render() {
  const app = document.getElementById('app');
  if (!app) return;

  let body = '';
  switch (state.screen) {
    case 'create_hero':
      body = renderCreateHeroScreen(draftName, draftPos);
      break;
    case 'command':
      body = renderCommandScreen(state);
      break;
    case 'upgrade':
      body = renderUpgradeScreen(state);
      break;
    case 'bomb':
      body = renderBombScreen(state);
      break;
    case 'mission_result':
      body = renderMissionResultScreen(state);
      break;
    case 'roster':
      body = renderRosterScreen(state);
      break;
    case 'match_intro':
      body = renderMatchIntroScreen(state);
      break;
    case 'gameover':
      body = renderEndScreen(state, true);
      break;
    case 'ending':
      body = renderEndScreen(state, false);
      break;
    default:
      state.screen = 'base';
      body = renderBaseScreen(state);
      break;
  }

  app.innerHTML = `
    <div class="gba-shell">
      ${renderTopBar(soundEnabled)}
      <div class="gba-screen-bezel">
        ${body}
      </div>
      ${renderGbaControls()}
    </div>
  `;
}

function handleAction(action, target) {
  switch (action) {
    case 'toggle-sound':
      soundEnabled = !soundEnabled;
      break;
    case 'pick-pos': {
      const input = document.getElementById('hero-name-input');
      if (input) draftName = input.value.trim() || 'パワポケ';
      draftPos = target.dataset.pos || '投';
      break;
    }
    case 'start-game': {
      const input = document.getElementById('hero-name-input');
      const finalName = (input ? input.value.trim() : draftName) || 'パワポケ';
      state = createBlankState();
      state.team = createHeroAndTeam(finalName, draftPos);
      state.screen = 'command';
      state.message = `${finalName}（${draftPos}）、入隊完了！派遣先を選べ！`;
      break;
    }
    case 'select-front': {
      const frontId = target.dataset.front || 'south';
      selectFront(state, frontId);
      break;
    }
    case 'do-early-return':
      doEarlyReturn(state);
      break;
    case 'goto-upgrade':
      state.prevScreen = state.screen === 'command' ? 'command' : 'base';
      state.screen = 'upgrade';
      state.message = '上げる能力を選んでください。';
      break;
    case 'upgrade-hero': {
      const stat = target.dataset.stat;
      if (stat) upgradeHero(state, stat, 5);
      break;
    }
    case 'goto-roster':
      state.prevScreen = state.screen === 'command' ? 'command' : 'base';
      state.screen = 'roster';
      break;
    case 'goto-prev':
      state.screen = state.prevScreen || 'base';
      break;
    case 'manual-save': {
      const ok = saveState(state);
      state.message = ok ? '現在の進行状況をセーブしました！' : 'セーブに失敗しました…';
      break;
    }
    case 'do-mission': {
      const risk = target.dataset.risk || 'normal';
      doMission(state, risk);
      break;
    }
    case 'resolve-bomb': {
      const choice = Number(target.dataset.choice ?? 0);
      resolveBomb(state, choice);
      break;
    }
    case 'close-mission':
      closeMissionResult(state);
      break;
    case 'finish-match-temp':
      state.week += 1;
      state.screen = (state.tourWeeksLeft ?? 0) <= 0 ? 'command' : 'base';
      state.message = '御前試合を終えた。';
      break;
    case 'restart':
      state = createBlankState();
      break;
    default:
      return;
  }

  saveState(state);
  render();
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn || btn.disabled) return;
  handleAction(btn.dataset.action, btn);
});

render();