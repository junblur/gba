// 一服の画面の音。箱をたたく音から息を吐く音までを1本にし、絵の時刻（style.css の .sm-*）に合わせてある
import { createSingleSound } from './effect_player.js';
import { SMOKE_SOUNDS } from './smoke_data.js';

export const createSmokeSound = (options) => createSingleSound({ ...options, label: '一服', sounds: SMOKE_SOUNDS });
