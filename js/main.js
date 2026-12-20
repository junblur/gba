import { INITIAL_STATE, STATUS_DEFAULT } from './config.js';
import { migrateState } from './migrate.js';
import {
  closeMissionResult,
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
  renderEndScreen,
  renderMissionResultScreen,
  renderRosterScreen,
  renderTopBar,
  renderUpgradeScreen,
} from './ui.js';

const STORAGE_KEY = 'haiiro.war.save.v3';

function createInitialState() {
  return {
    ...INITIAL_STATE,
    screen: 'command',
    prevScreen: 'command',
    tourWeeksLeft: 4,
    points: 10, // 最初から少しだけ経験点あり
    visitedFronts: [],
    message: '司令室へようこそ。派遣先（4週間）を選べ！',
    lastMission: null,
    team: [
      { id: 'p1', name: '森下 剛', pos: '投', velocity: 45, control: 50, status: STATUS_DEFAULT, abilities: [] },
      { id: 'p2', name: '高峰 勇', pos: '捕', meet: 45, power: 48, speed: 40, defense: 46, status: STATUS_DEFAULT, abilities: [] },
      { id: 'p3', name: '佐伯 誠', pos: '一', meet: 44, power: 52, speed: 42, defense: 40, status: STATUS_DEFAULT, abilities: [] },
      { id: 'p4', name: '黒田 健', pos: '遊', meet: 47, power: 40, speed: 54, defense: 48, status: STATUS_DEFAULT, abilities: [] },
      { id: 'p5', name: '神谷 蓮', pos: '外', meet: 46, power: 44, speed: 52, defense: 44, status: STATUS_DEFAULT, abilities: [] },
    ],
  };
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const migrated = migrateState(JSON.parse(raw));
    if (!migrated) return createInitialState();
    if (typeof migrated.tourWeeksLeft !== 'number') migrated.tourWeeksLeft = 4;
    if (typeof migrated.points !== 'number') migrated.points = 10;
    if (!migrated.prevScreen) migrated.prevScreen = 'base';
    return migrated;
  } catch {
    return createInitialState();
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

function renderMatchIntroScreen(s) {
  return `
    <section class="pawa-screen">
      <div class="pawa-stage stage-result">
        <div class="result-log">
          <div>第${s.week}週：将軍視察試合の日が来た！</div>
          <div style="margin-top:4px; color:#555;">※ 試合パートの接続は次ステップで実装します。</div>
        </div>
      </div>
      <div class="pawa-msg-bar">
        <div class="pawa-msg-inner">${s.message || '健闘を祈る！'}</div>
      </div>
      <div class="pawa-dock">
        <button class="pawa-tile-btn tile-wide" data-action="finish-match-temp">
          <span class="tile-char">試合を終えて戦線へ戻る（仮）</span>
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
    <div class="app-shell">
      ${renderTopBar(soundEnabled)}
      ${body}
    </div>
  `;
}

function handleAction(action, target) {
  switch (action) {
    case 'toggle-sound':
      soundEnabled = !soundEnabled;
      break;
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
      if (stat) upgradeHero(state, stat, 5, 2);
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
      state.message = '視察試合を終えた。';
      break;
    case 'restart':
      state = createInitialState();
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