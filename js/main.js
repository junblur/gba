import { INITIAL_STATE, STATUS_DEFAULT } from './config.js';
import { migrateState } from './migrate.js';
import {
  closeMissionResult,
  doMaintain,
  doMission,
  doRest,
} from './flow.js';
import {
  renderBaseScreen,
  renderMapScreen,
  renderMissionResultScreen,
  renderMissionScreen,
  renderRosterScreen,
  renderTopBar,
} from './ui.js';

const STORAGE_KEY = 'haiiro.war.save.v3';

// 初期の仮部隊データ（セーブが無いとき用）
function createInitialState() {
  return {
    ...INITIAL_STATE,
    screen: 'base',
    message: '今週の行動を選んでください。',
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
    return migrated || createInitialState();
  } catch {
    return createInitialState();
  }
}

function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 保存できなくても進行は止めない
  }
}

let state = loadState();
let soundEnabled = false;

function renderMatchIntroScreen(s) {
  return `
    <section class="gba-window">
      <div class="gba-header">
        <span>定期試合（第${s.week}週）</span>
        <span>将軍視察試合</span>
      </div>
      <div style="padding:10px; font-weight:700; font-size:12px;">
        <div>10週ごとの将軍視察試合の日が来た！</div>
        <div style="margin-top:4px; color:#555;">※ 試合パートの接続は次ステップで実装します。</div>
      </div>
      <div class="cmd-grid">
        <button class="cmd-btn full" data-action="finish-match-temp">
          <span class="cursor">▶</span>
          <span>試合を終えて拠点へ戻る（仮）</span>
        </button>
      </div>
    </section>
    <div class="msg-window">
      <div class="face-slot" aria-hidden="true">顔</div>
      <div class="msg-text">${s.message || '健闘を祈る！'}</div>
    </div>
  `;
}

function render() {
  const app = document.getElementById('app');
  if (!app) return;

  let body = '';
  switch (state.screen) {
    case 'mission':
      body = renderMissionScreen(state);
      break;
    case 'mission_result':
      body = renderMissionResultScreen(state);
      break;
    case 'roster':
      body = renderRosterScreen(state);
      break;
    case 'map':
      body = renderMapScreen(state);
      break;
    case 'match_intro':
      body = renderMatchIntroScreen(state);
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
    case 'goto-base':
      state.screen = 'base';
      state.message = '今週の行動を選んでください。';
      break;
    case 'goto-mission':
      state.screen = 'mission';
      break;
    case 'goto-roster':
      state.screen = 'roster';
      break;
    case 'goto-map':
      state.screen = 'map';
      break;
    case 'do-rest':
      doRest(state);
      break;
    case 'do-maintain':
      doMaintain(state);
      break;
    case 'do-mission': {
      const risk = target.dataset.risk || 'normal';
      doMission(state, risk);
      break;
    }
    case 'close-mission':
      closeMissionResult(state);
      break;
    case 'finish-match-temp':
      state.week += 1;
      state.screen = 'base';
      state.message = '視察試合を終え、拠点に戻った。';
      break;
    default:
      return;
  }

  saveState(state);
  render();
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  handleAction(btn.dataset.action, btn);
});

render();