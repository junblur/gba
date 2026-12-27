// 任務の前後の音。出撃のラッパ（安全・普通・危険で、節が違う）・敵襲のサイレン・帰還の画面の判・手術の音
import { ALARM_SOUNDS } from './alarm_data.js';
import { BUGLE_SOUNDS } from './bugle_data.js';
import { createSingleSound } from './effect_player.js';
import { STAMP_SOUNDS } from './stamp_data.js';
import { SURGERY_SOUNDS } from './surgery_data.js';

export const createBugle = (options) => createSingleSound({ ...options, label: 'ラッパ・サイレン・判・手術', sounds: { ...BUGLE_SOUNDS, ...ALARM_SOUNDS, ...STAMP_SOUNDS, ...SURGERY_SOUNDS } });
