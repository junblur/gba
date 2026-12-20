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
  renderMemberDetailScreen,
  renderMissionResultScreen,
  renderRosterScreen,
  renderTopBar,
  renderUpgradeScreen,
} from './ui.js';

const STORAGE_KEY = 'haiiro.war.save.v5';

function createBlankState() {
  return {
    ...INITIAL_STATE,
    screen: 'create_hero',
    prevScreen: 'command',
    tourWeeksLeft: 4,
    points: 15,
    visitedFronts: [],
    selectedMemberIndex: 0,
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
    if (typeof migrated.points !== 'number') migrated.points = 15;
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
let cursorIndex = 0;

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
        <button class="pawa-tile-btn tile-wide is-cursor" data-action="finish-match-temp">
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
      body = renderCommandScreen(state, cursorIndex);
      break;
    case 'upgrade':
      body = renderUpgradeScreen(state);
      break;
    case 'bomb':
      body = renderBombScreen(state, cursorIndex);
      break;
    case 'mission_result':
      body = renderMissionResultScreen(state);
      break;
    case 'roster':
      body = renderRosterScreen(state);
      break;
    case 'member_detail':
      body = renderMemberDetailScreen(state);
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
      body = renderBaseScreen(state, cursorIndex);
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
    case 'pad-dir': {
      const dir = target.dataset.dir;
      const buttons = document.querySelectorAll('.pawa-dock .pawa-tile-btn');
      if (buttons.length > 0) {
        if (dir === 'right' || dir === 'down') {
          cursorIndex = (cursorIndex + 1) % buttons.length;
        } else {
          cursorIndex = (cursorIndex - 1 + buttons.length) % buttons.length;
        }
      }
      render();
      return;
    }
    case 'pad-a': {
      const activeBtn =
        document.querySelector('.pawa-dock .pawa-tile-btn.is-cursor') ||
        document.querySelector('.pawa-dock .pawa-tile-btn');
      if (activeBtn && !activeBtn.disabled) {
        handleAction(activeBtn.dataset.action, activeBtn);
      }
      return;
    }
    case 'pad-b': {
      if (state.screen === 'member_detail') {
        state.screen = 'roster';
      } else if (state.screen === 'roster' || state.screen === 'upgrade') {
        state.screen = state.prevScreen || 'base';
      }
      break;
    }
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
      cursorIndex = 0;
      state.message = `${finalName}（${draftPos}）、入隊完了！派遣先を選べ！`;
      break;
    }
    case 'select-front': {
      const frontId = target.dataset.front || 'south';
      selectFront(state, frontId);
      cursorIndex = 0;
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
      if (stat) upgradeHero(state, stat);
      break;
    }
    case 'goto-roster':
      state.prevScreen = state.screen === 'command' ? 'command' : 'base';
      state.screen = 'roster';
      break;
    case 'open-member':
      state.selectedMemberIndex = Number(target.dataset.index ?? 0);
      state.screen = 'member_detail';
      break;
    case 'goto-roster-back':
      state.screen = 'roster';
      break;
    case 'goto-prev':
      state.screen = state.prevScreen || 'base';
      cursorIndex = 0;
      break;
    case 'manual-save': {
      const ok = saveState(state);
      state.message = ok ? '現在の進行状況をセーブしました！' : 'セーブに失敗しました…';
      break;
    }
    case 'do-mission': {
      const risk = target.dataset.risk || 'normal';
      doMission(state, risk);
      cursorIndex = 0;
      break;
    }
    case 'resolve-bomb': {
      const choice = Number(target.dataset.choice ?? 0);
      resolveBomb(state, choice);
      cursorIndex = 0;
      break;
    }
    case 'close-mission':
      closeMissionResult(state);
      cursorIndex = 0;
      break;
    case 'finish-match-temp':
      state.week += 1;
      state.screen = (state.tourWeeksLeft ?? 0) <= 0 ? 'command' : 'base';
      state.message = '御前試合を終えた。';
      cursorIndex = 0;
      break;
    case 'restart':
      state = createBlankState();
      cursorIndex = 0;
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