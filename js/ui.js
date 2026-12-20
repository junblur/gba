// flowの状態（View）を画面（DOM）に描画する。ここには試合や練習のルールを書かない。
import { STAT_KEYS, STAT_LABELS, TRAINING_MENUS, TRAINING_TABLE, INNINGS, IMPORT_MAX_CHARS } from './config.js';
import { teamAverages, createOpponentTeam } from './data.js';
import { trainingCue, resultJingle } from './sound.js';
import { rankIndex, rankLabel } from './rank.js';

const OPPONENT_NAME = createOpponentTeam().name;

// HTMLに入れる文字列の記号を、安全な形にする。画面に出す文字列は、必ずこれを通す。
const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 平均は小数1桁、整数ならそのまま表示する
const fmt = n => (Number.isInteger(n) ? String(n) : n.toFixed(1));

// tone: 色（gold 進む、blue、green、orange、red 取り消せない操作、gray 戻る）。指定がなければ、secondary は灰、それ以外は金。
// wide: ボタンの列の2列ぶんを使う（確認の画面など）。
const TONES = new Set(['gold', 'blue', 'green', 'orange', 'red', 'gray']);
const toneOf = (tone, fallback) => (TONES.has(tone) ? tone : fallback);

function button(label, action, { menu = '', secondary = false, icon = '', tone = '', wide = false } = {}) {
  const menuAttr = menu ? ` data-menu="${esc(menu)}"` : '';
  const cls = ['btn', `tone-${toneOf(tone, secondary ? 'gray' : 'gold')}`, secondary && 'secondary', wide && 'wide'].filter(Boolean).join(' ');
  // 小さな絵（canvas）は、js/scene.js が描く。絵が壊れていても、文字のボタンは使える
  const pic = icon ? `<canvas class="icon" width="16" height="16" data-icon="${esc(icon)}" aria-hidden="true"></canvas>` : '';
  return `<button type="button" class="${cls}" data-action="${action}"${menuAttr}>${pic}${esc(label)}</button>`;
}

// 場面の窓（240x160のドット絵）。絵の選び方は data- 属性で渡し、描くのは js/scene.js（mount の paint）。
// attrs: scene（camp|field）、hero（主人公の表情）、opp（他部隊を出す）、own・rival（得点板）。null は出さない。
function sceneHtml(attrs, label) {
  const data = Object.entries(attrs)
    .filter(([, v]) => v !== null && v !== undefined)
    .map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
  return `<div class="scene-wrap"><canvas class="scene" width="240" height="160" role="img" aria-label="${esc(label)}"${data}></canvas></div>`;
}

// 表にあるキーだけを引く（保存データに知らない値があっても、基本の表情にする）
const pick = (table, key, fallback) => (Object.prototype.hasOwnProperty.call(table, key) ? table[key] : fallback);
const TRAINED_FACE = { great: 'kiai', good: 'smirk', fail: 'shock' };
const MATCH_FACE = { away: 'kiai', home: 'cry', draw: 'base' };
// 結果の帯の色の選び方（style.css の .result-label[data-w]）。知らない値は不首尾と同じ灰
const RESULT_BAND = { great: 'great', good: 'good', fail: 'fail' };
const WINNER_BAND = { away: 'away', home: 'home', draw: 'draw' };

// 画面の中だけで処理するボタン（flowには渡さない）
function uiButton(label, ui, { tone = 'gray' } = {}) {
  return `<button type="button" class="btn tone-${toneOf(tone, 'gray')}" data-ui="${ui}">${esc(label)}</button>`;
}

// ランクバッジ（S〜G。js/rank.js）。色は style.css の .rank[data-g]。文字だけでも段階が分かる
function rankBadge(value) {
  const label = rankLabel(value);
  return `<span class="rank" data-g="${rankIndex(value)}" role="img" aria-label="等級 ${label}">${label}</span>`;
}

// 羊皮紙のカード。title があれば、上に見出しの帯を付ける
const card = (inner, { title = '', cls = '' } = {}) =>
  `<section class="${cls ? `card ${cls}` : 'card'}">${title ? `<p class="card-title">${esc(title)}</p>` : ''}${inner}</section>`;

// 場面のない画面（確認、バックアップなど）の窓には、宿営地に立つ主人公を出す
const defaultScene = () => sceneHtml({ scene: 'camp', hero: 'base' }, '宿営地に立つ主人公');

// 1画面の形にまとめる。本体（.shell）の中に、額縁つきの窓（.bezel）と、本文パネル（.panel。本文とボタンの列）を置く。
// 額縁の電源ランプと印字は飾りで、押せない。#save-status は、保存の失敗を出す場所。
function screen(body, actions, scene = defaultScene()) {
  return `<div class="shell"><header class="bezel"><span class="lamp" aria-hidden="true"></span><p class="print" aria-hidden="true">外野戦線異状なし</p>${scene}</header>`
    + `<div class="panel"><main class="screen">${body}<p class="status" id="save-status" role="status"></p></main><div class="actions">${actions.join('')}</div></div></div>`;
}

function recordText(r) {
  return `${r.win}勝${r.lose}敗${r.draw}分`;
}

// 部隊の能力（打撃系は9人の平均、球威と制球は投手）。ラベル、ランクバッジ、数値を1行にして、2列に並べる
function statList(team) {
  const a = teamAverages(team);
  const rows = STAT_KEYS.map(k =>
    `<li class="stat"><span class="stat-name">${esc(STAT_LABELS[k])}</span>${rankBadge(a[k])}<span class="num">${fmt(a[k])}</span></li>`).join('');
  return `<ul class="stats">${rows}</ul>`;
}

// 第N週 = 試合数 + 1（1週 = 訓練1回 + 試合1回）。戦績の項目から出した値で、専用の項目はまだない（4aで本物の週に置き換える）
const weekOf = r => ['win', 'lose', 'draw'].reduce((n, k) => n + (Number.isFinite(r[k]) ? r[k] : 0), 0) + 1;

// 部隊の帯（部隊名、第N週、戦績）
const unitCard = state =>
  `<section class="card unit"><h2 class="name">${esc(state.team.name)}</h2><span class="chip">第${weekOf(state.record)}週</span><span class="chip">戦績 ${recordText(state.record)}</span></section>`;

const noticeHtml = view => (view.notice ? `<p class="notice">${esc(view.notice)}</p>` : '');

function renderTitle(view) {
  const started = view.resume !== null;
  const record = started
    ? `<p>${esc(view.state.team.name)}　戦績 ${recordText(view.state.record)}</p>`
    : '';
  const actions = started
    ? [button('原隊復帰', 'CONTINUE', { wide: true }), button('入隊し直す', 'NEW_ASK', { secondary: true }),
      button('バックアップ', 'BACKUP', { secondary: true })]
    : [button('入隊', 'START', { wide: true }), button('バックアップ', 'BACKUP', { secondary: true, wide: true })];
  return screen(
    card(`<h1>外野戦線異状なし</h1><p class="muted">GBA風UI版 v1</p>${noticeHtml(view)}${record}`),
    actions);
}

function renderConfirmNew(view) {
  return screen(
    card(`<h2>入隊し直しますか？</h2>
     <p>いまの記録（${recordText(view.state.record)}）と、鍛えた能力が消えます。元に戻せません。</p>
     <p class="muted">先にバックアップで部隊を書き出しておくと、部隊だけは戻せます。</p>`),
    [button('やめる', 'NEW_NO', { secondary: true, wide: true }), button('消して、入隊し直す', 'NEW_YES', { tone: 'red', wide: true })]);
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
       ${uiButton('コピー', 'copy', { tone: 'blue' })}
       <p class="muted" id="copy-status" role="status"></p>
       <p class="muted">うまくコピーできないときは、文字列を長押しして「すべてを選択」→「コピー」を選びます。</p>`
    : '';
  return screen(
    card(`<h2>バックアップ</h2>
     <p>部隊の名前と能力を、文字列にして書き出せます。メモなどに貼って保管してください。ブラウザの保存データが消えたときや、端末やアドレスが変わるときに、読み込んで戻せます。</p>
     <p class="muted">書き出すのは部隊だけです。戦績と乱数の状態は含まれません。</p>
     ${noticeHtml(view)}
     ${button('部隊を書き出す', 'EXPORT', { tone: 'blue' })}
     ${exportBlock}
     <h2>読み込む</h2>
     <textarea id="import-text" class="mono" rows="4" placeholder="書き出した文字列を貼り付け" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="読み込む文字列">${esc(view.importText)}</textarea>
     ${button('読み込む', 'IMPORT_CHECK', { tone: 'blue' })}
     <p class="muted" id="persist-status">${esc(PERSIST_TEXT[persist] || PERSIST_TEXT.unknown)}</p>
     ${button('保存データを消す', 'ERASE_ASK', { tone: 'red' })}`),
    [button('戻る', 'BACK', { secondary: true })]);
}

function renderConfirmImport(view) {
  return screen(
    card(`<h2>この部隊を読み込みますか？</h2>
     <p>${esc(view.pendingImport.name)}</p>
     ${statList(view.pendingImport)}
     <p>いまの部隊の能力は、この内容に置き換わります。戦績は変わりません。</p>`),
    [button('やめる', 'IMPORT_NO', { secondary: true, wide: true }), button('この内容に置き換える', 'IMPORT_YES', { tone: 'orange', wide: true })]);
}

function renderConfirmErase() {
  return screen(
    card(`<h2>保存データを消しますか？</h2>
     <p>部隊も戦績も、すべて消えます。元に戻せません。</p>
     <p class="muted">先にバックアップで部隊を書き出しましたか？</p>`),
    [button('やめる', 'ERASE_NO', { secondary: true, wide: true }), button('消す', 'ERASE_YES', { tone: 'red', wide: true })]);
}

// 訓練メニューの色（打撃=橙、走塁・守備=緑、投球=青）
const MENU_TONE = { batting: 'orange', defense: 'green', pitching: 'blue' };

function renderTraining(view) {
  const { state } = view;
  const menus = Object.entries(TRAINING_MENUS).map(([id, m]) =>
    button(m.label, 'TRAIN', { menu: id, icon: id, tone: pick(MENU_TONE, id, 'blue') }));
  return screen(
    `${unitCard(state)}${card(statList(state.team), { title: '部隊の能力' })}
     <p class="hint">訓練を1つ選ぶと、そのあと試合です。</p>`,
    [...menus, button('営門へ', 'TITLE', { secondary: true })]);
}

// 訓練の結果の言葉。保存された文字（古い版の言葉のことがある）ではなく、いまの表の言葉を出す。表にない印なら、保存された文字を出す
function resultLabel(t) {
  const row = TRAINING_TABLE.find(r => r.id === t.resultId);
  return row ? row.label : t.label;
}

function renderTrained(view) {
  const t = view.trained;
  const menu = TRAINING_MENUS[t.menuId];
  const before = teamAverages(t.before), after = teamAverages(t.after);
  const rows = menu.stats.map(k =>
    `<li class="stat"><span class="stat-name">${esc(STAT_LABELS[k])}</span>${rankBadge(before[k])}<span class="num">${fmt(before[k])}</span>`
    + `<span class="arrow" aria-hidden="true">→</span>${rankBadge(after[k])}<span class="num">${fmt(after[k])}</span></li>`).join('');
  const gain = t.gain > 0 ? `+${t.gain}` : '変化なし';
  return screen(
    `<p data-w="${pick(RESULT_BAND, t.resultId, 'fail')}" class="result-label">${esc(resultLabel(t))}${t.resultId === 'great' ? '！' : ''}</p>
     ${card(`<p>${esc(gain)}</p><ul class="stats one">${rows}</ul>`, { title: menu.label })}`,
    [button('試合へ', 'PLAY')],
    sceneHtml({ scene: 'camp', hero: pick(TRAINED_FACE, t.resultId, 'base') }, '訓練の結果に応じた主人公の表情'));
}

function renderScoreboard(match, ownName) {
  const head = Array.from({ length: INNINGS }, (_, i) => `<th>${i + 1}</th>`).join('');
  const row = (label, scores, total) =>
    `<tr><td>${label}</td>${scores.map(s => `<td>${s}</td>`).join('')}<td>${total}</td></tr>`;
  return `<table class="score">
    <tr><th></th>${head}<th>計</th></tr>
    ${row('自', match.innings.away, match.score.away)}
    ${row('他', match.innings.home, match.score.home)}
  </table>
  <p class="muted">自: ${esc(ownName)}（表）／他: ${esc(OPPONENT_NAME)}（裏）</p>`;
}

function renderMatch(view) {
  const { match, state } = view;
  const verdict = { away: '勝利', home: '敗北', draw: '引き分け' }[match.winner];
  const highlights = match.highlights.length
    ? `<ul class="plain">${match.highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul>`
    : `<p>両部隊とも、得点なし。</p>`;
  const scene = sceneHtml({
    scene: 'field', hero: pick(MATCH_FACE, match.winner, 'base'), opp: '1', own: match.score.away, rival: match.score.home,
  }, '密林の球場で向かい合う、主人公の部隊と他部隊。得点板つき');
  return screen(
    `<p data-w="${pick(WINNER_BAND, match.winner, 'draw')}" class="result-label">${verdict}</p>
     ${card(`<h2>${esc(state.team.name)} ${match.score.away} - ${match.score.home} ${esc(OPPONENT_NAME)}</h2>${renderScoreboard(match, state.team.name)}`)}
     ${card(highlights, { title: '得点の場面' })}
     <p class="hint">戦績 ${recordText(state.record)}</p>`,
    [button('次の訓練へ', 'NEXT'), button('営門へ', 'TITLE', { secondary: true })],
    scene);
}

// 試合直後の再生の画面。絵は canvas[data-replay]（replay が描く）、文字は #replay-head（回・アウト・走者）と #replay-body（打者と結果）。
// 「次の練習へ」「タイトルへ」は出さない（再生が終わるか、とばすと、結果の画面になる）。
const SPEED_LABEL = { 1: '駆け足', 2: '並足' };
function renderReplay(speed) {
  const pic = `<div class="scene-wrap"><canvas class="scene" width="240" height="160" role="img" aria-label="試合の再生" data-replay="1"></canvas></div>`;
  return screen(
    card(`<p class="replay-head" id="replay-head"></p><p class="replay-body" id="replay-body"></p>`, { title: '戦況' }),
    [uiButton('省略', 'skip', { tone: 'orange' }), uiButton(SPEED_LABEL[speed], 'speed', { tone: 'blue' })],
    pic);
}

// 音の入／切ボタン。音の部品（sound）を渡したときだけ、どの画面の本文の終わり（保存の失敗を出す場所の前）に出す。
// 先頭は場面の窓が画面の端まで広がる場所なので避ける。文字は押すたびに、その場で書き換える。
const soundLabel = on => (on ? '音：入' : '音：切');
const soundRow = on =>
  `<p class="sound-row"><button type="button" class="btn tone-gray sound-btn" data-ui="sound">${soundLabel(on)}</button></p>`;
// 「決定」の音を鳴らす操作。そのほかのボタンは「タップ」の音
const DECIDE_ACTIONS = new Set(['START', 'CONTINUE', 'TRAIN', 'PLAY']);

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

const SAVE_FAILED_TEXT = '自動保存に失敗しました。このまま閉じると、進行が戻ることがあります。バックアップで部隊を書き出してください。';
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
// paint(root): 描き直したあとに呼ぶ（canvas に絵を貼る。js/scene.js の paintAll）。例外は握りつぶし、操作は止めない。
// makeReplay({canvas, log, names, onCaption, onDone}) → {start, skip, setSpeed, stop, redraw}: 試合直後の再生（js/replay.js）を作る。
//   渡さないときは、再生せず、すぐ結果の画面を出す。再生の作成・開始が失敗しても、結果の画面になる。
//   端末の「視差効果を減らす」設定は見ない（その設定でも再生は出す。本人の希望。段階3c v2）。
// sound: 効果音の部品（js/audio.js の createAudio の戻り値: isOn / setOn / play / stop）。渡さなければ、音のボタンも音もない。
//   音の部品が例外を出しても、画面と操作は止めない。
// 戻り値の repaint(): 画面は変えずに、絵だけを描き直す（画面の大きさが変わったとき用。再生中は再生のコマも）。
export function mount(root, flow, {
  now = () => performance.now(), lockMs = 400, onChange = null, copyText = defaultCopyText, env = {}, paint = null,
  makeReplay = null, sound = null,
} = {}) {
  let lockedUntil = -Infinity;
  let saveStatus = '';
  const persist = env.persist || 'unknown';
  let active = null;      // 再生中なら { replay } の札。終わった再生からの遅れた通知を、この札で見分けて無視する
  let speed = 1;
  let announced = false;  // 今のタップで、結果の音（試合の勝敗）をもう鳴らしたか

  // 音の部品の呼び出し。例外は握りつぶす（音が鳴らないだけで、画面と操作は止めない）
  const withSound = fn => { if (!sound) return undefined; try { return fn(sound); } catch { return undefined; } };
  const play = name => { if (name) withSound(s => s.play(name)); };
  const soundOn = () => !!withSound(s => s.isOn());
  const playMatchResult = () => {
    const v = flow.getView();
    if (v.screen === 'match' && v.match && !v.replayPending) { announced = true; play(resultJingle(v.match.winner)); }
  };

  const setText = (selector, text) => {
    const el = root.querySelector(selector);
    if (el) el.textContent = text;
  };
  const setSaveStatus = text => { saveStatus = text; setText('#save-status', text); };

  const repaint = () => {
    if (active && active.replay) { try { active.replay.redraw(); } catch { /* 再生のコマが描けなくても、続ける */ } }
    if (!paint) return;
    try { paint(root); } catch { /* 絵が描けなくても、文字の画面と操作は使える */ }
  };

  const canReplay = view => !!makeReplay
    && !!view.match && Array.isArray(view.match.log) && view.match.log.length > 0;

  // 再生を終わらせて、結果の画面を出す。札が合わない（もう終わった再生）なら何もしない。
  // 結果の画面の「次の練習へ」を、とばしたタップの続きで押さないよう、しばらくタップを受け付けない。
  const endReplay = token => {
    if (active !== token) return;
    active = null;
    flow.dispatch({ type: 'REPLAY_DONE' });
    draw();
    lockedUntil = now() + lockMs;
    playMatchResult();
  };

  const startReplay = view => {
    const token = { replay: null };
    active = token;
    try {
      const canvas = root.querySelector('canvas[data-replay]');
      token.replay = makeReplay({
        canvas, log: view.match.log,
        names: { away: view.state.team.name, home: OPPONENT_NAME },
        onCaption: ({ head, body }) => { setText('#replay-head', head); setText('#replay-body', body); },
        onDone: () => endReplay(token),
        onCue: name => { if (active === token) play(name); },   // 終わった再生の合図は鳴らさない
      });
      token.replay.start();
    } catch {
      endReplay(token);        // 作れない・始められないときは、再生を飛ばして結果の画面へ
    }
  };

  function draw() {
    // 画面を作り直すときは、前の再生の札を捨てる（その再生からの遅れた通知を無視する）
    active = null;
    // 描き直しで、貼り付け中の文字が消えないようにする
    const prev = root.querySelector('#import-text');
    const typed = prev ? prev.value : null;
    let view = flow.getView();
    // 再生できない環境（再生の部品がない、記録がない）では、再生を飛ばして結果の画面にする
    if (view.screen === 'match' && view.replayPending && !canReplay(view)) {
      flow.dispatch({ type: 'REPLAY_DONE' });
      view = flow.getView();
    }
    const replaying = view.screen === 'match' && view.replayPending;
    if (replaying) speed = 1;
    const html = replaying ? renderReplay(speed) : renderView(view, persist);
    root.innerHTML = sound
      ? html.replace('<p class="status"', () => `${soundRow(soundOn())}<p class="status"`)
      : html;
    if (typed !== null && view.importText === '' && typed.length <= IMPORT_MAX_CHARS) {
      const el = root.querySelector('#import-text');
      if (el) el.value = typed;
    }
    setText('#save-status', saveStatus);
    repaint();
    if (replaying) startReplay(view);
  }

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

  // 押した音の入／切を変える。画面は描き直さない（再生中でも再生を作り直さない）。入にしたときだけ、確認の音を鳴らす。
  const toggleSound = btn => {
    if (!sound) return;
    withSound(s => s.setOn(!s.isOn()));
    const on = soundOn();
    btn.textContent = soundLabel(on);
    if (on) play('tap');
  };

  // 受け付けた操作に鳴らす音。練習の結果と、再生なしの試合の結果は、その結果の音。それ以外は決定／タップ。
  const soundFor = action => {
    const v = flow.getView();
    if (action.type === 'TRAIN' && v.screen === 'trained' && v.trained) {
      const name = trainingCue(v.trained.resultId);
      if (name) return name;
    }
    if (action.type === 'PLAY' && v.screen === 'match' && v.match && !v.replayPending) {
      const name = resultJingle(v.match.winner);
      if (name) return name;
    }
    return DECIDE_ACTIONS.has(action.type) ? 'decide' : 'tap';
  };

  root.addEventListener('click', e => {
    if (now() < lockedUntil) return;
    const btn = e.target.closest('[data-action],[data-ui]');
    if (!btn) return;
    if (btn.dataset.ui === 'sound') { toggleSound(btn); return; }
    withSound(s => s.unlock());          // 受け付けたタップの中で、止めていた音を再開する（裏に回ったあとなど）
    if (btn.dataset.ui === 'copy') { play('tap'); copy(); return; }
    if (btn.dataset.ui === 'skip') {
      if (active && active.replay) {
        withSound(s => s.stop());        // 鳴っている再生の音を切ってから、結果の音（endReplay）を鳴らす
        active.replay.skip();
      }
      return;
    }
    if (btn.dataset.ui === 'speed') {
      if (!active || !active.replay) return;
      speed = speed === 1 ? 2 : 1;
      active.replay.setSpeed(speed);
      btn.textContent = SPEED_LABEL[speed];
      play('tap');
      return;
    }
    if (active && btn.dataset.action) return;     // 再生中は、再生のボタンだけを受け付ける
    const action = { type: btn.dataset.action };
    if (btn.dataset.menu) action.menuId = btn.dataset.menu;
    if (action.type === 'IMPORT_CHECK') {
      const input = root.querySelector('#import-text');
      action.text = input ? input.value : '';
    }
    announced = false;
    if (flow.dispatch(action)) {
      draw();
      lockedUntil = now() + lockMs;
      notify(action);
      if (!announced) play(soundFor(action));
    }
  });
  draw();
  return { repaint };
}
