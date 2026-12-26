// チームの戦力を、文字の段階で見せる部品（名簿とオーダー画面）
import { OWN_TEAM_NAME } from './team_colors.js';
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
export const renderVersus = (team, { lineup, conditions }, { enemyTeam, enemyPower, shownPower = enemyPower }) => `
  <div class="tp-versus">
    <span>${OWN_TEAM_NAME}</span>${renderRank(lineupPower(team, lineup, conditions))}
    <i>対</i>
    ${renderRank(shownPower)}<span>${enemyTeam}</span>
  </div>
`;
