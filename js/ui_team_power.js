// チームの戦力を、文字の段階で見せる部品（名簿とオーダー画面）
import { renderTeamBadge } from './team_badge.js';
import { OWN_TEAM_NAME, ownTeamName } from './team_colors.js';
import { lineupPower, teamPower, teamRankOf } from './team_power.js';

const renderRank = (power) => {
  const rank = teamRankOf(power);
  return `<b class="rank-badge tp-rank rank-${rank}">${rank}</b>`;
};

// 名簿のいちばん上に出す、部隊の総合力
export const renderTeamPower = (team) => (team?.length
  ? `<div class="tp-total"><span>部隊の総合力</span>${renderRank(teamPower(team))}</div>`
  : '');

// オーダー画面に出す、両チームの戦力。自軍は、いまのオーダーと調子で変わる
export const renderVersus = (team, { lineup, conditions }, { enemyTeam, enemyPower, shownPower = enemyPower, isGuest = false }) => `
  <div class="tp-versus">
    <div class="tm-side">${renderTeamBadge(OWN_TEAM_NAME, { isLarge: true })}<span>${ownTeamName()}</span></div>${renderRank(lineupPower(team, lineup, conditions))}
    <i>対</i>
    ${renderRank(shownPower)}<div class="tm-side is-foe"><span>${enemyTeam}</span>${renderTeamBadge(enemyTeam, { isGuest, isLarge: true })}</div>
  </div>
`;
