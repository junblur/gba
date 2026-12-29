// 「見」の画面の道具袋。種類のボタンで、一覧を切り替える
import { renderItemIcon } from './item_icon.js';
import { ITEM_DEFS } from './items.js';

export const BAG_GUIDE = '道具を使うと、効果を発揮する。'; // 道具を使ったあとは、代わりに結果（state.itemNote）を出す
export const BAG_KINDS = { food: '食べ物', care: '養生', rare: '珍品', keep: '持ち物' };

export const kindOf = ({ category, isTobacco, kind }) => (category !== 'consumable' ? 'keep' : kind ?? (isTobacco ? 'care' : 'food'));

const heldItems = ({ items }) => (Array.isArray(items) ? items : [])
  .map(({ id, qty }) => ({ def: ITEM_DEFS[id], qty: qty ?? 0 }))
  .filter(({ def, qty }) => def && (qty > 0 || def.category !== 'consumable'));

// いま見ている種類。まだ選んでいなければ、中身のある最初の種類
export function bagKindOf(state) {
  if (Object.hasOwn(BAG_KINDS, state.bagKind ?? '')) return state.bagKind;
  const held = heldItems(state);
  return Object.keys(BAG_KINDS).find((kind) => held.some(({ def }) => kindOf(def) === kind)) ?? 'food';
}

const ROW_CLASSES = { passive: 'is-passive', curse: 'is-curse' };
const KEEP_LABELS = { passive: '[永続]', curse: '[厄]' };

function renderRow({ def, qty }) {
  const isUsable = def.category === 'consumable';
  const verb = def.isTobacco ? '一服' : def.verb ?? '食べる';
  return `
        <div class="item-row ${ROW_CLASSES[def.category] ?? ''}">
          ${renderItemIcon(def.id)}
          <div class="item-info">
            <div class="item-name">${def.name}<span class="item-qty">${isUsable ? `×${qty}` : KEEP_LABELS[def.category]}</span></div>
            <div class="item-desc">${def.desc}</div>
          </div>
          ${isUsable ? `<button type="button" class="item-use-btn" data-action="use-item" data-item-id="${def.id}">${verb}</button>` : ''}
        </div>`;
}

export function renderBag(state) {
  const held = heldItems(state);
  const current = bagKindOf(state);
  const inKind = (kind) => held.filter(({ def }) => kindOf(def) === kind);
  const buttons = Object.entries(BAG_KINDS).map(([kind, label]) =>
    `<button type="button" class="item-kind ${kind === current ? 'is-active' : ''}" data-action="bag-kind" data-kind="${kind}">${label}<b>${inKind(kind).length}</b></button>`);
  return `
    <div class="item-kinds">${buttons.join('')}</div>
    <div class="item-list">
      ${inKind(current).map(renderRow).join('') || `<div class="item-desc">${held.length === 0 ? '道具袋は空だ。' : 'この種類の道具は、持っていない。'}</div>`}
    </div>
  `;
}
