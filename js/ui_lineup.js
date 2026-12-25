// 試合前のオーダー画面
import { STATUS_DEFAULT } from './config.js';
import { toRank } from './flow.js';
import { fitOf, POSITIONS } from './lineup.js';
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

// 守備のタブでは、能力の代わりに守れる位置を出す
function renderFits(member) {
  const list = (fit) => POSITIONS.filter((position) => fitOf(member, position) === fit).join('');
  const sub = list('sub');
  return `<span class="od-fit is-good">○</span>${list('good')}${sub ? ` <span class="od-fit is-sub">△</span>${sub}` : ''}`;
}

const BATTER_STATS = [['ミート', 'meet'], ['パワー', 'power'], ['走力', 'speed'], ['肩力', 'arm'], ['守備', 'defense'], ['捕球', 'errorAvoid']];
const PITCHER_STATS = [['制球', 'control'], ['スタミナ', 'staminaStat']];

function renderDetailStats(member) {
  const stats = member.speedKmh ? PITCHER_STATS : BATTER_STATS;
  const cells = stats
    .filter(([, key]) => typeof member[key] === 'number')
    .map(([label, key]) => `<span class="od-cell">${badge(label, member[key])}<b>${member[key]}</b></span>`);
  if (!member.speedKmh) return cells.join('');
  const balls = (member.breakingBalls ?? []).map(({ name, lv, level }) => `${name}${lv ?? level ?? 1}`).join('・') || 'なし';
  return `<span class="od-cell">球速<b>${member.speedKmh}km</b></span>${cells.join('')}<span class="od-cell is-wide">変化球 ${balls}</span>`;
}

// 長押しで出す、隊員の能力と守れる位置
function renderDetail(member, { lineup, conditions }) {
  const condition = CONDITION_VIEWS[conditions[member.name] ?? 0];
  const status = member.status || STATUS_DEFAULT;
  const fits = POSITIONS.map((position) => {
    const fit = fitOf(member, position);
    const isNow = lineup.positions[member.id] === position;
    return `<span class="od-fit-cell is-${fit} ${isNow ? 'is-now' : ''}"><b>${position}</b>${FIT_MARKS[fit]}</span>`;
  }).join('');
  const abilities = (member.abilities ?? []).filter((ability) => ability?.name)
    .map(({ name, desc, type, kind }) => `<div class="od-ability"><span class="badge ${type === 'red' || kind === 'neg' ? 'badge-neg' : 'badge-pos'}">${name}</span>${desc ?? ''}</div>`).join('');
  return `
    <div class="od-detail" data-action="lineup-detail-close">
      <div class="od-card" role="dialog" aria-label="${member.name}の能力">
        <div class="od-card-head">
          <span>${member.name}${status === STATUS_DEFAULT ? '' : `<span class="od-status">${status}</span>`}</span>
          <span class="od-condition is-${condition.cls}">${condition.arrow} ${condition.name}</span>
        </div>
        <div class="od-card-title">守れる位置（青い枠＝今の位置）</div>
        <div class="od-fits">${fits}</div>
        <div class="od-card-title">能力</div>
        <div class="od-cells">${renderDetailStats(member)}</div>
        <div class="od-card-title">特殊能力</div>
        ${abilities || '<div class="od-ability">なし</div>'}
        <button type="button" class="od-close" data-action="lineup-detail-close">閉じる</button>
      </div>
    </div>
  `;
}

function renderRow(member, index, { lineup, conditions, selectedId, tab }) {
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
      <span class="od-stats ${tab === 'field' ? 'is-fits' : ''}">${tab === 'field' ? renderFits(member) : renderStats(member)}</span>
      <span class="od-condition is-${condition.cls}">${condition.arrow} ${condition.name}</span>
    </button>
  `;
}

function guideText({ lineup, selectedId, tab }, team) {
  const selected = team.find(({ id }) => id === selectedId);
  const what = tab === 'order' ? '打順' : '守備位置';
  if (selected) return `${selected.name}を選択中。${what}を入れ替える相手を押せ。`;
  const isWeak = team.some((member) => lineup.positions[member.id] && fitOf(member, lineup.positions[member.id]) === 'bad');
  return isWeak ? '×は苦手な守備。相手のヒットが増えるぞ！' : `${what}を入れ替える隊員を2人、順に押せ。長押しで能力が見える。`;
}

export function renderLineupScreen(state) {
  const prep = state.matchPrep;
  const match = ROYAL_MATCH_SCHEDULE.find(({ week }) => week === state.week) ?? { title: '御前試合', enemyTeam: '第二遊撃隊', enemyPower: 45 };
  const rows = prep.lineup.order.map((id, i) => renderRow(state.team.find((member) => member.id === id), i, prep)).join('');
  const tabs = TABS.map(({ id, name }) =>
    `<button type="button" class="od-tab ${prep.tab === id ? 'is-active' : ''}" data-action="lineup-tab" data-tab="${id}">${name}</button>`).join('');
  const detail = state.team.find(({ id }) => id === prep.detailId);
  return `
    <section class="game-screen od-screen">
      <div class="od-head"><span>${state.week}週 ${match.title}</span><span>対 ${match.enemyTeam}（戦力${match.enemyPower}）</span></div>
      <div class="od-tabs">${tabs}</div>
      <div class="od-list">${rows}</div>
      <div class="msg-bar"><div class="msg-inner">${guideText(prep, state.team)}</div></div>
      <div class="cmd-dock cmd-dock-6 od-dock">
        <button class="tile-btn" data-action="lineup-auto"><span class="tile-char">おまかせ</span></button>
        <button class="tile-btn" data-action="lineup-reset"><span class="tile-char">元に戻す</span></button>
        <button class="tile-btn is-cursor od-start" data-action="start-royal-match"><span class="tile-char">これで試合</span></button>
      </div>
      ${detail ? renderDetail(detail, prep) : ''}
    </section>
  `;
}
