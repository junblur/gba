// 差し込みの音。任務へ出るときのラッパ（安全・普通・危険で、節が違う）と、爆撃が来たときのサイレンと、試合が終わったときのラッパ
import { ALARM_SOUNDS } from './alarm_data.js';
import { BUGLE_SOUNDS } from './bugle_data.js';
import { createSingleSound } from './effect_player.js';
import { FINISH_SOUNDS } from './finish_data.js';

export const createBugle = (options) => createSingleSound({ ...options, label: 'ラッパとサイレン', sounds: { ...BUGLE_SOUNDS, ...ALARM_SOUNDS, ...FINISH_SOUNDS } });
