// js/item_icon.js
// 道具の小さな絵。img/items.png に、ITEM_DEFS、FOUND_THINGS の順で横に並んでいる（tools/art/item_icons.py が描く）

import { ITEM_DEFS } from './items.js';

export const FOUND_THINGS = ['leaflet', 'grenade', 'candy', 'yokan', 'ledger', 'crab', 'monkey', 'sting', 'jerky', 'tag_polished', 'tag_clean', 'tag_soil']; // 拾ったり、もらったりしても、道具袋には入らない物
const ORDER = [...Object.keys(ITEM_DEFS), ...FOUND_THINGS];

export const iconIndex = (id) => ORDER.indexOf(id);

export const renderItemIcon = (id) => `<i class="item-icon" style="--item:${iconIndex(id)}" aria-hidden="true"></i>`;
