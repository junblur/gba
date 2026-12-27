// 任務の前後と試合のあとの音。出撃のラッパ（安全・普通・危険で、節が違う）・敵襲のサイレン・試合のあとのラッパ・帰還の画面の判
import { ALARM_SOUNDS } from './alarm_data.js';
import { BUGLE_SOUNDS } from './bugle_data.js';
import { createSingleSound } from './effect_player.js';
import { FINISH_SOUNDS } from './finish_data.js';
import { STAMP_SOUNDS } from './stamp_data.js';

export const createBugle = (options) => createSingleSound({ ...options, label: 'ラッパ・サイレン・判', sounds: { ...BUGLE_SOUNDS, ...ALARM_SOUNDS, ...FINISH_SOUNDS, ...STAMP_SOUNDS } });
