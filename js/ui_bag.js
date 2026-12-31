// 「見」の画面の道具袋。種類のボタンで、一覧を切り替える
import { BOOK_CHOICES } from './curio_use.js';
import { gearStatus, isPrepared } from './gear.js';
import { toolPlace } from './island.js';
import { renderItemIcon } from './item_icon.js';
import { ITEM_DEFS } from './items.js';
import { tagPlace } from './ui_kaii.js';
import { renderShelfBand } from './ui_shelf.js';

export const BAG_GUIDE = '道具を使うと、効果を発揮する。'; // 道具を使ったあとは、代わりに結果（state.itemNote）を出す
export const BAG_KINDS = { food: '食べ物', care: '養生', gear: '備え', rare: '珍品', keep: '持ち物' };

export const kindOf = ({ category, isTobacco, kind }) => (category !== 'consumable' ? 'keep' : kind ?? (isTobacco ? 'care' : 'food'));

// 使い切った備えも、効いている間は並べておく
function heldItems(state) {
  const items = Array.isArray(state.items) ? state.items : [];
  const usedUp = Object.keys(state.gear ?? {}).filter((id) => isPrepared(state, id) && !items.some((item) => item.id === id && item.qty > 0));
  return [
    ...items.map(({ id, qty }) => ({ def: ITEM_DEFS[id], qty: qty ?? 0 })).filter(({ def, qty }) => def && (qty > 0 || def.category !== 'consumable')),
    ...usedUp.map((id) => ({ def: ITEM_DEFS[id], qty: 0 })),
  ];
}

// いま見ている種類。まだ選んでいなければ、中身のある最初の種類
export function bagKindOf(state) {
  if (Object.hasOwn(BAG_KINDS, state.bagKind ?? '')) return state.bagKind;
  const held = heldItems(state);
  return Object.keys(BAG_KINDS).find((kind) => held.some(({ def }) => kindOf(def) === kind)) ?? 'food';
}

function placeLabel(state, id) {
  const place = toolPlace(state, id) ?? tagPlace(state, id);
  return place && `[${place}]`;
}

const ROW_CLASSES = { passive: 'is-passive', curse: 'is-curse' };

const useButton = (id, label, choice) =>
  `<button type="button" class="item-use-btn" data-action="use-item" data-item-id="${id}"${choice ? ` data-choice="${choice}"` : ''}>${label}</button>`;

// 行の右側。使うボタンか、効いている間の札。state.bagAsk の道具は、選ぶボタンを並べる
function renderUse(state, { id, category, isTobacco, verb = '食べる' }) {
  if (category !== 'consumable') return '';
  if (state.bagAsk === id) return `<div class="item-choices">${Object.entries(BOOK_CHOICES).map(([choice, label]) => useButton(id, label, choice)).join('')}</div>`;
  const status = gearStatus(state, id);
  return status ? `<span class="item-state">${status.join('<br>')}</span>` : useButton(id, isTobacco ? '一服' : verb);
}

function renderRow(state, { def, qty }) {
  const isUsable = def.category === 'consumable';
  return `
        <div class="item-row ${ROW_CLASSES[def.category] ?? ''}">
          ${renderItemIcon(def.id)}
          <div class="item-info">
            <div class="item-name">${def.name}<span class="item-qty">${isUsable ? `×${qty}` : def.isMedal ? '勲章' : placeLabel(state, def.id)}</span></div>
            <div class="item-desc">${def.desc}</div>
          </div>
          ${renderUse(state, def)}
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
    ${current === 'keep' ? renderShelfBand(state) : ''}
    <div class="item-list">
      ${inKind(current).map((held) => renderRow(state, held)).join('') || `<div class="item-desc">${held.length === 0 ? '道具袋は空だ。' : 'この種類の道具は、持っていない。'}</div>`}
    </div>
  `;
}
