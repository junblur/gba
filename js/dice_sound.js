// 賭場のサイコロが、丼の中で転がる音（roll）と、当たり・総取りの音。roll の長さは、絵のサイコロが止まるまで（js/ui_den.js の ROLL_MS）に合わせてある
import { DICE_SOUNDS } from './dice_data.js';
import { createSingleSound } from './effect_player.js';

export const createDiceSound = (options) => createSingleSound({ ...options, label: 'サイコロ', sounds: DICE_SOUNDS });
