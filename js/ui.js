import { FRONTS, MISSIONS, STATUS_DEFAULT, TOTAL_WEEKS } from './config.js';
import { RETURN_ALLOW_WEEK, weeksUntilMatch } from './flow.js';

// 本家準拠：最大10個のハート
function renderHearts(stamina) {
  const filled = Math.max(0, Math.min(10, Math.round(stamina / 10)));
  return '♥'.repeat(filled) + '♡'.repeat(10 - filled);
}

// 本家準拠：最大10個の星（ツキは0〜10）
function renderStars(luck) {
  const filled = Math.max(0, Math.min(10, luck));
  return '★'.repeat(filled) + '☆'.repeat(10 - filled);
}

/**
 * 上部ステータスバー（左：週数バッジ / 右：体力・ツキ10個表示）
 */
function renderPawaHeader(state) {
  return `
    <div class="pawa-hud">
      <div class="pawa-week-box">
        <span class="pawa-week-num">${state.week}</span><span class="pawa-week-unit">週</span>
      </div>
      <div class="pawa-meter-box">
        <div class="pawa-meter-row">
          <span class="pawa-label label-hp">体力</span>
          <span class="pawa-icons hearts">${renderHearts(state.stamina)}</span>
        </div>
        <div class="pawa-meter-row">
          <span class="pawa-label label-luck">ツキ</span>
          <span class="pawa-icons stars">${renderStars(state.luck)}</span>
        </div>
      </div>
    </div>
  `;
}

/**
 * 共通の黒帯メッセージ枠
 */
function renderMessageBox(text) {
  return `
    <div class="pawa-msg-bar">
      <div class="pawa-msg-inner">${text}</div>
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
 * 司令室画面（出・昇・見・保 のような1文字ボタン配置）
 */
export function renderCommandScreen(state) {
  const canReturn = state.week >= RETURN_ALLOW_WEEK;
  const frontBtns = Object.values(FRONTS)
    .map((f) => {
      const char = f.name[0]; // 北・西・南
      return `
        <button class="pawa-tile-btn" data-action="select-front" data-front="${f.id}">
          <span class="tile-char">${char}</span>
          <span class="tile-sub">${f.name}</span>
        </button>
      `;
    })
    .join('');

  return `
    <section class="pawa-screen">
      ${renderPawaHeader(state)}
      <div class="pawa-stage stage-command">
        <div class="stage-info">司令室（残り派遣前）<br>食糧 ${state.food} ／ 評価 ${state.rating}</div>
        <div class="pawa-chara">兵</div>
      </div>
      ${renderMessageBox(state.message || '次の派遣先（4週間）を選べ！')}
      <div class="pawa-dock">
        ${frontBtns}
        <button class="pawa-tile-btn" data-action="goto-roster">
          <span class="tile-char">見</span>
          <span class="tile-sub">名簿</span>
        </button>
        ${
          canReturn
            ? `<button class="pawa-tile-btn tile-return" data-action="do-early-return">
                <span class="tile-char">帰</span>
                <span class="tile-sub">帰還</span>
               </button>`
            : ''
        }
      </div>
    </section>
  `;
}

/**
 * 現地拠点画面（安・普・危・見 の1文字タイルボタン）
 */
export function renderBaseScreen(state) {
  const front = FRONTS[state.front] || FRONTS.south;
  const remain = weeksUntilMatch(state.week);
  const left = state.tourWeeksLeft ?? 4;

  const missionBtns = Object.values(MISSIONS)
    .map(
      (m) => `
      <button class="pawa-tile-btn" data-action="do-mission" data-risk="${m.id}">
        <span class="tile-char">${m.label[0]}</span>
        <span class="tile-sub">${m.label}</span>
      </button>
    `
    )
    .join('');

  return `
    <section class="pawa-screen">
      ${renderPawaHeader(state)}
      <div class="pawa-stage stage-front">
        <div class="stage-info">
          ${front.name}戦線（帰還まで${left}週）<br>
          次試合あと${remain}週 ／ 食糧${state.food}
        </div>
        <div class="pawa-chara">兵</div>
      </div>
      ${renderMessageBox(state.message || '今週の任務を選べ！')}
      <div class="pawa-dock">
        ${missionBtns}
        <button class="pawa-tile-btn" data-action="goto-roster">
          <span class="tile-char">見</span>
          <span class="tile-sub">名簿</span>
        </button>
      </div>
    </section>
  `;
}

/**
 * 爆撃4択イベント画面
 */
export function renderBombScreen(state) {
  const dirs = [
    { char: '前', label: '前（A）' },
    { char: '後', label: '後（B）' },
    { char: '左', label: '左（C）' },
    { char: '右', label: '右（D）' },
  ];
  const btns = dirs
    .map(
      (d, i) => `
      <button class="pawa-tile-btn tile-danger" data-action="resolve-bomb" data-choice="${i}">
        <span class="tile-char">${d.char}</span>
        <span class="tile-sub">${d.label}</span>
      </button>
    `
    )
    .join('');

  return `
    <section class="pawa-screen">
      ${renderPawaHeader(state)}
      <div class="pawa-stage stage-bomb">
        <div class="stage-info">！敵機来襲！<br>爆弾が落ちてくる！</div>
        <div class="pawa-chara">！</div>
      </div>
      ${renderMessageBox(state.message || 'どこへ逃げる！？')}
      <div class="pawa-dock">
        ${btns}
      </div>
    </section>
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
    <section class="pawa-screen">
      ${renderPawaHeader(state)}
      <div class="pawa-stage stage-result">
        <div class="result-log">${logHtml}</div>
      </div>
      ${renderMessageBox(
        m?.gainedAbility
          ? `${m.gainedAbility.name}が「${m.gainedAbility.ability.name}」を覚えた！`
          : state.message || '次の週へ進む準備ができた。'
      )}
      <div class="pawa-dock">
        <button class="pawa-tile-btn tile-wide" data-action="close-mission">
          <span class="tile-char">次へ進む</span>
        </button>
      </div>
    </section>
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
    <section class="pawa-screen">
      ${renderPawaHeader(state)}
      <div class="roster-list">${rows}</div>
      ${renderMessageBox('隊員の状態と特殊能力を確認できる。')}
      <div class="pawa-dock">
        <button class="pawa-tile-btn tile-wide" data-action="goto-prev">
          <span class="tile-char">戻る</span>
        </button>
      </div>
    </section>
  `;
}

/**
 * ゲームオーバー／エンディング画面
 */
export function renderEndScreen(state, isGameOver) {
  return `
    <section class="pawa-screen">
      ${renderPawaHeader(state)}
      <div class="pawa-stage ${isGameOver ? 'stage-bomb' : 'stage-command'}">
        <div class="result-log" style="text-align:center;">
          <div style="font-size:16px; margin-bottom:6px;">${isGameOver ? 'ゲームオーバー' : '生還・クリア'}</div>
          <div>${state.message}</div>
          <div style="margin-top:6px;">最終評価：${state.rating} ／ 士気：${state.morale}</div>
        </div>
      </div>
      ${renderMessageBox(isGameOver ? 'また挑戦してくれ。' : 'よく生き抜いた！')}
      <div class="pawa-dock">
        <button class="pawa-tile-btn tile-wide" data-action="restart">
          <span class="tile-char">最初からやり直す</span>
        </button>
      </div>
    </section>
  `;
}