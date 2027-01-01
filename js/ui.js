import { inningText, sidesOf } from './innings.js';
import { duskOf } from './weather.js';
import { renderWeatherTag, weatherClass, weatherStyle } from './ui_weather.js';
import { renderRecordBox, renderRecordStrip } from './ui_record.js';
import { renderAimMark, renderControlSwitch } from './control_switch.js';
import { stageClassOf } from './ballparks.js';
import { MISSIONS, STATUS_DEFAULT } from './config.js';
import { canRest, restGain, successRate } from './hardship.js';
import { withAbilities } from './war_abilities.js';
import { heroIllness } from './illness.js';
import { renderStatusBadge } from './ui_status.js';
import { BAG_GUIDE, renderBag } from './ui_bag.js';
import { renderAbilityBadge, renderAbilityIcon, renderRankMark } from './ui_ability.js';
import { renderPortrait } from './ui_portrait.js';
import { rankingNote, renderRanking } from './ui_ranking.js';
import { renderRosterTabs } from './ui_roster_tabs.js';
import { renderTeamPower } from './ui_team_power.js';
import { canPitch } from './lineup.js';
import { statsOf } from './member_stats.js';
import { battingStatsOf, extraTactics, getMatchTeam, isLeftOnField, getRunnerNames, pitchingStatsOf, scheduledMatchOf, getFormsOnField } from './royal_match.js';
import { canSubstitute, needsDefense } from './substitution.js';
import { renderSitBar } from './ui_sit_on.js';
import { renderWatchBar, watchClass } from './ui_record_watch.js';
import { aimConfirm, aimPrompt, pitchesOf, renderAimCards, renderShiftCards, renderShiftPanel, SHIFT_PROMPT } from './ui_shift.js';
import {
  getUpgradeCost,
  isCurseIslandShown,
  RETURN_ALLOW_WEEK,
  toRank,
} from './flow.js';
import { renderTeamBadge, shortTeamName } from './team_badge.js';
import { ownTeamName } from './team_colors.js';
import { TACTIC_GLOSS } from './words.js';
import { noticeText } from './rival_staff.js';
import { enemyBatterOf, enemyBattingStats, enemyPitcherOf, enemyPitchingStats } from './rivals.js';
import { renderCommandButtons } from './ui_command.js';
import { moveOnField } from './unique_moves.js';
import { canSendMessenger, messagesLeft } from './messengers.js';
import { renderMessengerScreen } from './ui_messenger.js';
import { ownAbilities, rivalAbilities } from './ability_show.js';
import { extraLevelOf } from './matchup.js';
import { renderAbilityScreen, renderAbilityStrip, renderCardMark } from './ui_ability_show.js';
import { canHuddle } from './huddle.js';
import { canPass } from './pass_play.js';
import { PASS_DOCK, PASS_PROMPT, renderPassBar, renderPassPanel } from './ui_pass.js';
import { DOUBLE_DOCK, DOUBLE_PROMPT, isDoubleAsked, renderDoubleBar, renderDoublePanel } from './ui_double.js';
import { renderWarmBar } from './ui_bullpen.js';
import { HOME_STEAL_DOCK, HOME_STEAL_PROMPT, isHomeStealAsked, renderHomeStealBar, renderHomeStealPanel } from './ui_home_steal.js';
import { HIDDEN_DOCK, HIDDEN_PROMPT, isHiddenAsked, renderHiddenBar, renderHiddenPanel } from './ui_hidden.js';
import { isPickoffAsked, PICKOFF_DOCK, PICKOFF_PROMPT, renderPickoffBar, renderPickoffPanel } from './ui_pickoff.js';
import { CONFIRM_DOCK, CONFIRM_PROMPT, HUDDLE_PROMPT, renderConfirmPanel, renderHuddleBar, renderHuddlePanel, renderRushPanel, RUSH_DOCK, RUSH_PROMPT } from './ui_confirm.js';
import { pitchName } from './pitch_types.js';
import { renderCardArt } from './ui_card_art.js';
import { isClinicOpen } from './clinic.js';
import { askTextOf, renderCommandDock } from './command_dock.js';
import { isDenKnown } from './den.js';
import { denTile } from './ui_den.js';
import { isAtShelf, isShelfKnown } from './island.js';
import { shelfTile } from './ui_shelf.js';
import { isTimeless } from './events.js';
import { nightOf } from './kaii.js';
import { renderNightScreen } from './ui_night.js';
import { hasLizardTile, lizardTile } from './ui_lizard.js';
import { previewFront, renderWarMap } from './ui_map.js';
import { SHELTERS, renderBombFallStage, renderBombStage } from './ui_bomb.js';
import { escapeText, renderEventDock, renderEventStage, renderStageHero } from './ui_event.js';
import { renderGameover } from './ui_gameover.js';
import { renderStatusHeader } from './ui_hud.js';
import { isHomeward } from './homeward.js';
import { renderHomeward } from './ui_homeward.js';
import { renderOrderTags } from './ui_orders.js';
import { renderResultStage } from './ui_result.js';
import { renderScoreboard } from './ui_scoreboard.js';
import { battingLabel, handLabel, pitchingLabel } from './player_forms.js';
import { renderFormScreen } from './ui_forms.js';
import { growthOf } from './form_growth.js';
import { upgradeGroupsOf } from './upgrade_menu.js';
import { renderBatterPlate, renderPitcherPlate } from './ui_nameplate.js';

function renderRankBadge(val) {
  const r = toRank(val);
  return `<span class="rank-badge rank-${r}">${r}</span><span class="stat-num">${val}</span>`;
}

const HIGH_MORALE = 70;

// 隊員のひとこと。具合が悪いとき、士気が高いとき、ふだんで変わる
function memberLine({ lines, status }, morale) {
  if (!lines) return '';
  if ((status || STATUS_DEFAULT) !== STATUS_DEFAULT) return lines.pinch;
  return morale >= HIGH_MORALE ? lines.happy : lines.base;
}

function renderMessageBox(text) {
  return `
    <div class="msg-bar">
      <div class="msg-inner">${text}</div>
    </div>
  `;
}

// 試合の名前は枠に1行で入らないので、「・」の所で改行する
const breakTitle = (title) => title.replace('・', '<br>');

export function renderTopBar(soundEnabled) {
  return `
    <div class="handheld-top-bezel">
      <span class="power-led ${soundEnabled ? 'led-on' : ''}">●</span>
      <span class="bezel-brand">ALL QUIET IN THE OUTFIELD</span>
      <button class="sound-switch ${soundEnabled ? 'is-on' : ''}" data-action="toggle-sound" aria-label="音声切替">
        <span class="switch-label">SOUND</span>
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
    <div class="start-pad">
      <button type="button" class="start-btn" data-action="open-handbook" data-chapter="abilities" aria-label="セレクトボタン（特殊能力一覧）"><i></i><span>SELECT</span></button>
      <button type="button" class="start-btn" data-action="open-handbook" aria-label="スタートボタン（手引書）"><i></i><span>START</span></button>
    </div>
  `;
}

export function renderCommandScreen(state, cursorIndex = 0) {
  const canReturn = state.week >= RETURN_ALLOW_WEEK;
  const hasCurse = isCurseIslandShown(state);
  const hasClinic = isClinicOpen(state);
  const askText = askTextOf(state);

  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      ${renderWarMap(previewFront(state, askText ? null : cursorIndex, hasCurse, hasClinic), hasCurse, hasClinic)}
      ${renderMessageBox(askText ?? (state.message || '派遣する戦線（4週間）を選べ！'))}
      ${renderCommandDock({ saveAsk: state.saveAsk, cursorIndex, hasCurse, hasClinic, canReturn })}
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
const LOW_STAMINA = -MISSIONS.danger.failStamina;
const lowStaminaText = (state) => (canRest(state) ? '体力が残り少ない！「休」を押して休め。' : '体力が残り少ない！「安全」な任務でしのげ。');

function restNote(state) {
  if (state.hasRested) return '休養済み';
  return heroIllness(state) ? '病気全快' : `体力+${restGain(state)}`;
}

const baseDock = (state) => [
  { label: '任', sub: '任務', action: 'open-missions' },
  { label: '休', sub: restNote(state), action: 'do-rest', cls: 'tile-rest' },
  { label: '昇', sub: '強化', action: 'goto-upgrade' },
  { label: '見', sub: '名簿', action: 'goto-roster' },
  ...(isDenKnown(state) ? [denTile(state)] : []),
  ...(isShelfKnown(state) && isAtShelf(state) ? [shelfTile(state)] : []),
  ...(hasLizardTile(state) ? [lizardTile(state)] : []),
  { label: '保', sub: 'セーブ', action: 'manual-save' },
];

// 成功率と、成功したとき〜失敗したときに減る体力
const missionDock = (state) => [
  ...Object.values(MISSIONS).map((mission) => withAbilities(state, mission)).map(({ id, stamina, failStamina }) => ({
    label: MISSION_CHOICES[id].name, sub: `成功${Math.round(successRate(state, id) * 100)}%<br>体力${stamina === failStamina ? stamina : `${stamina}〜${-failStamina}`}`, action: 'do-mission', risk: id, cls: `tile-mission-${id}`,
  })),
  { label: '戻る', action: 'close-missions' },
];

const MISSION_GUIDE = `任務を選べ。${Object.values(MISSION_CHOICES).map(({ name, note }) => `${name}＝${note}`).join('／')}`;

export function renderBaseScreen(state, cursorIndex = 0) {
  if (nightOf(state)) return renderNightScreen(state, cursorIndex, escapeText);
  const isChoosing = state.screen === 'mission_select';
  const isCurse = state.front === 'curse';

  const stageClass = isCurse ? 'stage-curse' : state.front === 'north' ? 'stage-north' : state.front === 'west' ? 'stage-west' : 'stage-south';

  const dockHtml = (isChoosing ? missionDock(state) : baseDock(state))
    .map((it, idx) => `
      <button class="tile-btn ${it.cls || ''} ${idx === cursorIndex ? 'is-cursor' : ''}" data-action="${it.action}" ${it.risk ? `data-risk="${it.risk}"` : ''} ${it.isOff || (it.action === 'do-rest' && !canRest(state)) ? 'disabled' : ''}>
        <span class="tile-char">${it.label}</span>
        ${it.sub ? `<span class="tile-sub">${it.sub}</span>` : ''}
      </button>
    `)
    .join('');

  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="game-stage ${stageClass}">
        ${renderOrderTags(state)}
        ${renderStageHero(heroIllness(state) ? 'cry' : 'base')}
      </div>
      ${renderMessageBox(isChoosing ? MISSION_GUIDE : state.stamina <= LOW_STAMINA ? lowStaminaText(state) : state.message || '「任」を押して任務を選べ。')}
      <div class="cmd-dock cmd-dock-6 ${isChoosing ? 'cmd-dock-missions' : ''}">${dockHtml}</div>
    </section>
  `;
}

export function renderUpgradeScreen(state) {
  const hero = state.team && state.team[0];
  const pts = state.points ?? 0;
  if (!hero) return renderBaseScreen(state);

  const MARKS = { easy: '得意', hard: '苦手' }; // いまのフォームで、上げやすい能力と上げにくい能力
  const renderRow = (s) => {
    const cost = getUpgradeCost(hero, s.key);
    const growth = s.max ? null : growthOf(hero, s.key);
    return `${s.head ? `<div class="upgrade-way">${s.head}</div>` : ''}
        <div class="upgrade-row">
          <div class="upgrade-info">
            <span class="upgrade-name">${s.label}${s.note ? `<small>${s.note}</small>` : ''}</span>
            <span class="upgrade-val">${s.disp ?? renderRankBadge(s.rank)}</span>
            ${growth ? `<i class="upgrade-mark is-${growth}">${MARKS[growth]}</i>` : ''}
          </div>
          <button class="upgrade-btn" data-action="upgrade-hero" data-stat="${s.key}" ${pts < cost || s.max ? 'disabled' : ''}>
            ${s.max ? 'MAX' : `${s.btn}（${cost}pt）`}
          </button>
        </div>
      `;
  };
  const rows = upgradeGroupsOf(hero)
    .map(({ title, items }) => `${title ? `<div class="upgrade-group">${title}</div>` : ''}${items.map(renderRow).join('')}`)
    .join('');

  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="upgrade-panel">
        <div class="upgrade-head">
          ${renderPortrait(hero)}
          <div class="upgrade-who">
            <span class="upgrade-hero-name">${hero.name}（${hero.pos}）</span>
            <span class="upgrade-pts">経験点：${pts}</span>
            ${(hero.abilities ?? []).some(({ id }) => id === 'gunsen') ? '<span class="upgrade-off">2割引</span>' : ''}
          </div>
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

// 成否は紙の1行目に出ているので、下の欄では繰り返さない
const nextStepText = ({ message, lastMission, tourWeeksLeft }) => {
  if (message && message !== lastMission?.logs?.[0]) return message;
  return tourWeeksLeft > 0 ? `派遣、残${tourWeeksLeft}週。` : '派遣期間、満了。';
};

export function renderMissionResultScreen(state) {
  const m = state.lastMission;

  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      ${renderResultStage(m, state.pyoPending)}
      ${renderMessageBox(
        m?.gainedAbility
          ? `${m.gainedAbility.name}が「${m.gainedAbility.ability.name}」を覚えた！`
          : nextStepText(state)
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
      ${isTimeless(state) ? '' : renderStatusHeader(state)}
      ${renderEventDock(state)}
    </section>
  `;
}

// canVersus は、残した部隊があって、対戦の画面を開けるとき true
export function renderRosterScreen(state, canVersus = false) {
  const viewTab = ['items', 'ranking'].includes(state.viewTab) ? state.viewTab : 'team';
  const tabBar = renderRosterTabs(viewTab, canVersus);

  if (viewTab === 'ranking') {
    return `
      <section class="game-screen">
        ${renderStatusHeader(state)}
        <div class="roster-list is-ranking">${tabBar}${renderRanking(state.team, state.rankKind)}</div>
        ${renderMessageBox(rankingNote(state.team, state.rankKind))}
        <div class="cmd-dock">
          <button class="tile-btn tile-wide is-cursor" data-action="goto-prev"><span class="tile-char">戻る</span></button>
        </div>
      </section>`;
  }
  if (viewTab === 'items') {
    return `
      <section class="game-screen">
        ${renderStatusHeader(state)}
        <div class="roster-list">
          ${tabBar}
          ${renderBag(state)}
        </div>
        ${renderMessageBox(state.itemNote || BAG_GUIDE)}
        <div class="cmd-dock">
          <button class="tile-btn tile-wide is-cursor" data-action="goto-prev"><span class="tile-char">戻る</span></button>
        </div>
      </section>
    `;
  }

  const rows = (state.team || [])
    .map((p, idx) => {
      const abBadges = (p.abilities || [])
        .map(renderAbilityBadge)
        .join('');

      const stats = statsOf(p);
      const statsHtml = `
            <div class="stat-line"><span>弾<b>${stats.trajectory}</b></span><span>巧${renderRankBadge(stats.meet)}</span><span>長${renderRankBadge(stats.power)}</span><span>走${renderRankBadge(stats.speed)}</span></div>
            <div class="stat-line ${canPitch(p) ? '' : 'is-unfit'}"><span>球速<b>${stats.speedKmh}km</b></span><span>制${renderRankBadge(stats.control)}</span><span>持${renderRankBadge(stats.staminaStat)}</span></div>`;

      return `
        <button class="roster-row roster-btn" data-action="open-member" data-index="${idx}">
          ${renderPortrait(p)}
          <div class="roster-body">
            <div class="roster-main">
              <span>${idx === 0 ? '★ ' : ''}${p.name}（${p.pos}）</span>
              ${renderStatusBadge(p)}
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
        ${renderTeamPower(state.team)}
        ${rows}
      </div>
      ${renderMessageBox('隊員をタップすると詳細能力・特殊能力を確認できる。')}
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="goto-prev"><span class="tile-char">戻る</span></button>
      </div>
    </section>
  `;
}

export const renderHeroFormScreen = (state, view, tab) =>
  renderFormScreen(state.team[0], view, renderStatusHeader(state), renderMessageBox('動きを見て、フォームを選べ。青い字が得意、赤い字が苦手だ。'), tab);

export function renderMemberDetailScreen(state) {
  const idx = state.selectedMemberIndex ?? 0;
  const p = (state.team || [])[idx];
  if (!p) return renderRosterScreen(state);

  const abList = (p.abilities || []).length
    ? p.abilities
        .map(
          (a) => `
          <div class="detail-ab-row">
            ${renderAbilityIcon(a)}${renderRankMark(a)}${renderAbilityBadge(a)}
            <span class="detail-ab-desc">${a.desc ?? ''}</span>
          </div>
        `
        )
        .join('')
    : '<div style="font-size:11px;color:#555;">特殊能力なし</div>';

  const stats = statsOf(p);
  const statsDetail = `
        <div class="detail-sub">打撃と守備</div>
        <div class="detail-grid">
          <div>弾道：<b>${stats.trajectory}</b></div>
          <div>巧打：${renderRankBadge(stats.meet)}</div>
          <div>長打力：${renderRankBadge(stats.power)}</div>
          <div>走力：${renderRankBadge(stats.speed)}</div>
          <div>肩力：${renderRankBadge(stats.arm)}</div>
          <div>守備：${renderRankBadge(stats.defense)}</div>
          <div>捕球：${renderRankBadge(stats.errorAvoid)}</div>
        </div>
        <div class="detail-sub">投球${canPitch(p) ? '' : '（適性なし。登板できない）'}</div>
        <div class="detail-grid ${canPitch(p) ? '' : 'is-unfit'}">
          <div>球速：<b>${stats.speedKmh} km/h</b></div>
          <div>制球：${renderRankBadge(stats.control)}</div>
          <div>持久力：${renderRankBadge(stats.staminaStat)}</div>
          <div>変化球：${(p.breakingBalls || []).length ? p.breakingBalls.map((b) => `${pitchName(b.name)} Lv${b.lv}`).join(' ／ ') : 'なし'}</div>
        </div>
      `;

  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="detail-panel">
        <div class="detail-head">
          ${renderPortrait(p)}
          <div style="flex:1;">
            <div style="font-weight:900;font-size:14px;">${p.name}（${p.pos}）</div>
            <div style="font-size:10px;">${p.rank ? `${p.rank}・${p.role}` : p.isUnique !== false ? '固有キャラクター' : '補充兵（モブ）'}</div>
          </div>
          ${renderStatusBadge(p)}
        </div>
        ${p.personality ? `<div class="detail-bio">${p.personality}</div>` : ''}
        ${renderRecordBox(p)}${statsDetail}
        <div class="detail-sub fm-row">利き手：${handLabel(p)}　構え：${[battingLabel(p), canPitch(p) && `${pitchingLabel(p)}投げ`].filter(Boolean).join('・')}${idx === 0 ? '<button type="button" class="fm-open" data-action="open-forms">フォームを変える</button>' : ''}</div>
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
  if (isGameOver) return renderGameover(state);
  if (isHomeward(state)) return renderHomeward(state);
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="game-stage stage-command">
        <div class="result-log" style="text-align:center;">
          <div style="font-size:16px; margin-bottom:6px;">生還・クリア</div>
          <div>${state.message}</div>
          <div style="margin-top:6px;">集めたピョー：${state.pyoTotal ?? 0} ／ 士気：${state.morale}</div>
        </div>
      </div>
      ${renderMessageBox('よく生き抜いた！')}
      <div class="cmd-dock">
        <button class="tile-btn tile-wide vs-open" data-action="versus-open"><span class="tile-char">部隊を残して対戦する</span></button>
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
// 球場の左上の得点
function renderTeamLine(name, score, isGuest = false) {
  return `<div class="rm-team-line">${renderTeamBadge(name, { isGuest })}<span>${shortTeamName(name, isGuest)}</span><b>${score}</b></div>`;
}

// 「全作戦」のボタン。弱点「視野狭窄」の隊員のときは、暗くして押せない
const renderAllButton = (canOpen) => (canOpen
  ? '<button class="tile-btn rm-all" data-action="match-all-open"><span class="tile-char">全作戦</span></button>'
  : '<button class="tile-btn rm-all is-narrow" disabled><span class="tile-char">視野狭窄</span></button>');
const GOLD_LEVEL = 7; // このレベルから上の札は、金色で光る

export function renderRoyalMatchScreen(state) {
  const m = state.royalMatch;
  if (m.messenger) return renderMessengerScreen(state);
  if (m.isShowingAbilities) return renderAbilityScreen(state);
  const team = getMatchTeam(state, m);
  const hero = state.team?.[0] || { name: state.heroName || '前田', pos: '投' };
  const pitcher = team.find((p) => p.pos === '投' || p.pos === 'P') || hero;

  if (!m) {
    const sched = scheduledMatchOf(state) || {
      week: state.week,
      title: '御前試合',
      enemyTeam: '第二遊撃隊',
      enemyPower: 45,
    };
    return `
      <section class="game-screen">
        ${renderStatusHeader(state)}
        <div class="rm-field-stage${stageClassOf(sched.enemyTeam)}">
          <div class="rm-score-board">
            <div class="rm-inning-box">
              <div class="rm-inning-main">${sched.week}週</div>
              <div class="rm-inning-sub">${breakTitle(sched.title)}</div>
            </div>
            <div class="rm-linescore">
              ${renderTeamLine(ownTeamName(), 0)}
              ${renderTeamLine(sched.enemyTeam, 0, sched.isGuest)}
            </div>
          </div>
          <div class="rm-center-banner">
            <div class="rm-vs-title">${sched.title} — ${sched.enemyTeam}</div>
            <div class="rm-vs-sub">相手戦力 ${sched.shownPower ?? sched.enemyPower} ／ 部隊 ${team.length}名</div>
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

  const isLeft = isLeftOnField(state, m);
  const ownMember = isAtk ? currentBatter : activePitcher;
  const abilities = cards.length > 0 ? ownAbilities(state, m) : [];
  const isAiming = Boolean(m.aim) && cards.length > 0;
  const isChoosingShift = Boolean(m.isChoosingShift) && m.half === 'bottom' && cards.length > 0;
  const isRushAsked = m.confirm === 'rush' && !m.done && !isWaitingDefense;
  const isHuddleAsked = m.confirm === 'huddle' && canHuddle(m) && !isWaitingDefense;
  const isPassAsked = m.confirm === 'pass' && canPass(m) && cards.length > 0;
  const isConfirming = (m.confirm === 'unique' || isHuddleAsked || isPassAsked || isPickoffAsked(m) || isHiddenAsked(m) || isDoubleAsked(m) || isHomeStealAsked(m)) && !m.done && !isWaitingDefense;
  const isShowingAll = Boolean(m.isShowingAll) && cards.length > 0 && !isAiming && !isChoosingShift && !isConfirming && !isRushAsked;
  const extras = isShowingAll ? extraTactics(m, extraLevelOf(m, ownMember)) : []; // 「全作戦」を開いたときだけ、引いた4枚のあとに並べる
  const cardsHtml = isRushAsked
    ? renderRushPanel()
    : isConfirming
    ? (isPassAsked ? renderPassPanel(m) : isPickoffAsked(m) ? renderPickoffPanel(m) : isHiddenAsked(m) ? renderHiddenPanel(m) : isDoubleAsked(m) ? renderDoublePanel(m, getMatchTeam(state, m)) : isHomeStealAsked(m) ? renderHomeStealPanel(m, getMatchTeam(state, m), getFormsOnField(state, m).batter.isLeft) : isHuddleAsked ? renderHuddlePanel() : renderConfirmPanel(m, { member: ownMember }))
    : isAiming
    ? renderAimCards(m, getRunnerNames(m))
    : isChoosingShift
    ? renderShiftCards(m, getRunnerNames(m))
    : cards.length
    ? `
      ${isShowingAll ? '' : renderControlSwitch(isAtk)}
      <div class="rm-card-strip">
        ${[...cards, ...extras].map((t) => `
          <button type="button" class="rm-tactic-card ${isAtk ? 'is-atk' : 'is-def'}${extras.includes(t) ? ' is-extra' : t.lv >= GOLD_LEVEL ? ' is-gold' : ''}" data-action="match-tactic" data-tactic-id="${t.id}">
            <span class="rm-card-cost">${t.lv ?? 1}</span>
            ${isAtk ? renderAimMark(t.id) : ''}${renderCardMark(abilities, t.id)}<span class="rm-card-art">${renderCardArt(t.id, isLeft)}</span>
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


  return `
    <section class="game-screen">
      ${renderScoreboard(m)}
      <div class="rm-field-stage${stageClassOf(m.enemyTeam)}${weatherClass(m.weather, m)}${watchClass(m, currentBatter?.name)}" style="${weatherStyle(m.weather)}">
        <div class="rm-hud-top">
          <div class="rm-score-board">
            <div class="rm-inning-box">
              <div class="rm-inning-main">${m.inning || inningText(m)}</div>
              <div class="rm-inning-sub">${breakTitle(m.title)}</div>
            </div>
            <div class="rm-linescore">
              ${sidesOf(m).map((side) => (side === 'team' ? renderTeamLine(ownTeamName(), m.score?.team ?? 0) : renderTeamLine(m.enemyTeam, m.score?.enemy ?? 0, m.isGuest))).join('')}
            </div>
          </div>
          ${renderCountLights(m.balls ?? 0, m.strikes ?? 0, m.outs ?? 0)}
          ${renderDiamondMini(m.runners)}
        </div>

        <div class="rm-scene" data-enemy-team="${m.enemyTeam}" data-dusk="${duskOf(m)}">
          <canvas role="img" aria-label="投手と打者の対戦"></canvas>${cards.length ? renderRecordStrip(m, ownMember) : ''}${renderWeatherTag(m.weather)}
        </div>

        <div class="rm-matchup">${cards.length ? renderAbilityStrip(abilities, rivalAbilities(m, state)) : ''}
          ${renderBatterPlate(currentBatter, m.pinch?.[currentBatter.id] ?? currentBatter.pos ?? '野', isAtk ? battingStatsOf(currentBatter) : enemyBattingStats(m, currentBatter))}
          ${renderPitcherPlate(isWaitingDefense ? null : activePitcher, (isAtk ? m.pitchCount?.enemy : m.pitchCount?.team) ?? 0, isAtk ? enemyPitchingStats(m) : pitchingStatsOf(activePitcher), isAtk ? m.stamina.enemy : m.stamina.team)}
        </div>

        ${renderWatchBar(m, currentBatter?.name)}${cards.length ? renderShiftPanel(m, ownMember) : ''}${cards.length && !isConfirming && !isAiming && !isChoosingShift && !isRushAsked ? renderSitBar(m, activePitcher, isAtk ? pitchesOf(m, activePitcher) : activePitcher?.breakingBalls) : ''}
        <div class="rm-deck-panel">
          ${renderWarmBar(m)}${cards.length ? renderHuddleBar(m) + renderPassBar(m) + renderPickoffBar(m) + renderHiddenBar(m) + renderDoubleBar(m) + renderHomeStealBar(m) : ''}${renderCommandButtons({ isDone: Boolean(m.done), denreiLeft: messagesLeft(m), canSend: canSendMessenger(state.team, m), move: moveOnField(m, ownMember), canChange: canSubstitute(m) })}
          ${cardsHtml}
        </div>
      </div>
      ${renderMessageBox(isRushAsked ? RUSH_PROMPT : isPassAsked ? PASS_PROMPT : isPickoffAsked(m) ? PICKOFF_PROMPT : isHiddenAsked(m) ? HIDDEN_PROMPT : isDoubleAsked(m) ? DOUBLE_PROMPT : isHomeStealAsked(m) ? HOME_STEAL_PROMPT : isHuddleAsked ? HUDDLE_PROMPT : isConfirming ? CONFIRM_PROMPT : isAiming ? aimPrompt(m) : isShowingAll ? '今使える、すべての作戦。明るい札は、今日冴えている作戦だ。' : isChoosingShift ? SHIFT_PROMPT : m.done ? m.resultText : ([lastLog, noticeText(m)].filter(Boolean).join('　') || state.message || '戦術カードを選べ！'))}
      <div class="cmd-dock">
        ${
          m.done
            ? `<button class="tile-btn tile-wide is-cursor" data-action="finish-royal-match"><span class="tile-char">試合終了・次へ</span></button>`
            : isRushAsked
            ? RUSH_DOCK
            : isConfirming
            ? isPassAsked ? PASS_DOCK : isPickoffAsked(m) ? PICKOFF_DOCK : isHiddenAsked(m) ? HIDDEN_DOCK : isDoubleAsked(m) ? DOUBLE_DOCK : isHomeStealAsked(m) ? HOME_STEAL_DOCK : CONFIRM_DOCK
            : isWaitingDefense
            ? `<button class="tile-btn tile-wide is-cursor" data-action="match-sub"><span class="tile-char">守備位置を決める</span></button>`
            : isAiming
            ? `<button class="tile-btn tile-wide is-cursor" data-action="match-aim-commit"><span class="tile-char">${aimConfirm(m)}</span></button>`
            : isChoosingShift
            ? `<button class="tile-btn tile-wide is-cursor" data-action="match-shift-open"><span class="tile-char">この布陣で守る</span></button>`
            : isShowingAll
            ? '<button class="tile-btn tile-wide is-cursor" data-action="match-all-close"><span class="tile-char">4枚に戻る</span></button>'
            : `<button class="tile-btn tile-wide" data-action="match-tactic" data-tactic-id="${cards[0]?.id || 'auto_atk'}"><span class="tile-char">決定（選択戦術で進行）</span></button>${cards.length ? renderAllButton(extraLevelOf(m, ownMember) !== null) : ''}`
        }
      </div>
    </section>
  `;
}
