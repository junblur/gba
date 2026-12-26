// 特殊能力の絵と札。絵は img/abilities.png に、ABILITY_DEFS の順で横に並んでいる（tools/art/ability_icons.py が描く）。
// 色でレア度（丙・乙・甲・特・固有・弱点）を見分ける。札の横には、1行の説明を出す
import { ABILITY_DEFS } from './abilities.js';
import { RANKS } from './ability_ranks.js';

const LABELS = { ...Object.fromEntries(Object.entries(RANKS).map(([rank, { label }]) => [rank, label])), unique: '固有', weak: '弱点' };
const ORDER = Object.keys(ABILITY_DEFS);
const lookOf = ({ rank, type }) => (type === 'red' ? 'weak' : rank ?? 'hei');

export const renderAbilityBadge = (ability) => `<span class="badge ab-badge is-${lookOf(ability)}">${ability.name}</span>`;
export const renderRankMark = (ability) => `<i class="ab-rank is-${lookOf(ability)}">${LABELS[lookOf(ability)]}</i>`;

export const abilityIconIndex = (id) => ORDER.indexOf(id);
export const renderAbilityIcon = ({ id }) => {
  const index = abilityIconIndex(id);
  return index < 0 ? '' : `<i class="ability-icon" style="--ability:${index}" aria-hidden="true"></i>`; // 知らない能力（古いセーブなど）は、絵なしで出す
};
