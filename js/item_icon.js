// js/item_icon.js
// 道具の小さな絵。img/items.png に、ITEM_DEFS と同じ順で横に並んでいる（tools/art/item_icons.py が描く）

import { ITEM_DEFS } from './items.js';

const ORDER = Object.keys(ITEM_DEFS);

export const renderItemIcon = (id) => `<i class="item-icon" style="--item:${ORDER.indexOf(id)}" aria-hidden="true"></i>`;
