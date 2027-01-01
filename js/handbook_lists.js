// 手引書の一覧。能力・変化球・道具・札を、ゲームのデータからそのまま並べる。
// 決まった出来事でだけ手に入る物は、隊のだれかが持つまで「？？？」にして、先の楽しみを残す
import { ABILITY_DEFS } from './abilities.js';
import { TACTIC_NOTES } from './handbook_pages.js';
import { ITEM_DEFS } from './items.js';
import { TAG, TEA_LEAF } from './kaii.js';
import { MEDALS } from './medal_defs.js';
import { PITCH_TYPES } from './pitch_types.js';
import { ATK_TACTICS, DEF_TACTICS } from './tactics.js';
import { renderAbilityBadge, renderAbilityIcon } from './ui_ability.js';
import { renderCardArt } from './ui_card_art.js';
import { renderItemIcon } from './item_icon.js';

const ROLES = { batter: '野手', pitcher: '投手', both: '両方' };
const HIDDEN = '？？？';

const teamOf = (state) => state?.team ?? [];
const ownedAbilities = (state) => new Set(teamOf(state).flatMap(({ abilities }) => (abilities ?? []).map((ability) => ability?.id ?? ability)));
const ownedBalls = (state) => new Set(teamOf(state).flatMap(({ breakingBalls }) => (breakingBalls ?? []).map(({ name }) => name)));
const ownedItems = (state) => new Set((state?.items ?? []).filter(({ qty }) => qty === undefined || qty > 0).map(({ id }) => id));

const row = (icon, name, note) => `<li>${icon}<span>${name}<small>${note}</small></span></li>`;
// 持っていない物は、まとめて「あと何個」の1行にする。hint がなければ、全部を見せる
function rowsOf(defs, isOwned, hint, toRow) {
  const shown = hint ? defs.filter(isOwned) : defs;
  const rest = defs.length - shown.length;
  return [...shown.map(toRow), ...(rest ? [`<li class="is-hidden"><i class="hb-lock" aria-hidden="true">？</i><span><b>${HIDDEN}</b><em>あと${rest}個</em><small>${hint}</small></span></li>`] : [])];
}

function abilityTab(label, note, isIn, hint = null) {
  return {
    label, note, rows: (state) => {
      const owned = ownedAbilities(state);
      return rowsOf(Object.values(ABILITY_DEFS).filter(isIn), ({ id }) => owned.has(id), hint, (def) => row(renderAbilityIcon(def), `${renderAbilityBadge(def)}<em>${ROLES[def.role]}</em>`, def.desc));
    },
  };
}

const ballRow = ({ name, gloss, note }) => row('', `<b>${name}</b><em>${gloss}</em>`, note);
const balls = Object.entries(PITCH_TYPES).map(([id, type]) => ({ id, ...type }));

const isIsland = ({ id }) => id.startsWith('kikoku_') || [TAG, TEA_LEAF].includes(id); // 三〇七札と九条の茶葉も、棚に関わる物なので、いっしょに並べる（もらうまで隠れる）
const itemRows = (isIn, hint = null) => (state) => {
  const owned = ownedItems(state);
  return rowsOf(Object.values(ITEM_DEFS).filter(isIn), ({ id }) => owned.has(id), hint, (def) => row(renderItemIcon(def.id), `<b>${def.name}</b>`, def.desc));
};
// 勲章は、まだ持っていない物も1つずつ並べ、もらい方の手がかりを出す
const medalRows = (state) => {
  const owned = ownedItems(state);
  return Object.entries(MEDALS).map(([id, { name, desc, hint }]) => (owned.has(id)
    ? row(renderItemIcon(id), `<b>${name}</b>`, desc)
    : `<li class="is-hidden"><i class="hb-lock" aria-hidden="true">？</i><span><b>${HIDDEN}</b><small>${hint}</small></span></li>`));
};
const tacticRows = (tactics) => () => tactics.map(({ id, name }) => row(`<i class="hb-card" aria-hidden="true">${renderCardArt(id)}</i>`, `<b>${name}</b>`, TACTIC_NOTES[id]));

export const LISTS = {
  tactics: [{ label: '攻め', rows: tacticRows(ATK_TACTICS) }, { label: '守り', rows: tacticRows(DEF_TACTICS) }],
  abilities: [
    abilityTab('丙', '任務や試合で覚える', ({ rank }) => rank === 'hei'),
    abilityTab('乙', '任務や試合で覚える。丙より強い', ({ rank }) => rank === 'otsu'),
    abilityTab('甲', '2つ目の試合から先の、活躍のごほうび', ({ rank }) => rank === 'kou'),
    abilityTab('特', '最後の試合の、活躍のごほうびなど', ({ rank }) => rank === 'toku', '最後の試合で、活躍すると……'),
    abilityTab('固有', '決まった出来事だけで覚える', ({ rank }) => rank === 'unique', 'だれかとの出来事で覚える'),
    abilityTab('弱点', '力が下がる。活躍して、克服できることもある', ({ type }) => type === 'red'),
  ],
  balls: [
    { label: '基本', note: 'はじめから持つことがある', rows: () => balls.filter(({ kin }) => !kin).map(ballRow) },
    { label: '応用', note: '経験点で覚える', rows: () => balls.filter(({ kin, isSpecial }) => kin && !isSpecial).map(ballRow) },
    { label: '特別', note: '教わって覚える', rows: (state) => { const owned = ownedBalls(state); return rowsOf(balls.filter(({ isSpecial }) => isSpecial), ({ id }) => owned.has(id), '強い投手に教わる', ballRow); } },
  ],
  items: [
    { label: '食べ物', rows: itemRows((item) => item.category === 'consumable' && !item.isTobacco && !isIsland(item)) },
    { label: '煙草', rows: itemRows(({ isTobacco }) => isTobacco) },
    { label: '島の道具', note: '鬼哭島の棚から、持ち出した物だけが効く', rows: itemRows(isIsland, '島や、各地の戦線で見つかる') },
    { label: '勲章', note: '条件を満たして司令本部へ帰ると、授かる。持っているだけで効く', rows: medalRows },
  ],
};

export function renderList(id, tabIndex, state) {
  const tabs = LISTS[id];
  const { note, rows } = tabs[tabIndex];
  return `
    <div class="hb-tabs">${tabs.map(({ label }, i) => `<button type="button" data-tab="${i}" aria-pressed="${i === tabIndex}">${label}</button>`).join('')}</div>
    ${note ? `<p class="hb-note">${note}</p>` : ''}
    <ul class="hb-list">${rows(state).join('')}</ul>`;
}
