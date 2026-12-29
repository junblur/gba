// 試合中に効いている特殊能力の表示。打席の絵の右下の帯と、押すと開く一覧（中身は ability_show.js）
import { abilitiesForCard, activeNow, groupsOf, ownAbilities, rivalAbilities, stripOf } from './ability_show.js';
import { extraLevelOf } from './matchup.js';
import { enemyBatterOf, enemyPitcherOf } from './rivals.js';
import { extraTactics, getOwnMemberOnField } from './royal_match.js';
import { renderAbilityBadge, renderAbilityIcon } from './ui_ability.js';
import { conditionIcon, conditionOf } from './ui_lineup.js';

// 相手は、この場面だから効いている能力があるときだけ、数を赤い印で知らせる
export function renderAbilityStrip(own, rivals) {
  if (!own.length && !rivals.length) return '';
  const { shown, more } = stripOf(own);
  const foes = activeNow(rivals).length;
  const names = shown.map(({ ability }) => ability.name).join('、') || 'なし';
  return `
          <button type="button" class="as-strip" data-action="ab-open" aria-label="自軍のいまの特殊能力：${names}${more ? `、ほか${more}つ` : ''}${foes ? `。相手は${foes}つ` : ''}。押すと一覧">
            <span class="as-tag">自軍</span>${shown.map(({ ability }) => renderAbilityIcon(ability)).join('') || '<span>なし</span>'}${more ? `<span>他${more}</span>` : ''}${foes ? `<span class="as-foe">敵${foes}</span>` : ''}
          </button>`;
}

// 1枚のカードに付ける絵は2つまで。弱点が効くなら、必ず1つは見せる
const MARK_MAX = 2;
function marksOf(abilities) {
  const weak = abilities.filter(({ type }) => type === 'red').slice(0, 1);
  return [...abilities.filter((ability) => !weak.includes(ability)).slice(0, MARK_MAX - weak.length), ...weak];
}
export function renderCardMark(entries, tacticId) {
  const icons = marksOf(abilitiesForCard(entries, tacticId)).map(renderAbilityIcon).join('');
  return icons ? `<span class="as-card">${icons}</span>` : '';
}

const renderRow = ({ ability, owner, isRival }) => `
          <li class="${isRival ? 'is-rival' : ''}">${renderAbilityIcon(ability)}<div><span>${renderAbilityBadge(ability)}<small>${isRival ? '<i>敵</i>' : ''}${owner.name}</small></span><em>${ability.desc}</em></div></li>`;

const renderGroup = ({ title, isOff, list }) => `
        <h3>${title}</h3><ul class="${isOff ? 'is-off' : ''}">${list.map(renderRow).join('')}</ul>`;

function renderFace(member, conditions, role) {
  return `<span><i>${role}</i>${member.name}${conditionIcon(conditionOf(member, conditions ?? {}))}</span>`;
}

export function renderAbilityScreen(state) {
  const m = state.royalMatch;
  const isBatting = m.half === 'top';
  const situation = `${m.outs}死 ${m.runners === 'なし' ? '走者なし' : m.runners}`;
  const groups = groupsOf(ownAbilities(state, m), rivalAbilities(m, state), [...(m.tactics ?? []), ...extraTactics(m, extraLevelOf(m, getOwnMemberOnField(state, m)))]);
  return `
    <section class="game-screen od-screen">
      <div class="od-head"><span>いまの特殊能力</span><span>${m.inning} ${situation}</span></div>
      <div class="as-faces">${renderFace(getOwnMemberOnField(state, m), m.conditions, isBatting ? '打者' : '投手')}${renderFace(isBatting ? enemyPitcherOf(m) : enemyBatterOf(m), m.enemyConditions, isBatting ? '敵の投手' : '敵の打者')}</div>
      <div class="as-list">${groups.map(renderGroup).join('') || '<p>どちらの部隊も、効く能力はない</p>'}
      </div>
      <div class="cmd-dock">
        <button class="tile-btn tile-wide is-cursor" data-action="ab-close"><span class="tile-char">試合に戻る</span></button>
      </div>
    </section>
  `;
}
