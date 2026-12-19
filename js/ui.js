// flowの状態（View）を画面（DOM）に描画する。ここには試合や練習のルールを書かない。
import { STAT_KEYS, STAT_LABELS, TRAINING_MENUS, INNINGS, IMPORT_MAX_CHARS } from './config.js';
import { teamAverages, createOpponentTeam } from './data.js';

const OPPONENT_NAME = createOpponentTeam().name;

// HTMLに入れる文字列の記号を、安全な形にする。画面に出す文字列は、必ずこれを通す。
const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 平均は小数1桁、整数ならそのまま表示する
const fmt = n => (Number.isInteger(n) ? String(n) : n.toFixed(1));

function button(label, action, { menu = '', secondary = false } = {}) {
  const menuAttr = menu ? ` data-menu="${esc(menu)}"` : '';
  const cls = secondary ? 'btn secondary' : 'btn';
  return `<button type="button" class="${cls}" data-action="${action}"${menuAttr}>${esc(label)}</button>`;
}

// 画面の中だけで処理するボタン（flowには渡さない）
function uiButton(label, ui) {
  return `<button type="button" class="btn secondary" data-ui="${ui}">${esc(label)}</button>`;
}

// 本文とボタンを、1画面の形にまとめる。#save-status は、保存の失敗を出す場所。
function screen(body, actions) {
  return `<main class="screen">${body}<p class="status" id="save-status" role="status"></p></main><div class="actions">${actions.join('')}</div>`;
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

const noticeHtml = view => (view.notice ? `<p class="notice">${esc(view.notice)}</p>` : '');

function renderTitle(view) {
  const started = view.resume !== null;
  const record = started
    ? `<p>${esc(view.state.team.name)}　戦績 ${recordText(view.state.record)}</p>`
    : '';
  const actions = started
    ? [button('つづきから', 'CONTINUE'), button('はじめから', 'NEW_ASK', { secondary: true }),
      button('バックアップ', 'BACKUP', { secondary: true })]
    : [button('はじめる', 'START'), button('バックアップ', 'BACKUP', { secondary: true })];
  return screen(
    `<h1>灰色のグラウンド（仮）</h1><p class="muted">段階2 試作</p>${noticeHtml(view)}${record}`,
    actions);
}

function renderConfirmNew(view) {
  return screen(
    `<h2>はじめからにしますか？</h2>
     <p>いまの記録（${recordText(view.state.record)}）と、鍛えた能力が消えます。元に戻せません。</p>
     <p class="muted">先にバックアップでチームを書き出しておくと、チームだけは戻せます。</p>`,
    [button('やめる', 'NEW_NO'), button('消して、はじめから', 'NEW_YES', { secondary: true })]);
}

// 保存の保護の状況（ブラウザが、保存データを自動で消さないと約束しているか）
const PERSIST_TEXT = {
  granted: 'このブラウザは、保存データを消さないよう保護しています。',
  denied: '保存データが、ブラウザの判断で消えることがあります。バックアップを取っておくと安心です。',
  unsupported: '保存データが消えにくいかどうかを、このブラウザでは確認できません。',
  unknown: '保存データが消えにくいかどうかは、まだ確認できていません。',
};

function renderBackup(view, persist) {
  const exportBlock = view.exportText
    ? `<textarea id="export-text" class="mono" readonly rows="6" aria-label="書き出した文字列">${esc(view.exportText)}</textarea>
       ${uiButton('コピー', 'copy')}
       <p class="muted" id="copy-status" role="status"></p>
       <p class="muted">うまくコピーできないときは、文字列を長押しして「すべてを選択」→「コピー」を選びます。</p>`
    : '';
  return screen(
    `<h2>バックアップ</h2>
     <p>チームの名前と能力を、文字列にして書き出せます。メモなどに貼って保管してください。ブラウザの保存データが消えたときや、端末やアドレスが変わるときに、読み込んで戻せます。</p>
     <p class="muted">書き出すのはチームだけです。戦績と乱数の状態は含まれません。</p>
     ${noticeHtml(view)}
     ${button('チームを書き出す', 'EXPORT', { secondary: true })}
     ${exportBlock}
     <h2>読み込む</h2>
     <textarea id="import-text" class="mono" rows="4" placeholder="書き出した文字列を貼り付け" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="読み込む文字列">${esc(view.importText)}</textarea>
     ${button('読み込む', 'IMPORT_CHECK', { secondary: true })}
     <p class="muted" id="persist-status">${esc(PERSIST_TEXT[persist] || PERSIST_TEXT.unknown)}</p>
     ${button('保存データを消す', 'ERASE_ASK', { secondary: true })}`,
    [button('戻る', 'BACK', { secondary: true })]);
}

function renderConfirmImport(view) {
  return screen(
    `<h2>このチームを読み込みますか？</h2>
     <p>${esc(view.pendingImport.name)}</p>
     ${statTable(view.pendingImport)}
     <p>いまのチームの能力は、この内容に置き換わります。戦績は変わりません。</p>`,
    [button('やめる', 'IMPORT_NO'), button('この内容に置き換える', 'IMPORT_YES', { secondary: true })]);
}

function renderConfirmErase() {
  return screen(
    `<h2>保存データを消しますか？</h2>
     <p>チームも戦績も、すべて消えます。元に戻せません。</p>
     <p class="muted">先にバックアップでチームを書き出しましたか？</p>`,
    [button('やめる', 'ERASE_NO'), button('消す', 'ERASE_YES', { secondary: true })]);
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

function renderView(view, persist) {
  switch (view.screen) {
    case 'title': return renderTitle(view);
    case 'confirmNew': return renderConfirmNew(view);
    case 'backup': return renderBackup(view, persist);
    case 'confirmImport': return renderConfirmImport(view);
    case 'confirmErase': return renderConfirmErase();
    case 'training': return renderTraining(view);
    case 'trained': return renderTrained(view);
    case 'match': return renderMatch(view);
    default: return '';
  }
}

const SAVE_FAILED_TEXT = '自動保存に失敗しました。このまま閉じると、進行が戻ることがあります。バックアップでチームを書き出してください。';
const COPY_OK_TEXT = 'コピーしました。メモなどに貼り付けて保管してください。';
const COPY_NG_TEXT = 'コピーできませんでした。文字列を長押しして、すべてを選択してコピーしてください。';

// 既定のコピー。http のローカルサーバーでは navigator.clipboard が使えないので、選択して copy する方法にも対応する。
async function defaultCopyText(text) {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* 次の方法へ */ }
  try {
    const el = document.querySelector('#export-text');
    if (!el) return false;
    el.focus();
    el.select();
    el.setSelectionRange(0, text.length);   // iPhoneでは select() だけでは範囲が選ばれないことがある
    return document.execCommand('copy');
  } catch {
    return false;
  }
}

// rootに画面を描き、ボタンのタップをflowに渡す。
// 受け付けられなかった操作（連打など）は、再描画しない。
// 画面が切り替わった直後は、lockMsの間だけタップを無視する。
// （ダブルタップの2回目が、次の画面の同じ位置にあるボタン、たとえば「タイトルへ」を押すのを防ぐ）
// onChange(view, action): 受け付けた操作のあとに呼ぶ（保存など）。Promise が失敗したら、保存の失敗を画面に出す。
// copyText(text): 書き出した文字列のコピー。env.persist: 保存の保護状況（granted / denied / unsupported / unknown）。
export function mount(root, flow, {
  now = () => performance.now(), lockMs = 400, onChange = null, copyText = defaultCopyText, env = {},
} = {}) {
  let lockedUntil = -Infinity;
  let saveStatus = '';
  const persist = env.persist || 'unknown';

  const setText = (selector, text) => {
    const el = root.querySelector(selector);
    if (el) el.textContent = text;
  };
  const setSaveStatus = text => { saveStatus = text; setText('#save-status', text); };

  const draw = () => {
    // 描き直しで、貼り付け中の文字が消えないようにする
    const prev = root.querySelector('#import-text');
    const typed = prev ? prev.value : null;
    const view = flow.getView();
    root.innerHTML = renderView(view, persist);
    if (typed !== null && view.importText === '' && typed.length <= IMPORT_MAX_CHARS) {
      const el = root.querySelector('#import-text');
      if (el) el.value = typed;
    }
    setText('#save-status', saveStatus);
  };

  // 保存の結果を待つ。失敗したら #save-status の文字だけを更新する（画面全体は描き直さない）
  const notify = action => {
    if (!onChange) return;
    let result;
    try { result = Promise.resolve(onChange(flow.getView(), action)); } catch (e) { result = Promise.reject(e); }
    result.then(() => setSaveStatus(''), () => setSaveStatus(SAVE_FAILED_TEXT));
  };

  const copy = () => {
    const text = flow.getView().exportText;
    if (!text) return;
    Promise.resolve().then(() => copyText(text)).catch(() => false)
      .then(ok => setText('#copy-status', ok ? COPY_OK_TEXT : COPY_NG_TEXT));
  };

  root.addEventListener('click', e => {
    if (now() < lockedUntil) return;
    const btn = e.target.closest('[data-action],[data-ui]');
    if (!btn) return;
    if (btn.dataset.ui === 'copy') { copy(); return; }
    const action = { type: btn.dataset.action };
    if (btn.dataset.menu) action.menuId = btn.dataset.menu;
    if (action.type === 'IMPORT_CHECK') {
      const input = root.querySelector('#import-text');
      action.text = input ? input.value : '';
    }
    if (flow.dispatch(action)) {
      draw();
      lockedUntil = now() + lockMs;
      notify(action);
    }
  });
  draw();
}
