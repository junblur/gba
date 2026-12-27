// 任務へ出るときのラッパ。安全・普通・危険で、節が違う
import { BUGLE_SOUNDS } from './bugle_data.js';
import { createSingleSound } from './effect_player.js';

export const createBugle = (options) => createSingleSound({ ...options, label: 'ラッパ', sounds: BUGLE_SOUNDS });
