// 任務の前後の音。出撃のラッパ（安全・普通・危険で、節が違う）・敵襲のサイレン・帰還の画面の判・手術・井戸を下りる音・休養の風呂の音・船の音・試合の前の部隊章の音
import { ALARM_SOUNDS } from './alarm_data.js';
import { BUGLE_SOUNDS } from './bugle_data.js';
import { createSingleSound } from './effect_player.js';
import { FACEOFF_SOUNDS } from './faceoff_data.js';
import { STAMP_SOUNDS } from './stamp_data.js';
import { SURGERY_SOUNDS } from './surgery_data.js';
import { BATH_SOUNDS } from './bath_data.js';
import { VOYAGE_SOUNDS } from './voyage_data.js';
import { WELL_SOUNDS } from './well_data.js';

export const createBugle = (options) => createSingleSound({ ...options, label: 'ラッパ・サイレン・判・手術・井戸・船・対陣', sounds: { ...BUGLE_SOUNDS, ...ALARM_SOUNDS, ...STAMP_SOUNDS, ...SURGERY_SOUNDS, ...WELL_SOUNDS, ...BATH_SOUNDS, ...VOYAGE_SOUNDS, ...FACEOFF_SOUNDS } });
