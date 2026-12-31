// 番付の画面。「見」の画面の札のひとつ。大相撲の番付表のように、上の位ほど大きく出す。順位は ranking.js が決める
import { GROUPS, KINDS, rankTeam } from './ranking.js';
import { kanji } from './match_report.js';
import { renderPortrait } from './ui_portrait.js';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeText = (text) => String(text ?? '').replace(/[&<>"']/g, (letter) => ESCAPES[letter]); // 名前は、選手が自由に付けられる

// 札の絵。軍配
export const RANKING_ICON = '<svg class="rk-pic" viewBox="0 0 16 14" width="16" height="14" aria-hidden="true"><path d="M4 0h8v1h2v2h1v3h-1v2h-2v1h-3v5h-2v-5h-3v-1h-2v-2h-1v-3h1v-2h2z" fill="#3a1f0c"/><path d="M4 1h8v1h1v5h-2v1h-6v-1h-2v-5h1z" fill="#b3271a"/><path d="M6 3h4v3h-4z" fill="#ffd94f"/></svg>';

const renderKind = ({ id, name, gloss }, current) => `<button type="button" data-action="rank-kind" data-kind="${id}" aria-pressed="${id === current}">${name}<small>${gloss}</small></button>`;
// 打者・投手・総合。押すと、その中のはじめの番付を開く
const renderGroup = ({ id, name }, current) => `<button type="button" data-action="rank-kind" data-kind="${KINDS.find(({ group }) => group === id).id}" aria-pressed="${id === current}">${name}</button>`;
const renderRow = ({ member, title, text, isFine }, { unit = '' }) => `
  <li class="${title === '横綱' ? 'is-top' : title.startsWith('前頭') ? 'is-low' : ''}">
    <b class="rk-title">${title}</b>${renderPortrait(member)}
    <span class="rk-name">${member.id === 'hero' ? '<i>★</i>' : ''}${escapeText(member.name)}<span><small>${escapeText(member.pos)}</small>${isFine ? '<em>一流</em>' : ''}</span></span>
    <span class="rk-value">${text}<small>${unit}</small></span>
  </li>`;

export function renderRanking(team, kindId) {
  const { kind, games, rows } = rankTeam(team, kindId);
  const empty = games === 0 ? '試合に出ると、ここに順位が載る。' : 'まだ、載る隊員がいない。';
  const shown = KINDS.filter(({ group }) => group === kind.group);
  return `
    <div class="rk-groups">${GROUPS.map((one) => renderGroup(one, kind.group)).join('')}</div>
    ${shown.length > 1 ? `<div class="rk-kinds is-${kind.group}">${shown.map((one) => renderKind(one, kind.id)).join('')}</div>` : ''}
    <article class="rk-paper">
      <h2><small>第一補給隊</small>${kind.name}番付</h2>
      <p><b>${kind.note}</b></p>
      <p>${kanji(games)}試合の成績${kind.rule ? `　${kind.rule}` : ''}${kind.fine ? `　<em>一流</em>${kind.fine}` : ''}</p>
      ${rows.length ? `<ol>${rows.map((row) => renderRow(row, kind)).join('')}</ol>` : `<p class="rk-empty">${empty}</p>`}
    </article>`;
}

export function rankingNote(team, kindId) {
  const { kind, rows } = rankTeam(team, kindId);
  const tops = rows.filter(({ title }) => title === '横綱').map(({ member }) => escapeText(member.name));
  return tops.length ? `${kind.name}の横綱は、${tops.join('と')}！ ${rows[0].text}${kind.unit ?? ''}。` : '試合で活躍した隊員が、ここに載る。';
}
