import { FRONTS, MISSIONS, STATUS_DEFAULT, TOTAL_WEEKS } from './config.js';
import { weeksUntilMatch } from './flow.js';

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
 * 週間拠点画面（1画面完結・個人の細かい能力は名簿へ分離）
 */
export function renderBaseScreen(state) {
  const front = FRONTS[state.front] || FRONTS.south;
  const remain = weeksUntilMatch(state.week);
  const nextLabel = remain === 0 ? '今週が試合！' : `次試合まで あと${remain}週`;

  return `
    <section class="gba-window">
      <div class="gba-header">
        <span>${front.name}戦線（${front.desc}）</span>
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
        <button class="cmd-btn" data-action="goto-mission">
          <span class="cursor">▶</span>
          <span>出撃<span class="sub">任務（安・普・危）</span></span>
        </button>
        <button class="cmd-btn" data-action="do-rest">
          <span class="cursor">▶</span>
          <span>休養<span class="sub">体力回復・1週</span></span>
        </button>
        <button class="cmd-btn" data-action="do-maintain">
          <span class="cursor">▶</span>
          <span>陣地整備<span class="sub">士気・評価UP</span></span>
        </button>
        <button class="cmd-btn" data-action="goto-roster">
          <span class="cursor">▶</span>
          <span>部隊名簿<span class="sub">能力・特能確認</span></span>
        </button>
        <button class="cmd-btn full" data-action="goto-map">
          <span class="cursor">▶</span>
          <span>転戦地図</span>
        </button>
      </div>
    </section>
    ${renderMessageBox(state.message || '今週の行動を選んでください。')}
  `;
}

/**
 * 出撃（任務）画面：長文説明を廃止し、ボタンに短い補足のみ添える
 */
export function renderMissionScreen(state) {
  const buttons = Object.values(MISSIONS)
    .map(
      (m) => `
      <button class="cmd-btn" data-action="do-mission" data-risk="${m.id}">
        <span class="cursor">▶</span>
        <span>${m.label}<span class="sub">${m.sub}</span></span>
      </button>
    `
    )
    .join('');

  return `
    <section class="gba-window">
      <div class="gba-header">
        <span>出撃（任務選択）</span>
        <span>1週経過</span>
      </div>
      <div class="cmd-grid">
        ${buttons}
        <button class="cmd-btn" data-action="goto-base">
          <span class="cursor">▶</span>
          <span>戻る</span>
        </button>
      </div>
    </section>
    ${renderMessageBox('危険度を選んで出撃せよ。')}
  `;
}

/**
 * 任務結果画面（試合ではなくサバイバル結果＋特能取得ログ）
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
          <span>拠点へ戻る</span>
        </button>
      </div>
    </section>
    ${renderMessageBox(
      m?.gainedAbility
        ? `${m.gainedAbility.name}が「${m.gainedAbility.ability.name}」を覚えた！`
        : '次の週へ進む準備ができた。'
    )}
  `;
}

/**
 * 部隊名簿画面（重点選択を廃止し、状態・能力・特殊能力バッジを一覧表示）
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
        <button class="cmd-btn full" data-action="goto-base">
          <span class="cursor">▶</span>
          <span>戻る</span>
        </button>
      </div>
    </section>
    ${renderMessageBox('隊員の状態と特殊能力を確認できる。')}
  `;
}

/**
 * 転戦地図画面（見るだけ）
 */
export function renderMapScreen(state) {
  const list = Object.values(FRONTS)
    .map((f) => {
      const here = f.id === state.front ? ' 【現在地】' : '';
      return `
        <div class="roster-row">
          <div class="roster-main"><span>${f.name}戦線${here}</span></div>
          <div style="font-size:11px;">${f.desc}</div>
        </div>
      `;
    })
    .join('');

  return `
    <section class="gba-window">
      <div class="gba-header">
        <span>転戦地図</span>
        <span>全3戦線</span>
      </div>
      <div class="roster-list">${list}</div>
      <div class="cmd-grid">
        <button class="cmd-btn full" data-action="goto-base">
          <span class="cursor">▶</span>
          <span>戻る</span>
        </button>
      </div>
    </section>
    ${renderMessageBox('転戦は今後の更新で開放される。')}
  `;
}