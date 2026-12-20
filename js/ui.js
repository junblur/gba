import { FRONTS, MISSIONS, STATUS_DEFAULT } from './config.js';
import {
  isCurseIslandUnlocked,
  RETURN_ALLOW_WEEK,
  toRank,
  weeksUntilMatch,
} from './flow.js';

function renderHearts(stamina) {
  const filled = Math.max(0, Math.min(10, Math.round(stamina / 10)));
  return '♥'.repeat(filled) + '♡'.repeat(10 - filled);
}

function renderStars(luck) {
  const filled = Math.max(0, Math.min(10, luck));
  return '★'.repeat(filled) + '☆'.repeat(10 - filled);
}

function renderRankBadge(val) {
  const r = toRank(val);
  return `<span class="rank-badge rank-${r}">${r}</span><span class="stat-num">${val}</span>`;
}

function renderFaceSlot(member) {
  if (!member) return '<div class="face-slot face-mob">兵</div>';
  const isUnique = member.isUnique !== false;
  return `
    <div class="face-slot ${isUnique ? 'face-unique' : 'face-mob'}" title="${isUnique ? '固有キャラ' : '補充兵（モブ）'}">
      ${isUnique ? '固' : 'モブ'}
    </div>
  `;
}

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

function renderMessageBox(text) {
  return `
    <div class="pawa-msg-bar">
      <div class="pawa-msg-inner">${text}</div>
    </div>
  `;
}

/**
 * GBA風スライド式音声スイッチ付きヘッダー
 */
export function renderTopBar(soundEnabled) {
  return `
    <div class="gba-top-bezel">
      <span class="gba-power-led ${soundEnabled ? 'led-on' : ''}">●</span>
      <span class="gba-brand">PAWAPOCKET WAR</span>
      <button class="gba-switch ${soundEnabled ? 'is-on' : ''}" data-action="toggle-sound" aria-label="音声切替">
        <span class="switch-label">音</span>
        <span class="switch-track"><span class="switch-knob"></span></span>
        <span class="switch-state">${soundEnabled ? 'ON' : 'OFF'}</span>
      </button>
    </div>
  `;
}

/**
 * GBA本体の下部ボタン飾り
 */
export function renderGbaControls() {
  return `
    <div class="gba-controls">
      <div class="gba-dpad" aria-hidden="true">
        <span class="dpad-h"></span>
        <span class="dpad-v"></span>
      </div>
      <div class="gba-start-select" aria-hidden="true">
        <span class="pill-btn">SELECT</span>
        <span class="pill-btn">START</span>
      </div>
      <div class="gba-ab" aria-hidden="true">
        <span class="ab-btn btn-b">B</span>
        <span class="ab-btn btn-a">A</span>
      </div>
    </div>
  `;
}

/**
 * 主人公作成画面（選手名・ポジション選択）
 */
export function renderCreateHeroScreen(draftName = 'パワポケ', draftPos = '投') {
  const positions = ['投', '捕', '一', '二', '三', '遊', '外'];
  const posBtns = positions
    .map(
      (p) => `
      <button
        type="button"
        class="pos-chip ${p === draftPos ? 'is-active' : ''}"
        data-action="pick-pos"
        data-pos="${p}"
      >${p}</button>
    `
    )
    .join('');

  return `
    <section class="pawa-screen">
      <div class="create-panel">
        <div class="create-title">入隊届（主人公作成）</div>
        <div class="create-field">
          <label for="hero-name-input">選手名</label>
          <input id="hero-name-input" class="create-input" type="text" maxlength="8" value="${draftName}" placeholder="例：森下" />
        </div>
        <div class="create-field">
          <div class="create-label">ポジション</div>
          <div class="pos-grid">${posBtns}</div>
        </div>
      </div>
      ${renderMessageBox('名前と守備位置を決めて入隊せよ！')}
      <div class="pawa-dock">
        <button class="pawa-tile-btn tile-wide" data-action="start-game">
          <span class="tile-char">この内容で入隊する</span>
        </button>
      </div>
    </section>
  `;
}

/**
 * 司令室画面（古地図で転戦先を選ぶ＋全戦線訪問で「呪い島」出現）
 */
export function renderCommandScreen(state) {
  const canReturn = state.week >= RETURN_ALLOW_WEEK;
  const curseUnlocked = isCurseIslandUnlocked(state);
  const activeFrontId = state.front || 'south';
  const activeFront =
    activeFrontId === 'curse'
      ? { id: 'curse', name: '呪い島', desc: '爆撃なし・経験点UP' }
      : FRONTS[activeFrontId] || FRONTS.south;

  const pins = [
    { id: 'north', name: '北方戦線', top: '28%', left: '58%' },
    { id: 'west', name: '西方戦線', top: '44%', left: '25%' },
    { id: 'south', name: '南方戦線', top: '74%', left: '43%' },
  ];
  if (curseUnlocked) {
    pins.push({ id: 'curse', name: '呪い島', top: '78%', left: '78%' });
  }

  const pinHtml = pins
    .map((p) => {
      const isSelected = p.id === activeFrontId;
      return `
        <button
          class="map-pin ${isSelected ? 'is-selected' : ''} ${p.id === 'curse' ? 'pin-curse' : ''}"
          style="top:${p.top}; left:${p.left};"
          data-action="select-front"
          data-front="${p.id}"
          aria-label="${p.name}へ出撃"
        >
          <span class="pin-dot"></span>
          <span class="pin-label">${p.name}</span>
          ${isSelected ? '<span class="pin-bubble">兵</span>' : ''}
        </button>
      `;
    })
    .join('');

  const photoClass =
    activeFrontId === 'north'
      ? 'photo-north'
      : activeFrontId === 'west'
      ? 'photo-west'
      : activeFrontId === 'curse'
      ? 'photo-curse'
      : 'photo-south';

  return `
    <section class="pawa-screen">
      ${renderPawaHeader(state)}
      <div class="war-map-frame">
        <div class="war-map-paper">
          <div class="war-map-plate">${activeFrontId === 'curse' ? '呪い島' : `${activeFront.name}戦線`}</div>
          ${pinHtml}
          <div class="war-map-photo ${photoClass}">
            <span class="photo-caption">${activeFront.desc}</span>
          </div>
        </div>
      </div>
      ${renderMessageBox(state.message || '派遣する戦線（4週間）を選べ！')}
      <div class="pawa-dock pawa-dock-6">
        <button class="pawa-tile-btn" data-action="select-front" data-front="north"><span class="tile-char">北</span></button>
        <button class="pawa-tile-btn" data-action="select-front" data-front="west"><span class="tile-char">西</span></button>
        <button class="pawa-tile-btn" data-action="select-front" data-front="south"><span class="tile-char">南</span></button>
        ${curseUnlocked ? `<button class="pawa-tile-btn tile-curse" data-action="select-front" data-front="curse"><span class="tile-char">呪</span></button>` : ''}
        <button class="pawa-tile-btn" data-action="goto-upgrade"><span class="tile-char">昇</span></button>
        <button class="pawa-tile-btn" data-action="goto-roster"><span class="tile-char">見</span></button>
        <button class="pawa-tile-btn" data-action="manual-save"><span class="tile-char">保</span></button>
        ${canReturn ? `<button class="pawa-tile-btn tile-return" data-action="do-early-return"><span class="tile-char">帰</span></button>` : ''}
      </div>
    </section>
  `;
}

/**
 * 現地画面（安 普 危 昇 見 保）
 */
export function renderBaseScreen(state) {
  const isCurse = state.front === 'curse';
  const front = isCurse ? { name: '呪い島' } : FRONTS[state.front] || FRONTS.south;
  const remain = weeksUntilMatch(state.week);
  const left = state.tourWeeksLeft ?? 4;

  const stageClass = isCurse
    ? 'stage-curse'
    : state.front === 'north'
    ? 'stage-north'
    : state.front === 'west'
    ? 'stage-west'
    : 'stage-south';

  const missionBtns = Object.values(MISSIONS)
    .map(
      (m, idx) => `
      <button class="pawa-tile-btn ${idx === 0 ? 'is-selected' : ''}" data-action="do-mission" data-risk="${m.id}">
        <span class="tile-char">${m.label[0]}</span>
      </button>
    `
    )
    .join('');

  return `
    <section class="pawa-screen">
      ${renderPawaHeader(state)}
      <div class="pawa-stage ${stageClass}">
        <div class="stage-info">
          ${front.name}（あと${left}週）／ 御前試合あと${remain}週 ／ 経験点${state.points ?? 0}
        </div>
        <div class="pawa-chara">兵</div>
      </div>
      ${renderMessageBox(state.message || '安全な任務をします')}
      <div class="pawa-dock pawa-dock-6">
        ${missionBtns}
        <button class="pawa-tile-btn" data-action="goto-upgrade"><span class="tile-char">昇</span></button>
        <button class="pawa-tile-btn" data-action="goto-roster"><span class="tile-char">見</span></button>
        <button class="pawa-tile-btn" data-action="manual-save"><span class="tile-char">保</span></button>
      </div>
    </section>
  `;
}

/**
 * 能力アップ画面（昇：主人公のみ・投手球速＆変化球／野手弾道＆6項目）
 */
export function renderUpgradeScreen(state) {
  const hero = state.team && state.team[0];
  const pts = state.points ?? 0;
  if (!hero) return renderBaseScreen(state);

  const items =
    hero.pos === '投'
      ? [
          { key: 'speedKmh', label: '球速', disp: `${hero.speedKmh ?? 136}km/h`, btn: '+2km/h', max: (hero.speedKmh ?? 136) >= 165 },
          { key: 'control', label: '制球', disp: renderRankBadge(hero.control ?? 45), btn: '+3', max: (hero.control ?? 45) >= 100 },
          { key: 'staminaStat', label: 'スタミナ', disp: renderRankBadge(hero.staminaStat ?? 45), btn: '+3', max: (hero.staminaStat ?? 45) >= 100 },
          {
            key: 'breaking',
            label: hero.breakingBalls?.[0]?.name || 'スライダー',
            disp: `Lv${hero.breakingBalls?.[0]?.lv ?? 1}`,
            btn: '+1Lv',
            max: (hero.breakingBalls?.[0]?.lv ?? 1) >= 7,
          },
        ]
      : [
          { key: 'trajectory', label: '弾道', disp: `${hero.trajectory ?? 2}`, btn: '+1', max: (hero.trajectory ?? 2) >= 4 },
          { key: 'meet', label: 'ミート', disp: renderRankBadge(hero.meet ?? 42), btn: '+3', max: (hero.meet ?? 42) >= 100 },
          { key: 'power', label: 'パワー', disp: renderRankBadge(hero.power ?? 45), btn: '+3', max: (hero.power ?? 45) >= 100 },
          { key: 'speed', label: '走力', disp: renderRankBadge(hero.speed ?? 48), btn: '+3', max: (hero.speed ?? 48) >= 100 },
          { key: 'arm', label: '肩力', disp: renderRankBadge(hero.arm ?? 44), btn: '+3', max: (hero.arm ?? 44) >= 100 },
          { key: 'defense', label: '守備力', disp: renderRankBadge(hero.defense ?? 44), btn: '+3', max: (hero.defense ?? 44) >= 100 },
          { key: 'errorAvoid', label: 'エラー回避', disp: renderRankBadge(hero.errorAvoid ?? 42), btn: '+3', max: (hero.errorAvoid ?? 42) >= 100 },
        ];

  const rows = items
    .map(
      (s) => `
      <div class="upgrade-row">
        <div class="upgrade-info">
          <span class="upgrade-name">${s.label}</span>
          <span class="upgrade-val">${s.disp}</span>
        </div>
        <button
          class="upgrade-btn"
          data-action="upgrade-hero"
          data-stat="${s.key}"
          ${pts < 5 || s.max ? 'disabled' : ''}
        >${s.btn}（5pt）</button>
      </div>
    `
    )
    .join('');

  return `
    <section class="pawa-screen">
      ${renderPawaHeader(state)}
      <div class="upgrade-panel">
        <div class="upgrade-head">
          <div style="display:flex;align-items:center;gap:6px;">
            ${renderFaceSlot(hero)}
            <span>${hero.name}（${hero.pos}）</span>
          </div>
          <span class="upgrade-pts">経験点：${pts}</span>
        </div>
        <div class="upgrade-list">${rows}</div>
      </div>
      ${renderMessageBox(state.message || '上げる能力を選んでください。')}
      <div class="pawa-dock">
        <button class="pawa-tile-btn tile-wide" data-action="goto-prev"><span class="tile-char">戻る</span></button>
      </div>
    </section>
  `;
}

/**
 * 爆撃4択イベント画面
 */
export function renderBombScreen(state) {
  const dirs = [
    { char: '前', label: 'A' },
    { char: '後', label: 'B' },
    { char: '左', label: 'C' },
    { char: '右', label: 'D' },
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
        <div class="stage-info">！敵機来襲！爆弾が落ちてくる！</div>
        <div class="pawa-chara">！</div>
      </div>
      ${renderMessageBox(state.message || 'どこへ逃げる！？')}
      <div class="pawa-dock">${btns}</div>
    </section>
  `;
}

/**
 * 任務結果画面
 */
export function renderMissionResultScreen(state) {
  const m = state.lastMission;
  const logHtml = (m?.logs || ['任務から帰還した。']).map((line) => `<div>・${line}</div>`).join('');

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
        <button class="pawa-tile-btn tile-wide" data-action="close-mission"><span class="tile-char">次へ進む</span></button>
      </div>
    </section>
  `;
}

/**
 * 部隊名簿画面（見：顔ドット枠・G〜Sランク・変化球・野手6項目）
 */
export function renderRosterScreen(state) {
  const rows = (state.team || [])
    .map((p, idx) => {
      const statusCls = (p.status || STATUS_DEFAULT) === STATUS_DEFAULT ? 'badge-ok' : 'badge-warn';
      const abBadges = (p.abilities || [])
        .map((a) => `<span class="badge ${a.kind === 'pos' ? 'badge-pos' : 'badge-neg'}">${a.name}</span>`)
        .join('');

      const statsHtml =
        p.pos === '投'
          ? `
            <div class="stat-line">
              <span>球速<b>${p.speedKmh ?? 132}km</b></span>
              <span>制${renderRankBadge(p.control ?? 40)}</span>
              <span>ス${renderRankBadge(p.staminaStat ?? 40)}</span>
            </div>
            <div class="stat-line">変化球：${(p.breakingBalls || [{ name: 'なし', lv: 0 }]).map((b) => `${b.name}${b.lv > 0 ? `Lv${b.lv}` : ''}`).join('・')}</div>
          `
          : `
            <div class="stat-line">
              <span>弾<b>${p.trajectory ?? 2}</b></span>
              <span>ミ${renderRankBadge(p.meet ?? 40)}</span>
              <span>パ${renderRankBadge(p.power ?? 40)}</span>
              <span>走${renderRankBadge(p.speed ?? 40)}</span>
            </div>
            <div class="stat-line">
              <span>肩${renderRankBadge(p.arm ?? 40)}</span>
              <span>守${renderRankBadge(p.defense ?? 40)}</span>
              <span>エ${renderRankBadge(p.errorAvoid ?? 40)}</span>
            </div>
          `;

      return `
        <div class="roster-row">
          ${renderFaceSlot(p)}
          <div class="roster-body">
            <div class="roster-main">
              <span>${idx === 0 ? '★ ' : ''}${p.name}（${p.pos}）</span>
              <span class="badge ${statusCls}">${p.status || STATUS_DEFAULT}</span>
            </div>
            ${statsHtml}
            ${abBadges ? `<div style="margin-top:2px;">${abBadges}</div>` : ''}
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <section class="pawa-screen">
      ${renderPawaHeader(state)}
      <div class="roster-list">${rows}</div>
      ${renderMessageBox('隊員の顔・能力・特殊能力を確認できる。')}
      <div class="pawa-dock">
        <button class="pawa-tile-btn tile-wide" data-action="goto-prev"><span class="tile-char">戻る</span></button>
      </div>
    </section>
  `;
}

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
        <button class="pawa-tile-btn tile-wide" data-action="restart"><span class="tile-char">最初からやり直す</span></button>
      </div>
    </section>
  `;
}