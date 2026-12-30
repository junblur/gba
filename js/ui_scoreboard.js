// 試合画面の上に出す、回ごとの得点板
import { sidesOf } from './innings.js';
import { cellOf, visibleInnings } from './scoreboard.js';
import { renderTeamBadge, shortTeamName } from './team_badge.js';
import { OWN_TEAM_NAME } from './team_colors.js';

export function renderScoreboard(m) {
  const innings = visibleInnings(m);
  const isNow = (side, inning) => !m.done && inning === m.inningNum && (side === 'team') === (m.half === 'top');
  const row = (side, name, isGuest = false) => `
    <tr>
      <th scope="row">${renderTeamBadge(name, { isGuest })}${shortTeamName(name, isGuest)}</th>
      ${innings.map((inning) => `<td class="${isNow(side, inning) ? 'is-now' : ''}">${cellOf(m, side, inning)}</td>`).join('')}
      <td class="sb-total">${m.score?.[side] ?? 0}</td><td class="sb-hits">${m.line?.[side].hits ?? 0}</td>
    </tr>
  `;
  return `
    <div class="sb-board">
      <table>
        <tr><th></th>${innings.map((inning) => `<th scope="col">${inning}</th>`).join('')}<th scope="col">計</th><th scope="col">安</th></tr>
        ${sidesOf(m).map((side) => (side === 'team' ? row('team', OWN_TEAM_NAME) : row('enemy', m.enemyTeam ?? '相手', m.isGuest))).join('')}
      </table>
    </div>
  `;
}
