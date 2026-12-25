// 試合画面の名札。打者と投手で同じ幅。名前の上に小さく階級とポジション（投手は球数）、右に能力を出す。投手は球数の下に、残りの持久力の棒も出す
import { matchRankOf } from './characters.js';
import { toRank } from './flow.js';
import { TIRED_FLOOR } from './pitcher_stamina.js';

const BATTING_LABELS = [['巧', '巧打', 'meet'], ['長', '長打力', 'power'], ['走', '走力', 'speed']];
const PITCHING_LABELS = [['持', '持久力', 'stamina'], ['制', '制球', 'control']];

const renderStat = (label, name, value, cls) =>
  `<span class="rm-p-stat" aria-label="${name}${value}"><i>${label}</i><span class="rank-badge ${cls}">${value}</span></span>`;

const renderGrades = (labels, stats) => labels.map(([label, name, key]) => {
  const grade = toRank(stats[key]);
  return renderStat(label, name, grade, `rank-${grade}`);
}).join('');

const renderStats = (content) => `<span class="rm-p-stats">${content}</span>`;

// 弾道は、打球の低い1〜高い4の数字。ほかはアルファベットの段階
const renderBattingStats = (stats) =>
  renderStats(renderStat('弾', '弾道', stats.trajectory, 'rm-p-traj') + renderGrades(BATTING_LABELS, stats));

// 残りの持久力の棒。力が落ち切る所で赤、その手前で黄色になる
const WARN_LEFT = 75;
const TIRED_LEFT = TIRED_FLOOR * 100;

function renderGauge(left) {
  const percent = Math.round(left);
  const tone = left <= TIRED_LEFT ? 'is-tired' : left <= WARN_LEFT ? 'is-warn' : '';
  return `<span class="rm-p-gauge ${tone}" role="img" aria-label="残りの持久力${percent}%"><i style="width:${percent}%"></i></span>`;
}

const renderPlate = ({ side, tag, player, stats = '', meta }) => `
  <div class="rm-player-pill ${side} ${player?.rival ? 'is-rival' : ''}">
    <span class="rm-pos-tag">${tag}</span>
    ${player ? `<span class="rm-p-rank">${matchRankOf(player)}</span>` : ''}
    <span class="rm-p-name">${player?.name ?? '（未定）'}</span>
    ${stats}
    <span class="rm-p-meta">${meta}</span>
  </div>
`;

export const renderBatterPlate = (player, position, stats) =>
  renderPlate({ side: 'is-batter', tag: '打', player, stats: renderBattingStats(stats), meta: position });

// player が null なら、守備位置を決めている途中
export const renderPitcherPlate = (player, pitchCount, stats, left) =>
  renderPlate({ side: 'is-pitcher', tag: '投', player, stats: player ? renderGauge(left) + renderStats(renderGrades(PITCHING_LABELS, stats)) : '', meta: `球数${pitchCount}` });
