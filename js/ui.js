import { ACTIONS, FRONTS, MISSIONS, STATUS_DEFAULT } from './config.js';
import { ITEM_DEFS } from './items.js';
import { battingStatsOf, getMatchTeam, getRunnerNames, pitchingStatsOf, ROYAL_MATCH_SCHEDULE } from './royal_match.js';
import { canSubstitute, needsDefense } from './substitution.js';
import { aimConfirm, aimPrompt, renderAimCards, renderShiftCards, renderShiftPanel, SHIFT_PROMPT } from './ui_shift.js';
import {
  ALL_BREAKING_BALLS,
  getUpgradeCost,
  isCurseIslandUnlocked,
  RETURN_ALLOW_WEEK,
  toRank,
  weeksUntilMatch,
} from './flow.js';
import { OWN_TEAM_COLOR, teamStyle } from './team_colors.js';
import { TACTIC_GLOSS } from './words.js';
import { enemyBatterOf, enemyBattingStats, enemyPitcherOf, enemyPitchingStats } from './rivals.js';
import { CONFIRM_DOCK, CONFIRM_PROMPT, renderConfirmPanel } from './ui_confirm.js';
import { pitchName } from './pitch_types.js';
import { renderCardArt } from './ui_card_art.js';
import { SHELTERS, renderBombFallStage, renderBombStage } from './ui_bomb.js';
import { eventButton, renderEventStage, renderStageHero } from './ui_event.js';
import { renderScoreboard } from './ui_scoreboard.js';
import { renderBatterPlate, renderPitcherPlate } from './ui_nameplate.js';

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

// 特殊能力には、kind を持つものと、type（gold / blue / red）を持つものがある
function isGoodAbility({ kind, type }) {
  return kind ? kind === 'pos' : type !== 'red';
}

const HIGH_MORALE = 70;

// 隊員のひとこと。具合が悪いとき、士気が高いとき、ふだんで変わる
function memberLine({ lines, status }, morale) {
  if (!lines) return '';
  if ((status || STATUS_DEFAULT) !== STATUS_DEFAULT) return lines.pinch;
  return morale >= HIGH_MORALE ? lines.happy : lines.base;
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

function renderStatusHeader(state) {
  return `
    <div class="hud-bar">
      <div class="hud-week-box">
        <span class="hud-week-num">${state.week}</span><span class="hud-week-unit">週</span>
      </div>
      <div class="hud-meter-box">
        <div class="hud-meter-row">
          <span class="hud-label label-hp">体力</span>
          <span class="hud-icons hearts">${renderHearts(state.stamina)}</span>
        </div>
        <div class="hud-meter-row">
          <span class="hud-label label-luck">ツキ</span>
          <span class="hud-icons stars">${renderStars(state.luck)}</span>
        </div>
      </div>
    </div>
  `;
}

function renderMessageBox(text) {
  return `
    <div class="msg-bar">
      <div class="msg-inner">${text}</div>
    </div>
  `;
}

export function renderTopBar(soundEnabled) {
  return `
    <div class="handheld-top-bezel">
      <span class="power-led ${soundEnabled ? 'led-on' : ''}">●</span>
      <span class="bezel-brand">NO NEWS FRONT</span>
      <button class="sound-switch ${soundEnabled ? 'is-on' : ''}" data-action="toggle-sound" aria-label="音声切替">
        <span class="switch-label">音</span>
        <span class="switch-track"><span class="switch-knob"></span></span>
        <span class="switch-state">${soundEnabled ? 'ON' : 'OFF'}</span>
      </button>
    </div>
  `;
}

/**
 * 実際に押せる大型十字キー＆A/Bボタン
 */
export function renderHandheldControls() {
  return `
    <div class="handheld-controls">
      <div class="dpad-pad">
        <button type="button" class="dpad-btn dpad-up" data-action="pad-dir" data-dir="up" aria-label="上">▲</button>
        <button type="button" class="dpad-btn dpad-left" data-action="pad-dir" data-dir="left" aria-label="左">◀</button>
        <div class="dpad-center"></div>
        <button type="button" class="dpad-btn dpad-right" data-action="pad-dir" data-dir="right" aria-label="右">▶</button>
        <button type="button" class="dpad-btn dpad-down" data-action="pad-dir" data-dir="down" aria-label="下">▼</button>
      </div>
      <div class="ab-pad">
        <button type="button" class="ab-btn btn-b" data-action="pad-b" aria-label="Bボタン（戻る）">B</button>
        <button type="button" class="ab-btn btn-a" data-action="pad-a" aria-label="Aボタン（決定）">A</button>
      </div>
    </div>
  `;
}

export function renderCreateHeroScreen(draftName = '前田', draftPos = '投') {
  const positions = ['投', '捕', '一', '二', '三', '遊', '外'];
  const posBtns = positions
    .map(
      (p) => `
      <button type="button" class="pos-chip ${p === draftPos ? 'is-active' : ''}" data-action="pick-pos" data-pos="${p}">${p}</button>
    `
    )
    .join('');

  return `
    <section class="game-screen">
      <div class="create-panel">
        <div class="create-title">前線異状なし — 入隊届</div>
        <div class="create-field">
          <label for="hero-name-input">選手名</label>
          <input id="hero-name-input" class="create-input" type="text" maxlength="8" value="${draftName}" placeholder="例：前田" />
        </div>
        <div class="create-field">
          <div class="create-label">ポジション</div>
          <div class="pos-grid">${posBtns}</div>
        </div>
      </div>
      ${renderMessageBox('名前と守備位置を決めて入隊せよ！')}
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="start-game">
          <span class="tile-char">この内容で入隊する</span>
        </button>
      </div>
    </section>
  `;
}

export function renderCommandScreen(state, cursorIndex = 0) {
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
  if (curseUnlocked) pins.push({ id: 'curse', name: '呪い島', top: '78%', left: '78%' });

  const pinHtml = pins
    .map((p) => {
      const isSelected = p.id === activeFrontId;
      return `
        <button class="map-pin ${isSelected ? 'is-selected' : ''} ${p.id === 'curse' ? 'pin-curse' : ''}" style="top:${p.top}; left:${p.left};" data-action="select-front" data-front="${p.id}">
          <span class="pin-dot"></span>
          <span class="pin-label">${p.name}</span>
          ${isSelected ? '<span class="pin-bubble">兵</span>' : ''}
        </button>
      `;
    })
    .join('');

  const photoClass =
    activeFrontId === 'north' ? 'photo-north' : activeFrontId === 'west' ? 'photo-west' : activeFrontId === 'curse' ? 'photo-curse' : 'photo-south';

  const dockItems = [
    { label: '北', action: 'select-front', front: 'north' },
    { label: '西', action: 'select-front', front: 'west' },
    { label: '南', action: 'select-front', front: 'south' },
  ];
  if (curseUnlocked) dockItems.push({ label: '呪', action: 'select-front', front: 'curse', cls: 'tile-curse' });
  dockItems.push(
    { label: '昇', action: 'goto-upgrade' },
    { label: '見', action: 'goto-roster' },
    { label: '保', action: 'manual-save' }
  );
  if (canReturn) dockItems.push({ label: '帰', action: 'do-early-return', cls: 'tile-return' });

  const dockHtml = dockItems
    .map((it, idx) => `
      <button class="tile-btn ${it.cls || ''} ${idx === cursorIndex ? 'is-cursor' : ''}" data-action="${it.action}" ${it.front ? `data-front="${it.front}"` : ''}>
        <span class="tile-char">${it.label}</span>
      </button>
    `)
    .join('');

  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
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
      <div class="cmd-dock cmd-dock-6">${dockHtml}</div>
    </section>
  `;
}

// 任務の選択肢の名前と説明。消耗や成功率は config.js の MISSIONS が持つ
const MISSION_CHOICES = {
  safe: { name: '安全', note: 'ケガが少ない' },
  normal: { name: '普通', note: 'ほどほど' },
  danger: { name: '危険', note: '見返り大' },
};

// これより少ないと、普通や危険の任務で倒れるおそれがある
const LOW_STAMINA = -MISSIONS.danger.stamina;

const BASE_DOCK = [
  { label: '任', sub: '任務', action: 'open-missions' },
  { label: '休', sub: `体力+${ACTIONS.rest.stamina}`, action: 'do-rest', cls: 'tile-rest' },
  { label: '昇', sub: '強化', action: 'goto-upgrade' },
  { label: '見', sub: '名簿', action: 'goto-roster' },
  { label: '保', sub: 'セーブ', action: 'manual-save' },
];

const MISSION_DOCK = [
  ...Object.values(MISSIONS).map(({ id, stamina }) => ({
    label: MISSION_CHOICES[id].name, sub: `体力${stamina}`, action: 'do-mission', risk: id, cls: `tile-mission-${id}`,
  })),
  { label: '戻る', action: 'close-missions' },
];

const MISSION_GUIDE = `任務を選べ。${Object.values(MISSION_CHOICES).map(({ name, note }) => `${name}＝${note}`).join('／')}`;

export function renderBaseScreen(state, cursorIndex = 0) {
  const isChoosing = state.screen === 'mission_select';
  const isCurse = state.front === 'curse';
  const front = isCurse ? { name: '呪い島' } : FRONTS[state.front] || FRONTS.south;
  const remain = weeksUntilMatch(state.week);
  const left = state.tourWeeksLeft ?? 4;

  const stageClass = isCurse ? 'stage-curse' : state.front === 'north' ? 'stage-north' : state.front === 'west' ? 'stage-west' : 'stage-south';

  const dockHtml = (isChoosing ? MISSION_DOCK : BASE_DOCK)
    .map((it, idx) => `
      <button class="tile-btn ${it.cls || ''} ${idx === cursorIndex ? 'is-cursor' : ''}" data-action="${it.action}" ${it.risk ? `data-risk="${it.risk}"` : ''} ${it.action === 'do-rest' && state.stamina >= 100 ? 'disabled' : ''}>
        <span class="tile-char">${it.label}</span>
        ${it.sub ? `<span class="tile-sub">${it.sub}</span>` : ''}
      </button>
    `)
    .join('');

  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="game-stage ${stageClass}">
        <div class="stage-info">
          ${front.name}（あと${left}週）／ 御前試合あと${remain}週 ／ 経験点${state.points ?? 0}
        </div>
        ${renderStageHero()}
      </div>
      ${renderMessageBox(isChoosing ? MISSION_GUIDE : state.stamina <= LOW_STAMINA ? '体力が残り少ない！「休」を押して休め。' : state.message || '「任」を押して任務を選べ。')}
      <div class="cmd-dock cmd-dock-6 ${isChoosing ? 'cmd-dock-missions' : ''}">${dockHtml}</div>
    </section>
  `;
}

export function renderUpgradeScreen(state) {
  const hero = state.team && state.team[0];
  const pts = state.points ?? 0;
  if (!hero) return renderBaseScreen(state);

  const items =
    hero.pos === '投'
      ? [
          { key: 'speedKmh', label: '球速', disp: `${hero.speedKmh ?? 134}km/h`, btn: '+1km/h', max: (hero.speedKmh ?? 134) >= 165 },
          { key: 'control', label: '制球', disp: renderRankBadge(hero.control ?? 42), btn: '+2', max: (hero.control ?? 42) >= 100 },
          { key: 'staminaStat', label: '持久力', disp: renderRankBadge(hero.staminaStat ?? 42), btn: '+2', max: (hero.staminaStat ?? 42) >= 100 },
          ...ALL_BREAKING_BALLS.map((bb) => {
            const found = (hero.breakingBalls || []).find((b) => b.name === bb.name);
            const lv = found ? found.lv : 0;
            return {
              key: `break:${bb.name}`,
              label: `${pitchName(bb.name)}（${bb.name}）`,
              disp: lv > 0 ? `Lv${lv}` : '未習得',
              btn: lv > 0 ? '+1Lv' : '習得',
              max: lv >= 7,
            };
          }),
        ]
      : [
          { key: 'trajectory', label: '弾道', disp: `${hero.trajectory ?? 2}`, btn: '+1', max: (hero.trajectory ?? 2) >= 4 },
          { key: 'meet', label: '巧打', disp: renderRankBadge(hero.meet ?? 40), btn: '+2', max: (hero.meet ?? 40) >= 100 },
          { key: 'power', label: '長打力', disp: renderRankBadge(hero.power ?? 42), btn: '+2', max: (hero.power ?? 42) >= 100 },
          { key: 'speed', label: '走力', disp: renderRankBadge(hero.speed ?? 44), btn: '+2', max: (hero.speed ?? 44) >= 100 },
          { key: 'arm', label: '肩力', disp: renderRankBadge(hero.arm ?? 42), btn: '+2', max: (hero.arm ?? 42) >= 100 },
          { key: 'defense', label: '守備力', disp: renderRankBadge(hero.defense ?? 42), btn: '+2', max: (hero.defense ?? 42) >= 100 },
          { key: 'errorAvoid', label: 'エラー回避', disp: renderRankBadge(hero.errorAvoid ?? 40), btn: '+2', max: (hero.errorAvoid ?? 40) >= 100 },
        ];

  const rows = items
    .map((s) => {
      const cost = getUpgradeCost(hero, s.key);
      return `
        <div class="upgrade-row">
          <div class="upgrade-info">
            <span class="upgrade-name">${s.label}</span>
            <span class="upgrade-val">${s.disp}</span>
          </div>
          <button class="upgrade-btn" data-action="upgrade-hero" data-stat="${s.key}" ${pts < cost || s.max ? 'disabled' : ''}>
            ${s.max ? 'MAX' : `${s.btn}（${cost}pt）`}
          </button>
        </div>
      `;
    })
    .join('');

  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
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
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="goto-prev"><span class="tile-char">戻る</span></button>
      </div>
    </section>
  `;
}

export function renderBombScreen(state, cursorIndex = 0) {
  const buttons = SHELTERS.map(
    (name, i) => `
        <button class="tile-btn tile-danger ${i === cursorIndex ? 'is-cursor' : ''}" data-action="choose-shelter" data-choice="${i}">
          <span class="tile-char">${name}</span>
          <span class="tile-sub">隠れる</span>
        </button>`
  ).join('');

  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      ${renderBombStage(state, cursorIndex)}
      ${renderMessageBox(state.message || 'どの防空壕に隠れる？')}
      <div class="cmd-dock cmd-dock-6">${buttons}</div>
    </section>
  `;
}

export function renderBombFallScreen(state) {
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      ${renderBombFallStage(state)}
      ${renderMessageBox(`${SHELTERS[state.bomb.choice]}番の壕に隠れた！ ${state.message}`)}
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="resolve-bomb" data-choice="${state.bomb.choice}"><span class="tile-char">次へ</span></button>
      </div>
    </section>
  `;
}

export function renderMissionResultScreen(state) {
  const m = state.lastMission;
  const logHtml = (m?.logs || ['任務から帰還した。']).map((line) => `<div>・${line}</div>`).join('');

  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="game-stage stage-result">
        <div class="result-log">${logHtml}</div>
      </div>
      ${renderMessageBox(
        m?.gainedAbility
          ? `${m.gainedAbility.name}が「${m.gainedAbility.ability.name}」を覚えた！`
          : state.message || '次の週へ進む準備ができた。'
      )}
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="close-mission"><span class="tile-char">次へ進む</span></button>
      </div>
    </section>
  `;
}

export function renderEventScreen(state) {
  return `
    <section class="game-screen">
      ${renderEventStage(state)}
      ${renderStatusHeader(state)}
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="event-next"><span class="tile-char">${eventButton(state)}</span></button>
      </div>
    </section>
  `;
}

function renderItemsTabHtml(state) {
  const items = Array.isArray(state.items) ? state.items : [];
  const rows = items
    .map((entry) => {
      const def = ITEM_DEFS[entry.id];
      if (!def || ((entry.qty ?? 0) <= 0 && def.category === 'consumable')) return '';
      const rowClass =
        def.category === 'passive'
          ? 'is-passive'
          : def.category === 'curse'
            ? 'is-curse'
            : '';
      const qtyHtml =
        def.category === 'consumable'
          ? `<span class="item-qty">×${entry.qty}</span>`
          : `<span class="item-qty">[${def.category === 'curse' ? '厄' : '永続'}]</span>`;
      const btnLabel = def.isTobacco ? '一服' : '使う';
      const btnHtml =
        def.category === 'consumable'
          ? `<button type="button" class="item-use-btn" data-action="use-item" data-item-id="${def.id}">${btnLabel}</button>`
          : '';
      return `
        <div class="item-row ${rowClass}">
          <div class="item-info">
            <div class="item-name">${def.name}${qtyHtml}</div>
            <div class="item-desc">${def.desc}</div>
          </div>
          ${btnHtml}
        </div>
      `;
    })
    .join('');

  return `
    <div class="item-list">
      ${rows || '<div class="item-desc">道具袋は空だ。</div>'}
    </div>
  `;
}

export function renderSmokeInsertScreen(state) {
  const s = state.activeSmoke || {
    name: '配給煙草・蝙蝠',
    line: '「ふぅ……紫煙の向こうは、少しだけ静かだ。」',
    desc: '士気+10。弱点・病癖（赤）の影響を一時抑止',
  };
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="smoke-insert">
        <div class="smoke-puff"></div>
        <div class="smoke-puff smoke-puff--2"></div>
        <div class="smoke-puff smoke-puff--3"></div>
        <div class="smoke-title">${s.name}</div>
        <div class="smoke-line">${s.line}</div>
        <div class="smoke-desc">${s.desc}</div>
        <button type="button" class="smoke-close-btn" data-action="close-smoke">もどる</button>
      </div>
      ${renderMessageBox(s.line)}
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="close-smoke"><span class="tile-char">もどる</span></button>
      </div>
    </section>
  `;
}

export function renderRosterScreen(state) {
  const viewTab = state.viewTab === 'items' ? 'items' : 'team';
  const tabBar = `
    <div class="roster-tabs">
      <button type="button" class="roster-tab-btn ${viewTab === 'team' ? 'is-active' : ''}" data-action="switch-view-tab" data-tab="team">隊員</button>
      <button type="button" class="roster-tab-btn ${viewTab === 'items' ? 'is-active' : ''}" data-action="switch-view-tab" data-tab="items">道具袋</button>
    </div>
  `;

  if (viewTab === 'items') {
    return `
      <section class="game-screen">
        ${renderStatusHeader(state)}
        <div class="roster-list">
          ${tabBar}
          ${renderItemsTabHtml(state)}
        </div>
        ${renderMessageBox('タバコや食糧を使うと効果を発揮する。')}
        <div class="cmd-dock">
          <button class="tile-btn tile-wide is-cursor" data-action="goto-prev"><span class="tile-char">戻る</span></button>
        </div>
      </section>
    `;
  }

  const rows = (state.team || [])
    .map((p, idx) => {
      const statusCls = (p.status || STATUS_DEFAULT) === STATUS_DEFAULT ? 'badge-ok' : 'badge-warn';
      const abBadges = (p.abilities || [])
        .map((a) => `<span class="badge ${isGoodAbility(a) ? 'badge-pos' : 'badge-neg'}">${a.name}</span>`)
        .join('');

      const statsHtml =
        p.pos === '投'
          ? `<div class="stat-line"><span>球速<b>${p.speedKmh ?? 132}km</b></span><span>制${renderRankBadge(p.control ?? 40)}</span><span>持${renderRankBadge(p.staminaStat ?? 40)}</span></div>`
          : `<div class="stat-line"><span>弾<b>${p.trajectory ?? 2}</b></span><span>巧${renderRankBadge(p.meet ?? 40)}</span><span>長${renderRankBadge(p.power ?? 40)}</span><span>走${renderRankBadge(p.speed ?? 40)}</span></div>`;

      return `
        <button class="roster-row roster-btn" data-action="open-member" data-index="${idx}">
          ${renderFaceSlot(p)}
          <div class="roster-body">
            <div class="roster-main">
              <span>${idx === 0 ? '★ ' : ''}${p.name}（${p.pos}）</span>
              <span class="badge ${statusCls}">${p.status || STATUS_DEFAULT}</span>
            </div>
            ${statsHtml}
            ${abBadges ? `<div style="margin-top:2px;">${abBadges}</div>` : ''}
          </div>
          <span class="detail-arrow">▶</span>
        </button>
      `;
    })
    .join('');

  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="roster-list">
        ${tabBar}
        ${rows}
      </div>
      ${renderMessageBox('隊員をタップすると詳細能力・特殊能力を確認できる。')}
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="goto-prev"><span class="tile-char">戻る</span></button>
      </div>
    </section>
  `;
}

export function renderMemberDetailScreen(state) {
  const idx = state.selectedMemberIndex ?? 0;
  const p = (state.team || [])[idx];
  if (!p) return renderRosterScreen(state);

  const statusCls = (p.status || STATUS_DEFAULT) === STATUS_DEFAULT ? 'badge-ok' : 'badge-warn';
  const abList = (p.abilities || []).length
    ? p.abilities
        .map(
          (a) => `
          <div class="detail-ab-row">
            <span class="badge ${isGoodAbility(a) ? 'badge-pos' : 'badge-neg'}">${a.name}</span>
            <span class="detail-ab-desc">${a.desc || (isGoodAbility(a) ? '試合で有利に働く特殊能力。' : '試合で不利に働く特殊能力。')}</span>
          </div>
        `
        )
        .join('')
    : '<div style="font-size:11px;color:#555;">特殊能力なし</div>';

  const statsDetail =
    p.pos === '投'
      ? `
        <div class="detail-grid">
          <div>球速：<b>${p.speedKmh ?? 132} km/h</b></div>
          <div>制球：${renderRankBadge(p.control ?? 40)}</div>
          <div>持久力：${renderRankBadge(p.staminaStat ?? 40)}</div>
        </div>
        <div class="detail-sub">変化球：${(p.breakingBalls || []).length ? p.breakingBalls.map((b) => `${pitchName(b.name)} Lv${b.lv}`).join(' ／ ') : 'なし'}</div>
      `
      : `
        <div class="detail-grid">
          <div>弾道：<b>${p.trajectory ?? 2}</b></div>
          <div>巧打：${renderRankBadge(p.meet ?? 40)}</div>
          <div>長打力：${renderRankBadge(p.power ?? 42)}</div>
          <div>走力：${renderRankBadge(p.speed ?? 44)}</div>
          <div>肩力：${renderRankBadge(p.arm ?? 42)}</div>
          <div>守備力：${renderRankBadge(p.defense ?? 42)}</div>
          <div>エラー回避：${renderRankBadge(p.errorAvoid ?? 40)}</div>
        </div>
      `;

  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="detail-panel">
        <div class="detail-head">
          ${renderFaceSlot(p)}
          <div style="flex:1;">
            <div style="font-weight:900;font-size:14px;">${p.name}（${p.pos}）</div>
            <div style="font-size:10px;">${p.rank ? `${p.rank}・${p.role}` : p.isUnique !== false ? '固有キャラクター' : '補充兵（モブ）'}</div>
          </div>
          <span class="badge ${statusCls}">${p.status || STATUS_DEFAULT}</span>
        </div>
        ${p.personality ? `<div class="detail-bio">${p.personality}</div>` : ''}
        ${statsDetail}
        ${p.subPos?.length ? `<div class="detail-sub">サブ守備：${p.subPos.join('・')}</div>` : ''}
        <div class="detail-ab-box">
          <div class="detail-sub" style="margin-bottom:4px;">特殊能力</div>
          ${abList}
        </div>
      </div>
      ${renderMessageBox(memberLine(p, state.morale ?? 0) || 'Bボタンまたは「戻る」で名簿に戻ります。')}
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="goto-roster-back"><span class="tile-char">名簿へ戻る</span></button>
      </div>
    </section>
  `;
}

export function renderEndScreen(state, isGameOver) {
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="game-stage ${isGameOver ? 'stage-bomb' : 'stage-command'}">
        <div class="result-log" style="text-align:center;">
          <div style="font-size:16px; margin-bottom:6px;">${isGameOver ? 'ゲームオーバー' : '生還・クリア'}</div>
          <div>${state.message}</div>
          <div style="margin-top:6px;">最終評価：${state.rating} ／ 士気：${state.morale}</div>
        </div>
      </div>
      ${renderMessageBox(isGameOver ? 'また挑戦してくれ。' : 'よく生き抜いた！')}
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="restart"><span class="tile-char">最初からやり直す</span></button>
      </div>
    </section>
  `;
}

function renderDiamondMini(runnersStr) {
  const r = runnersStr || 'なし';
  const on1 = r.includes('1塁') || r.includes('1・2塁') || r.includes('1・3塁') || r === '満塁';
  const on2 = r.includes('2塁') || r.includes('1・2塁') || r.includes('2・3塁') || r === '満塁';
  const on3 = r.includes('3塁') || r.includes('1・3塁') || r.includes('2・3塁') || r === '満塁';
  return `
    <div class="rm-diamond" aria-label="走者:${r}">
      <span class="rm-base rm-b2 ${on2 ? 'is-on' : ''}"></span>
      <span class="rm-base rm-b3 ${on3 ? 'is-on' : ''}"></span>
      <span class="rm-base rm-b1 ${on1 ? 'is-on' : ''}"></span>
      <span class="rm-base rm-bh"></span>
    </div>
  `;
}

function renderCountLights(balls, strikes, outs) {
  const bCount = Math.max(0, Math.min(3, balls ?? 0));
  const sCount = Math.max(0, Math.min(2, strikes ?? 0));
  const oCount = Math.max(0, Math.min(2, outs ?? 0));
  return `
    <div class="rm-bso">
      <div class="rm-bso-row"><span class="rm-bso-lbl lbl-b">悪</span>${[0,1,2].map(i => `<span class="rm-lamp ${i < bCount ? 'is-ball' : ''}"></span>`).join('')}</div>
      <div class="rm-bso-row"><span class="rm-bso-lbl lbl-s">正</span>${[0,1].map(i => `<span class="rm-lamp ${i < sCount ? 'is-strike' : ''}"></span>`).join('')}</div>
      <div class="rm-bso-row"><span class="rm-bso-lbl lbl-o">死</span>${[0,1].map(i => `<span class="rm-lamp ${i < oCount ? 'is-out' : ''}"></span>`).join('')}</div>
    </div>
  `;
}

// 得点板のチーム名の前に出す、チームの色の印
function renderTeamChip(color) {
  return `<i class="rm-team-chip" style="background:${color}"></i>`;
}

export function renderRoyalMatchScreen(state) {
  const m = state.royalMatch;
  const team = getMatchTeam(state, m);
  const hero = state.team?.[0] || { name: state.heroName || '前田', pos: '投' };
  const pitcher = team.find((p) => p.pos === '投' || p.pos === 'P') || hero;

  if (!m) {
    const sched = ROYAL_MATCH_SCHEDULE.find((s) => s.week === state.week) || {
      week: state.week,
      title: '御前試合',
      enemyTeam: '第二遊撃隊',
      enemyPower: 45,
    };
    return `
      <section class="game-screen">
        ${renderStatusHeader(state)}
        <div class="rm-field-stage">
          <div class="rm-score-board">
            <div class="rm-inning-box">
              <div class="rm-inning-main">${sched.week}週</div>
              <div class="rm-inning-sub">${sched.title}</div>
            </div>
            <div class="rm-linescore">
              <div class="rm-team-line">${renderTeamChip(OWN_TEAM_COLOR)}<span>自軍</span><b>0</b></div>
              <div class="rm-team-line">${renderTeamChip(teamStyle(sched.enemyTeam).main)}<span>${sched.enemyTeam}</span><b>0</b></div>
            </div>
          </div>
          <div class="rm-center-banner">
            <div class="rm-vs-title">${sched.title} — ${sched.enemyTeam}</div>
            <div class="rm-vs-sub">相手戦力 ${sched.enemyPower} ／ 部隊 ${team.length}名</div>
          </div>
        </div>
        ${renderMessageBox(state.message || '司令官の前で勝利を見せろ！')}
        <div class="cmd-dock">
          <button class="tile-btn tile-wide is-cursor" data-action="start-royal-match">
            <span class="tile-char">試合開始</span>
          </button>
        </div>
      </section>
    `;
  }

  const currentBatter =
    m.half === 'top' && team.length > 0
      ? team[(m.batterIndex ?? 0) % team.length]
      : enemyBatterOf(m);
  const activePitcher =
    m.half === 'bottom'
      ? team.find((p) => p.name === m.activePitcherName) || pitcher
      : enemyPitcherOf(m);

  const lastLog = (m.logs && m.logs.length > 0) ? m.logs[m.logs.length - 1] : '';
  const isAtk = m.half === 'top';
  const isWaitingDefense = needsDefense(m);
  const cards = !m.done && m.needsIntervention ? (m.tactics || []) : [];

  const isAiming = Boolean(m.aim) && cards.length > 0;
  const isChoosingShift = Boolean(m.isChoosingShift) && m.half === 'bottom' && cards.length > 0;
  const isConfirming = Boolean(m.confirm) && !m.done && !isWaitingDefense;
  const cardsHtml = isConfirming
    ? renderConfirmPanel(m, { heroName: hero.name || m.focusPlayer, messengerName: state.team?.[1]?.name ?? '伝令兵' })
    : isAiming
    ? renderAimCards(m, getRunnerNames(m))
    : isChoosingShift
    ? renderShiftCards(m, getRunnerNames(m))
    : cards.length
    ? `
      <div class="rm-card-strip">
        ${cards.map((t) => `
          <button type="button" class="rm-tactic-card ${isAtk ? 'is-atk' : 'is-def'}" data-action="match-tactic" data-tactic-id="${t.id}">
            <span class="rm-card-cost">${t.lv ?? 1}</span>
            <span class="rm-card-art">${renderCardArt(t.id)}</span>
            <span class="rm-card-name">${t.name}${TACTIC_GLOSS[t.id] ? `<i class="gloss">${TACTIC_GLOSS[t.id]}</i>` : ''}</span>
          </button>
        `).join('')}
      </div>
    `
    : (!m.done && !isWaitingDefense
        ? `
          <div class="rm-card-strip">
            <button type="button" class="rm-tactic-card is-atk" data-action="match-tactic" data-tactic-id="auto_atk">
              <span class="rm-card-cost">▶</span>
              <span class="rm-card-art">⚾</span>
              <span class="rm-card-name">次の打席へ</span>
            </button>
          </div>
        `
        : '');

  const denreiCount = isAtk ? (m.denreiAtk ?? 0) : (m.denreiDef ?? 0);
  const heroName = hero.name || m.focusPlayer;
  const canUnique = !m.done && !m.uniqueTacticUsed?.[heroName] && team.some(({ name }) => name === heroName);

  return `
    <section class="game-screen">
      ${renderScoreboard(m)}
      <div class="rm-field-stage">
        <div class="rm-hud-top">
          <div class="rm-score-board">
            <div class="rm-inning-box">
              <div class="rm-inning-main">${m.inning || `${m.inningNum}回${isAtk ? '表' : '裏'}`}</div>
              <div class="rm-inning-sub">${m.title}</div>
            </div>
            <div class="rm-linescore">
              <div class="rm-team-line">${renderTeamChip(OWN_TEAM_COLOR)}<span>自軍</span><b>${m.score?.team ?? 0}</b></div>
              <div class="rm-team-line">${renderTeamChip(teamStyle(m.enemyTeam).main)}<span>${m.enemyTeam}</span><b>${m.score?.enemy ?? 0}</b></div>
            </div>
          </div>
          ${renderCountLights(m.balls ?? 0, m.strikes ?? 0, m.outs ?? 0)}
          ${renderDiamondMini(m.runners)}
        </div>

        <div class="rm-scene" data-enemy-team="${m.enemyTeam}">
          <canvas role="img" aria-label="投手と打者の対戦"></canvas>
        </div>

        <div class="rm-matchup">
          ${renderBatterPlate(currentBatter, m.pinch?.[currentBatter.id] ?? currentBatter.pos ?? '野', isAtk ? battingStatsOf(currentBatter) : enemyBattingStats(m, currentBatter))}
          ${renderPitcherPlate(isWaitingDefense ? null : activePitcher, (isAtk ? m.pitchCount?.enemy : m.pitchCount?.team) ?? 0, isAtk ? enemyPitchingStats(m) : pitchingStatsOf(activePitcher), isAtk ? m.stamina.enemy : m.stamina.team)}
        </div>

        ${cards.length ? renderShiftPanel(m) : ''}
        <div class="rm-deck-panel">
          <div class="rm-sub-controls">
            <button type="button" class="rm-mini-btn" data-action="match-denrei" ${denreiCount <= 0 || m.done ? 'disabled' : ''}>伝令(${denreiCount})</button>
            <button type="button" class="rm-mini-btn" data-action="match-unique" ${!canUnique ? 'disabled' : ''}>固有${canUnique ? '' : '(済)'}</button>
            <button type="button" class="rm-mini-btn" data-action="match-sub" ${canSubstitute(m) ? '' : 'disabled'}>交代</button>
          </div>
          ${cardsHtml}
        </div>
      </div>
      ${renderMessageBox(isConfirming ? CONFIRM_PROMPT[m.confirm] : isAiming ? aimPrompt(m) : isChoosingShift ? SHIFT_PROMPT : m.done ? m.resultText : (lastLog || state.message || '戦術カードを選べ！'))}
      <div class="cmd-dock">
        ${
          m.done
            ? `<button class="tile-btn tile-wide is-cursor" data-action="finish-royal-match"><span class="tile-char">試合終了・次へ</span></button>`
            : isConfirming
            ? CONFIRM_DOCK
            : isWaitingDefense
            ? `<button class="tile-btn tile-wide is-cursor" data-action="match-sub"><span class="tile-char">守備位置を決める</span></button>`
            : isAiming
            ? `<button class="tile-btn tile-wide is-cursor" data-action="match-aim-commit"><span class="tile-char">${aimConfirm(m)}</span></button>`
            : isChoosingShift
            ? `<button class="tile-btn tile-wide is-cursor" data-action="match-shift-open"><span class="tile-char">この布陣で守る</span></button>`
            : `<button class="tile-btn tile-wide" data-action="match-tactic" data-tactic-id="${cards[0]?.id || 'auto_atk'}"><span class="tile-char">決定（選択戦術で進行）</span></button>`
        }
      </div>
    </section>
  `;
}
