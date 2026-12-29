// 試合前のオーダー画面の「敵情」。相手の宿敵の口上と、9人の打順・型・特殊能力を見せる
import { pitchTypeOf, rivalSpecial } from './pitch_types.js';
import { renderAbilityBadge, renderAbilityIcon } from './ui_ability.js';

export const POSITION_CLASSES = { 投: 'is-pitcher', 捕: 'is-catcher', 外: 'is-outfield' };


const renderRival = ({ title, abilities, rival }) => `
  <div class="sc-rival">
    <div class="sc-rival-head"><i class="sc-mark">宿敵</i><b>${title}</b><span>「${rival.epithet}」</span></div>
    <p class="sc-line">「${rival.line}」</p>
    <p class="sc-note">${rival.profile}</p>
    ${abilities.map((ability) => `<p class="sc-note sc-ability">${renderAbilityIcon(ability)}${renderAbilityBadge(ability)}<span>${ability.desc}</span></p>`).join('')}
  </div>
`;

const renderPlayer = ({ spot, pos, title, typeName, abilities, rival }, mood) => `
  <div class="sc-row ${rival ? 'is-rival' : ''} ${mood ? 'has-mood' : ''}">
    <span class="od-no">${spot}</span>
    <span class="od-pos ${POSITION_CLASSES[pos] ?? ''}">${pos}</span>
    <span class="sc-name">${title}</span>
    <span class="sc-type">${pos === '投' ? '' : typeName}</span>
    <span class="sc-badges">${abilities.map(renderAbilityBadge).join('')}</span>
    ${mood}
  </div>
`;

// 先発投手の決め球（特別な球）。持っていない相手なら、出さない
function renderFinisher({ name, players }) {
  const ball = rivalSpecial(name);
  const pitcher = players.find(({ pos }) => pos === '投');
  if (!ball || !pitcher) return '';
  return `<p class="sc-finisher"><i class="sc-mark">決め球</i><b>${pitchTypeOf(ball).name}</b><span>${pitcher.title}</span></p>`;
}

// moodOf は、相手の調子の印。調子を決める前のセーブでは、出さない
export function renderScout(enemy, moodOf = () => '') {
  const { players } = enemy;
  return players.filter(({ rival }) => rival).map(renderRival).join('') + renderFinisher(enemy) + players.map((player) => renderPlayer(player, moodOf(player))).join('');
}

export const scoutGuide = ({ name, branch, trait, guide = `${name}は${branch}の隊。${trait}` }) => guide;
