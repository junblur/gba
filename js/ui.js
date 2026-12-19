// flowの状態（View）を画面（DOM）に描画する。ここには試合や練習のルールを書かない。
import { STAT_KEYS, STAT_LABELS, TRAINING_MENUS, INNINGS } from './config.js';
import { teamAverages, createOpponentTeam } from './data.js';

const OPPONENT_NAME = createOpponentTeam().name;

// HTMLに入れる文字列の記号を、安全な形にする
const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 平均は小数1桁、整数ならそのまま表示する
const fmt = n => (Number.isInteger(n) ? String(n) : n.toFixed(1));

function button(label, action, { menu = '', secondary = false } = {}) {
  const menuAttr = menu ? ` data-menu="${esc(menu)}"` : '';
  const cls = secondary ? 'btn secondary' : 'btn';
  return `<button type="button" class="${cls}" data-action="${action}"${menuAttr}>${esc(label)}</button>`;
}

// 本文とボタンを、1画面の形にまとめる
function screen(body, actions) {
  return `<main class="screen">${body}</main><div class="actions">${actions.join('')}</div>`;
}

function recordText(r) {
  return `${r.win}勝${r.lose}敗${r.draw}分`;
}

function statTable(team) {
  const a = teamAverages(team);
  const rows = STAT_KEYS.map(k =>
    `<tr><td>${esc(STAT_LABELS[k])}</td><td class="num">${fmt(a[k])}</td></tr>`).join('');
  return `<table>${rows}</table>`;
}

function renderTitle() {
  return screen(
    `<h1>灰色のグラウンド（仮）</h1><p class="muted">段階1 試作</p>`,
    [button('はじめる', 'START')]);
}

function renderTraining(view) {
  const { state } = view;
  const menus = Object.entries(TRAINING_MENUS).map(([id, m]) =>
    button(m.label, 'TRAIN', { menu: id }));
  return screen(
    `<h2>${esc(state.team.name)}</h2>
     <p>戦績 ${recordText(state.record)}</p>
     ${statTable(state.team)}
     <p class="muted">練習を1つ選ぶと、そのあと試合です。</p>`,
    [...menus, button('タイトルへ', 'TITLE', { secondary: true })]);
}

function renderTrained(view) {
  const t = view.trained;
  const menu = TRAINING_MENUS[t.menuId];
  const before = teamAverages(t.before), after = teamAverages(t.after);
  const rows = menu.stats.map(k =>
    `<tr><td>${esc(STAT_LABELS[k])}</td><td class="num">${fmt(before[k])} → ${fmt(after[k])}</td></tr>`).join('');
  const gain = t.gain > 0 ? `+${t.gain}` : '変化なし';
  return screen(
    `<h2>${esc(menu.label)}</h2>
     <p class="result-label">${esc(t.label)}${t.resultId === 'great' ? '！' : ''}</p>
     <p>${esc(gain)}</p>
     <table>${rows}</table>`,
    [button('試合へ', 'PLAY')]);
}

function renderScoreboard(match, ownName) {
  const head = Array.from({ length: INNINGS }, (_, i) => `<th>${i + 1}</th>`).join('');
  const row = (label, scores, total) =>
    `<tr><td>${label}</td>${scores.map(s => `<td>${s}</td>`).join('')}<td>${total}</td></tr>`;
  return `<table class="score">
    <tr><th></th>${head}<th>計</th></tr>
    ${row('自', match.innings.away, match.score.away)}
    ${row('相', match.innings.home, match.score.home)}
  </table>
  <p class="muted">自: ${esc(ownName)}（表）／相: ${esc(OPPONENT_NAME)}（裏）</p>`;
}

function renderMatch(view) {
  const { match, state } = view;
  const verdict = { away: '勝ち', home: '負け', draw: '引き分け' }[match.winner];
  const highlights = match.highlights.length
    ? `<ul class="plain">${match.highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul>`
    : `<p>両チームとも、得点なし。</p>`;
  return screen(
    `<h2>${esc(state.team.name)} ${match.score.away} - ${match.score.home} ${esc(OPPONENT_NAME)}</h2>
     <p class="result-label">${verdict}</p>
     ${renderScoreboard(match, state.team.name)}
     <h2>得点の場面</h2>
     ${highlights}
     <p>戦績 ${recordText(state.record)}</p>`,
    [button('次の練習へ', 'NEXT'), button('タイトルへ', 'TITLE', { secondary: true })]);
}

function renderView(view) {
  switch (view.screen) {
    case 'title': return renderTitle();
    case 'training': return renderTraining(view);
    case 'trained': return renderTrained(view);
    case 'match': return renderMatch(view);
    default: return '';
  }
}

// rootに画面を描き、ボタンのタップをflowに渡す。
// 受け付けられなかった操作（連打など）は、再描画しない。
// 画面が切り替わった直後は、lockMsの間だけタップを無視する。
// （ダブルタップの2回目が、次の画面の同じ位置にあるボタン、たとえば「タイトルへ」を押すのを防ぐ）
export function mount(root, flow, { now = () => performance.now(), lockMs = 400 } = {}) {
  let lockedUntil = -Infinity;
  const draw = () => { root.innerHTML = renderView(flow.getView()); };
  root.addEventListener('click', e => {
    if (now() < lockedUntil) return;
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = { type: btn.dataset.action };
    if (btn.dataset.menu) action.menuId = btn.dataset.menu;
    if (flow.dispatch(action)) {
      draw();
      lockedUntil = now() + lockMs;
    }
  });
  draw();
}
