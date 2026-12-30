// 交換所の音。戸が開いて灯りがともる door、札が飛んで判を押す buy、秘伝書の封が切れる book。動き（style.css の ex- で始まる指定）に合わせてある
import { createSingleSound } from './effect_player.js';
import { STORE_SOUNDS } from './store_data.js';

export const createStoreSound = (options) => createSingleSound({ ...options, label: '交換所', sounds: STORE_SOUNDS });
