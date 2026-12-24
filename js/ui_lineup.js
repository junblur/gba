// 試合前のオーダー画面
import { STATUS_DEFAULT } from './config.js';
import { toRank } from './flow.js';
import { fitOf } from './lineup.js';
import { ROYAL_MATCH_SCHEDULE } from './royal_match.js';

const FIT_MARKS = { good: '○', sub: '△', bad: '×' };
const CONDITION_VIEWS = {
  1: { name: '絶好調', arrow: '↑', cls: 'best' },
  0.5: { name: '好調', arrow: '↗', cls: 'good' },
  0: { name: '普通', arrow: '→', cls: 'normal' },
  '-0.5': { name: '不調', arrow: '↘', cls: 'poor' },
  '-1': { name: '絶不調', arrow: '↓', cls: 'worst' },
};
const POSITION_CLASSES = { 投: 'is-pitcher', 捕: 'is-catcher', 外: 'is-outfield' };
const TABS = [{ id: 'order', name: '打順' }, { id: 'field', name: '守備・投手' }];

const badge = (label, value) => {
  const rank = toRank(value);
  return `${label}<span class="rank-badge rank-${rank}">${rank}</span>`;
};

function renderStats(member) {
  if (member.speedKmh) return `${member.speedKmh}km ${badge('制', member.control ?? 0)}`;
  return badge('ミ', member.meet ?? 0) + badge('パ', member.power ?? 0) + badge('走', member.speed ?? 0);
}

function renderRow(member, index, { lineup, conditions, selectedId }) {
  const position = lineup.positions[member.id];
  const fit = fitOf(member, position);
  const condition = CONDITION_VIEWS[conditions[member.name] ?? 0];
  const status = member.status || STATUS_DEFAULT;
  const isSelected = member.id === selectedId;
  return `
    <button type="button" class="od-row ${isSelected ? 'is-selected' : ''}" data-action="lineup-pick" data-member-id="${member.id}" aria-pressed="${isSelected}">
      <span class="od-no">${index + 1}</span>
      <span class="od-pos ${POSITION_CLASSES[position] ?? ''}">${position}</span>
      <span class="od-fit is-${fit}">${FIT_MARKS[fit]}</span>
      <span class="od-name">${member.name}${status === STATUS_DEFAULT ? '' : `<span class="od-status">${status}</span>`}</span>
      <span class="od-stats">${renderStats(member)}</span>
      <span class="od-condition is-${condition.cls}">${condition.arrow} ${condition.name}</span>
    </button>
  `;
}

function guideText({ lineup, selectedId, tab }, team) {
  const selected = team.find(({ id }) => id === selectedId);
  const what = tab === 'order' ? '打順' : '守備位置';
  if (selected) return `${selected.name}を選択中。${what}を入れ替える相手を押せ。`;
  const isWeak = team.some((member) => lineup.positions[member.id] && fitOf(member, lineup.positions[member.id]) === 'bad');
  return isWeak ? '×は苦手な守備。相手のヒットが増えるぞ！' : `${what}を入れ替える隊員を2人、順に押せ。`;
}

export function renderLineupScreen(state) {
  const prep = state.matchPrep;
  const match = ROYAL_MATCH_SCHEDULE.find(({ week }) => week === state.week) ?? { title: '御前試合', enemyTeam: '第二遊撃隊', enemyPower: 45 };
  const rows = prep.lineup.order.map((id, i) => renderRow(state.team.find((member) => member.id === id), i, prep)).join('');
  const tabs = TABS.map(({ id, name }) =>
    `<button type="button" class="od-tab ${prep.tab === id ? 'is-active' : ''}" data-action="lineup-tab" data-tab="${id}">${name}</button>`).join('');
  return `
    <section class="game-screen">
      <div class="od-head"><span>${state.week}週 ${match.title}</span><span>対 ${match.enemyTeam}（戦力${match.enemyPower}）</span></div>
      <div class="od-tabs">${tabs}</div>
      <div class="od-list">${rows}</div>
      <div class="msg-bar"><div class="msg-inner">${guideText(prep, state.team)}</div></div>
      <div class="cmd-dock cmd-dock-6 od-dock">
        <button class="tile-btn" data-action="lineup-auto"><span class="tile-char">おまかせ</span></button>
        <button class="tile-btn" data-action="lineup-reset"><span class="tile-char">元に戻す</span></button>
        <button class="tile-btn is-cursor od-start" data-action="start-royal-match"><span class="tile-char">これで試合</span></button>
      </div>
    </section>
  `;
}
