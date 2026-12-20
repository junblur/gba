import { FRONTS, MISSIONS, STATUS_DEFAULT, TOTAL_WEEKS } from './config.js';
import { RETURN_ALLOW_WEEK, weeksUntilMatch } from './flow.js';

function renderHearts(stamina) {
  const filled = Math.max(0, Math.min(5, Math.round(stamina / 20)));
  return '♥'.repeat(filled) + '♡'.repeat(5 - filled);
}

function renderStars(luck) {
  const filled = Math.max(0, Math.min(5, luck));
  return '★'.repeat(filled) + '☆'.repeat(5 - filled);
}

/**
 * 共通の下部メッセージ枠（左側に将来の顔アイコンスロットを常設）
 */
function renderMessageBox(text, faceHtml = '') {
  return `
    <div class="msg-window">
      <div class="face-slot" aria-hidden="true">${faceHtml || '顔'}</div>
      <div class="msg-text">${text}</div>
    </div>
  `;
}

/**
 * ヘッダーバー（音：切ボタンを右端に固定）
 */
export function renderTopBar(soundEnabled) {
  return `
    <div class="top-bar">
      <span>戦争編サクセス</span>
      <button class="sound-btn" data-action="toggle-sound">
        音：${soundEnabled ? '入' : '切'}
      </button>
    </div>
  `;
}

/**
 * 司令室画面（戦線選択＋41週目以降の途中帰還）
 */
export function renderCommandScreen(state) {
  const frontBtns = Object.values(FRONTS)
    .map(
      (f) => `
      <button class="cmd-btn" data-action="select-front" data-front="${f.id}">
        <span class="cursor">▶</span>
        <span>${f.name}戦線<span class="sub">${f.desc}</span></span>
      </button>
    `
    )
    .join('');

  const canReturn = state.week >= RETURN_ALLOW_WEEK;
  const returnBtn = canReturn
    ? `
      <button class="cmd-btn full" data-action="do-early-return">
        <span class="cursor">▶</span>
        <span>途中帰還する（クリア）</span>
      </button>
    `
    : '';

  return `
    <section class="gba-window">
      <div class="gba-header">
        <span>司令室（派遣先の選択）</span>
        <span>第${state.week}週</span>
      </div>
      <div class="status-grid">
        <div class="status-left">
          <div class="week-label">第${state.week}週 / 全${TOTAL_WEEKS}週</div>
          <span class="next-match">${canReturn ? '途中帰還 可能' : `帰還まであと${RETURN_ALLOW_WEEK - state.week}週`}</span>
        </div>
        <div class="status-right">
          <span>体力</span><span class="hearts">${renderHearts(state.stamina)}</span>
          <span>ツキ</span><span class="stars">${renderStars(state.luck)}</span>
          <span>食糧</span><span>${state.food}</span>
          <span>評価</span><span>${state.rating}</span>
        </div>
      </div>
      <div class="cmd-grid">
        ${frontBtns}
        <button class="cmd-btn" data-action="goto-roster">
          <span class="cursor">▶</span>
          <span>部隊名簿<span class="sub">能力・特能確認</span></span>
        </button>
        ${returnBtn}
      </div>
    </section>
    ${renderMessageBox(state.message || '次の派遣先（4週間）を選べ！')}
  `;
}

/**
 * 現地拠点画面（回復コマンドなし・任務は安/普/危の3択メイン）
 */
export function renderBaseScreen(state) {
  const front = FRONTS[state.front] || FRONTS.south;
  const remain = weeksUntilMatch(state.week);
  const nextLabel = remain === 0 ? '今週が試合！' : `次試合まで あと${remain}週`;
  const left = state.tourWeeksLeft ?? 4;

  const missionBtns = Object.values(MISSIONS)
    .map(
      (m) => `
      <button class="cmd-btn" data-action="do-mission" data-risk="${m.id}">
        <span class="cursor">▶</span>
        <span>任務：${m.label}<span class="sub">${m.sub}</span></span>
      </button>
    `
    )
    .join('');

  return `
    <section class="gba-window">
      <div class="gba-header">
        <span>${front.name}戦線（帰還まで残り${left}週）</span>
        <span>士気 ${state.morale}</span>
      </div>
      <div class="status-grid">
        <div class="status-left">
          <div class="week-label">第${state.week}週 / 全${TOTAL_WEEKS}週</div>
          <span class="next-match">${nextLabel}</span>
        </div>
        <div class="status-right">
          <span>体力</span><span class="hearts">${renderHearts(state.stamina)}</span>
          <span>ツキ</span><span class="stars">${renderStars(state.luck)}</span>
          <span>食糧</span><span>${state.food}</span>
          <span>評価</span><span>${state.rating}</span>
        </div>
      </div>
      <div class="cmd-grid">
        ${missionBtns}
        <button class="cmd-btn" data-action="goto-roster">
          <span class="cursor">▶</span>
          <span>部隊名簿<span class="sub">能力・特能確認</span></span>
        </button>
      </div>
    </section>
    ${renderMessageBox(state.message || '今週の任務を選んで出撃せよ。')}
  `;
}

/**
 * 爆撃4択イベント画面
 */
export function renderBombScreen(state) {
  const dirs = ['前（A）', '後（B）', '左（C）', '右（D）'];
  const btns = dirs
    .map(
      (label, i) => `
      <button class="cmd-btn" data-action="resolve-bomb" data-choice="${i}">
        <span class="cursor">▶</span>
        <span>${label}<span class="sub">ここへ退避</span></span>
      </button>
    `
    )
    .join('');

  return `
    <section class="gba-window">
      <div class="gba-header" style="background: linear-gradient(180deg, #b71c1c 0%, #7f0000 100%);">
        <span>！敵機来襲！</span>
        <span>爆撃回避</span>
      </div>
      <div style="padding:10px; font-weight:900; font-size:13px; text-align:center;">
        爆弾が落ちてくる！どこへ逃げる？
      </div>
      <div class="cmd-grid">
        ${btns}
      </div>
    </section>
    ${renderMessageBox(state.message || '敵の爆撃だ！逃げる方向を選べ！')}
  `;
}

/**
 * 任務結果画面
 */
export function renderMissionResultScreen(state) {
  const m = state.lastMission;
  const logHtml = (m?.logs || ['任務から帰還した。'])
    .map((line) => `<div>・${line}</div>`)
    .join('');

  return `
    <section class="gba-window">
      <div class="gba-header">
        <span>任務結果（${m?.label || ''}）</span>
        <span>第${state.week - 1}週</span>
      </div>
      <div style="padding:8px; font-weight:700; font-size:12px;">
        ${logHtml}
      </div>
      <div class="cmd-grid">
        <button class="cmd-btn full" data-action="close-mission">
          <span class="cursor">▶</span>
          <span>次へ進む</span>
        </button>
      </div>
    </section>
    ${renderMessageBox(
      m?.gainedAbility
        ? `${m.gainedAbility.name}が「${m.gainedAbility.ability.name}」を覚えた！`
        : state.message || '次の週へ進む準備ができた。'
    )}
  `;
}

/**
 * 部隊名簿画面
 */
export function renderRosterScreen(state) {
  const rows = (state.team || [])
    .map((p) => {
      const statusCls =
        (p.status || STATUS_DEFAULT) === STATUS_DEFAULT
          ? 'badge-ok'
          : 'badge-warn';
      const abBadges = (p.abilities || [])
        .map(
          (a) =>
            `<span class="badge ${a.kind === 'pos' ? 'badge-pos' : 'badge-neg'}">${a.name}</span>`
        )
        .join('');
      const stats =
        p.pos === '投'
          ? `球威${p.velocity ?? 45} 制球${p.control ?? 45}`
          : `ミ${p.meet ?? 45} パ${p.power ?? 45} 走${p.speed ?? 45} 守${p.defense ?? 45}`;

      return `
        <div class="roster-row">
          <div class="roster-main">
            <span>${p.name}（${p.pos}）</span>
            <span class="badge ${statusCls}">${p.status || STATUS_DEFAULT}</span>
          </div>
          <div style="font-size:11px;">${stats}</div>
          ${abBadges ? `<div>${abBadges}</div>` : ''}
        </div>
      `;
    })
    .join('');

  return `
    <section class="gba-window">
      <div class="gba-header">
        <span>部隊名簿</span>
        <span>${(state.team || []).length}名</span>
      </div>
      <div class="roster-list">${rows}</div>
      <div class="cmd-grid">
        <button class="cmd-btn full" data-action="goto-prev">
          <span class="cursor">▶</span>
          <span>戻る</span>
        </button>
      </div>
    </section>
    ${renderMessageBox('隊員の状態と特殊能力を確認できる。')}
  `;
}

/**
 * ゲームオーバー／エンディング画面
 */
export function renderEndScreen(state, isGameOver) {
  return `
    <section class="gba-window">
      <div class="gba-header" style="${isGameOver ? 'background: linear-gradient(180deg, #424242 0%, #111 100%);' : ''}">
        <span>${isGameOver ? 'ゲームオーバー' : '生還・クリア'}</span>
        <span>第${state.week}週</span>
      </div>
      <div style="padding:12px; font-weight:900; font-size:13px; text-align:center;">
        <div>${state.message}</div>
        <div style="margin-top:6px; font-size:12px;">最終評価：${state.rating}／士気：${state.morale}</div>
      </div>
      <div class="cmd-grid">
        <button class="cmd-btn full" data-action="restart">
          <span class="cursor">▶</span>
          <span>最初からやり直す</span>
        </button>
      </div>
    </section>
    ${renderMessageBox(isGameOver ? 'また挑戦してくれ。' : 'よく生き抜いた！')}
  `;
}