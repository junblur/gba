// 試合前のオーダー画面
import { renderForecast } from './ui_weather.js';
import { orderWord } from './innings.js';
import { renderAbilityBadge, renderAbilityIcon, renderRankMark } from './ui_ability.js';
import { renderStatusIcon, renderStatusMark } from './ui_status.js';
import { battingLabel, handLabel, pitchingLabel } from './player_forms.js';
import { pitchName } from './pitch_types.js';
import { STATUS_DEFAULT } from './config.js';
import { toRank } from './flow.js';
import { canPitch, fitOf, POSITIONS } from './lineup.js';
import { statsOf } from './member_stats.js';
import { ROYAL_MATCH_SCHEDULE } from './royal_match.js';
import { rivalTeam } from './rivals.js';
import { POSITION_CLASSES, renderScout, scoutGuide } from './ui_scout.js';
import { renderVersus } from './ui_team_power.js';

const FIT_MARKS = { good: '○', sub: '△', bad: '×' };
const CONDITION_VIEWS = {
  1: { name: '絶好調', cls: 'best' },
  0.5: { name: '好調', cls: 'good' },
  0: { name: '普通', cls: 'normal' },
  '-0.5': { name: '不調', cls: 'poor' },
  '-1': { name: '絶不調', cls: 'worst' },
};
export const conditionOf = (member, conditions) => CONDITION_VIEWS[conditions[member.name] ?? 0];
// 調子の印。夏帽の兵の顔（img/condition.png）で、名前は絵の説明として付ける
export const conditionIcon = ({ name, cls }) => `<span class="od-condition is-${cls}" role="img" aria-label="${name}"></span>`;
const TABS = [{ id: 'order', name: '打順' }, { id: 'field', name: '守備・投手' }, { id: 'scout', name: '敵情' }];
export const isLineupTab = (tab) => TABS.some(({ id }) => id === tab);

const badge = (label, value) => {
  const rank = toRank(value);
  return `${label}<span class="rank-badge rank-${rank}">${rank}</span>`;
};

// この試合で投手を務める人は投げる力だけ、ほかの人は打つ力だけ（作者の指定）
function renderStats(member, position) {
  const { meet, power, speed, speedKmh, control, staminaStat } = statsOf(member);
  return position === '投'
    ? `${speedKmh}km ${badge('制', control)}${badge('持', staminaStat)}`
    : `${badge('巧', meet)}${badge('長', power)}${badge('走', speed)}`;
}

// 守備のタブでは、能力の代わりに守れる位置を出す
function renderFits(member) {
  const list = (fit) => POSITIONS.filter((position) => fitOf(member, position) === fit).join('');
  const sub = list('sub');
  return `<span class="od-fit is-good">○</span>${list('good')}${sub ? ` <span class="od-fit is-sub">△</span>${sub}` : ''}`;
}

// 守備交代で見せる守る力。投手を務める人は、ほかの一覧と同じく投げる力
function renderFieldingStats(member, position) {
  if (position === '投') return renderStats(member, position);
  const { arm, defense, errorAvoid } = statsOf(member);
  return `${badge('肩', arm)}${badge('守', defense)}${badge('捕', errorAvoid)}`;
}

function renderRowStats(member, { position, showsFits, showsFielding }) {
  if (!showsFits) return renderStats(member, position);
  return showsFielding ? `<span>${renderFits(member)}</span><span class="od-fielding">${renderFieldingStats(member, position)}</span>` : renderFits(member);
}

const BATTER_STATS = [['巧打', 'meet'], ['長打力', 'power'], ['走力', 'speed'], ['肩力', 'arm'], ['守備', 'defense'], ['捕球', 'errorAvoid']];
const PITCHER_STATS = [['制球', 'control'], ['持久力', 'staminaStat']];

const renderCells = (stats, list) =>
  list.map(([label, key]) => `<span class="od-cell">${badge(label, stats[key])}<b>${stats[key]}</b></span>`).join('');

function renderPitching(member) {
  const stats = statsOf(member);
  const balls = (member.breakingBalls ?? []).map(({ name, lv, level }) => `${pitchName(name)}${lv ?? level ?? 1}`).join('・') || 'なし';
  return `<span class="od-cell">球速<b>${stats.speedKmh}km</b></span>${renderCells(stats, PITCHER_STATS)}<span class="od-cell is-wide">変化球 ${balls}</span>`;
}

// 長押しで出す、隊員の能力と守れる位置
export function renderDetail(member, { lineup, conditions }) {
  const condition = conditionOf(member, conditions);
  const status = member.status || STATUS_DEFAULT;
  const fits = POSITIONS.map((position) => {
    const fit = fitOf(member, position);
    const isNow = lineup.positions[member.id] === position;
    return `<span class="od-fit-cell is-${fit} ${isNow ? 'is-now' : ''}"><b>${position}</b>${FIT_MARKS[fit]}</span>`;
  }).join('');
  const abilities = (member.abilities ?? []).filter((ability) => ability?.name)
    .map((ability) => `<div class="od-ability">${renderAbilityIcon(ability)}${renderRankMark(ability)}${renderAbilityBadge(ability)}<span>${ability.desc ?? ''}</span></div>`).join('');
  return `
    <div class="od-detail" data-action="lineup-detail-close">
      <div class="od-card" role="dialog" aria-label="${member.name}の能力">
        <div class="od-card-head">
          <span>${member.name}${status === STATUS_DEFAULT ? '' : `<span class="od-status">${renderStatusIcon(status)}${status}</span>`}</span>
          <span class="od-mood"><span class="od-condition is-${condition.cls}" aria-hidden="true"></span>${condition.name}</span>
        </div>
        <div class="od-card-title">守れる位置（青い枠＝今の位置）</div>
        <div class="od-fits">${fits}</div>
        <div class="od-card-title">利き手とフォーム　<b class="od-form">${handLabel(member)}・${[battingLabel(member), canPitch(member) && `${pitchingLabel(member)}投げ`].filter(Boolean).join('・')}</b></div>
        <div class="od-card-title">打撃と守備</div>
        <div class="od-cells">${renderCells(statsOf(member), BATTER_STATS)}</div>
        <div class="od-card-title">投球${canPitch(member) ? '' : '（適性なし。登板できない）'}</div>
        <div class="od-cells ${canPitch(member) ? '' : 'is-unfit'}">${renderPitching(member)}</div>
        <div class="od-card-title">特殊能力</div>
        ${abilities || '<div class="od-ability">なし</div>'}
        <button type="button" class="od-close" data-action="lineup-detail-close">閉じる</button>
      </div>
    </div>
  `;
}

// 隊員1人の行。tag は左端の印（打順・控など）。showsFielding なら、守れる位置の下に守る力も出す
export function renderMember(member, { tag, position, conditions, isSelected, showsFits = false, showsFielding = false, action }) {
  const fit = fitOf(member, position);
  return `
    <button type="button" class="od-row ${isSelected ? 'is-selected' : ''}" data-action="${action}" data-member-id="${member.id}" aria-pressed="${isSelected}">
      <span class="od-no">${tag}</span>
      <span class="od-pos ${POSITION_CLASSES[position] ?? ''}">${position}</span>
      <span class="od-fit is-${fit}">${FIT_MARKS[fit]}</span>
      <span class="od-name">${member.name}${renderStatusMark(member)}</span>
      <span class="od-stats ${showsFits ? 'is-fits' : ''} ${showsFielding ? 'is-fielding' : ''}">${renderRowStats(member, { position, showsFits, showsFielding })}</span>
      ${conditionIcon(conditionOf(member, conditions))}
    </button>
  `;
}

// 打順どおりに並べた9人
export function renderRows(team, { lineup, conditions, selectedId, tab, action, showsFielding }) {
  return lineup.order.map((id, i) => renderMember(team.find((member) => member.id === id), {
    tag: i + 1, position: lineup.positions[id], conditions, isSelected: id === selectedId, showsFits: tab === 'field', showsFielding, action,
  })).join('');
}

// 控え。場所をとらないよう、2人ずつ並べる
export function renderBench(members, { conditions, selectedId, action, showsFielding }) {
  if (members.length === 0) return '';
  const chips = members.map((member) => {
    const isSelected = member.id === selectedId;
    return `
      <button type="button" class="od-row od-chip ${isSelected ? 'is-selected' : ''}" data-action="${action}" data-member-id="${member.id}" aria-pressed="${isSelected}">
        <span class="od-pos ${POSITION_CLASSES[member.pos] ?? ''}">${member.pos}</span>
        <span class="od-name">${member.name}${showsFielding ? `<span class="od-fielding">${renderFieldingStats(member, member.pos)}</span>` : ''}</span>
        ${conditionIcon(conditionOf(member, conditions))}
      </button>
    `;
  }).join('');
  return `<div class="od-label">控え</div><div class="od-bench">${chips}</div>`;
}

const hasWeakSpot = ({ order, positions }, team) =>
  order.some((id) => fitOf(team.find((member) => member.id === id), positions[id]) === 'bad');

// 登板できない人をマウンドに置こうとして、断られたとき
function refusal({ refusedId }, team) {
  const refused = team.find(({ id }) => id === refusedId);
  return refused ? `${refused.name}は投手の適性がない。登板できないぞ。` : '';
}

export function guideField(prep, team, idleText) {
  const { lineup, selectedId } = prep;
  const refused = refusal(prep, team);
  if (refused) return refused;
  const selected = team.find(({ id }) => id === selectedId);
  if (selected) return `${selected.name}を選択中。守備位置を入れ替える相手を押せ。`;
  return hasWeakSpot(lineup, team) ? `×は苦手な守備。相手の安打が増えるぞ！` : idleText;
}

function guideText(prep, team) {
  if (prep.tab === 'field') return guideField(prep, team, '守備位置を入れ替える隊員を2人、順に押せ。長押しで能力が見える。');
  const refused = refusal(prep, team);
  if (refused) return refused;
  const selected = team.find(({ id }) => id === prep.selectedId);
  if (selected) return `${selected.name}を選択中。打順を入れ替える相手を押せ。控えとも代えられる。`;
  return hasWeakSpot(prep.lineup, team) ? '×は苦手な守備。相手の安打が増えるぞ！' : '打順を入れ替える隊員を2人、順に押せ。長押しで能力が見える。';
}

export function renderLineupScreen(state) {
  const prep = state.matchPrep;
  const match = state.versus?.match ?? ROYAL_MATCH_SCHEDULE.find(({ week }) => week === state.week) ?? { title: '御前試合', enemyTeam: '第二遊撃隊', enemyPower: 45 };
  const view = { ...prep, action: 'lineup-pick' };
  const reserves = state.team.filter(({ id }) => !prep.lineup.order.includes(id));
  const isScouting = prep.tab === 'scout';
  const enemy = rivalTeam(match.enemyTeam);
  const rows = isScouting ? renderScout(enemy, prep.enemyConditions && ((player) => conditionIcon(conditionOf(player, prep.enemyConditions)))) : renderRows(state.team, view) + renderBench(reserves, view);
  const tabs = TABS.map(({ id, name }) =>
    `<button type="button" class="od-tab ${prep.tab === id ? 'is-active' : ''}" data-action="lineup-tab" data-tab="${id}">${name}</button>`).join('');
  const detail = state.team.find(({ id }) => id === prep.detailId);
  return `
    <section class="game-screen od-screen">
      <div class="od-head"><span>${state.versus ? '対戦' : `${state.week}週`}</span><span>${match.title}　<b class="od-order">${orderWord(match)}</b></span></div>
      ${renderVersus(state.team, prep, match)}
      ${renderForecast(prep.weather)}
      <div class="od-tabs">${tabs}</div>
      <div class="od-list">${rows}</div>
      <div class="msg-bar"><div class="msg-inner">${isScouting ? scoutGuide(enemy) : guideText(prep, state.team)}</div></div>
      <div class="cmd-dock cmd-dock-6 od-dock">
        ${state.versus ? '<button class="tile-btn" data-action="versus-back"><span class="tile-char">戻る</span></button>' : ''}
        <button class="tile-btn" data-action="lineup-auto"><span class="tile-char">おまかせ</span></button>
        <button class="tile-btn" data-action="lineup-reset"><span class="tile-char">元に戻す</span></button>
        <button class="tile-btn is-cursor od-start" data-action="start-royal-match"><span class="tile-char">これで試合</span></button>
      </div>
      ${detail ? renderDetail(detail, prep) : ''}
    </section>
  `;
}
