// 試合前のオーダー画面の「敵情」。相手の宿敵の口上と、9人の打順・型・特殊能力を見せる
export const POSITION_CLASSES = { 投: 'is-pitcher', 捕: 'is-catcher', 外: 'is-outfield' };

const renderBadge = ({ name, type }) => `<span class="badge ${type === 'red' ? 'badge-neg' : 'badge-pos'}">${name}</span>`;

// 自軍がどう手に入れるかの注記は、相手には関係ないので出さない
const describe = ({ desc }) => desc.replace(/（[^）]*取得）/, '');

const renderRival = ({ title, abilities, rival }) => `
  <div class="sc-rival">
    <div class="sc-rival-head"><i class="sc-mark">宿敵</i><b>${title}</b><span>「${rival.epithet}」</span></div>
    <p class="sc-line">「${rival.line}」</p>
    <p class="sc-note">${rival.profile}</p>
    ${abilities.map((ability) => `<p class="sc-note">${renderBadge(ability)}${describe(ability)}</p>`).join('')}
  </div>
`;

const renderPlayer = ({ spot, pos, title, typeName, abilities, rival }) => `
  <div class="sc-row ${rival ? 'is-rival' : ''}">
    <span class="od-no">${spot}</span>
    <span class="od-pos ${POSITION_CLASSES[pos] ?? ''}">${pos}</span>
    <span class="sc-name">${title}</span>
    <span class="sc-type">${pos === '投' ? '' : typeName}</span>
    <span class="sc-badges">${abilities.map(renderBadge).join('')}</span>
  </div>
`;

export function renderScout({ players }) {
  return players.filter(({ rival }) => rival).map(renderRival).join('') + players.map(renderPlayer).join('');
}

export const scoutGuide = ({ name, branch, trait }) => `${name}は${branch}の隊。${trait}`;
