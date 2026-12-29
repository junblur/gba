// 環境音の場所と音量（自動生成。手で直さない。tools/sound/ambience.py で作り直す）
export const LOOP = { startSec: 1, endSec: 25 }; // くり返す範囲
export const AMBIENCE_SOUNDS = {
  north: { src: 'sound/north.m4a?v=dcaa5c6a', volume: 0.251 },
  west: { src: 'sound/west.m4a?v=3819d035', volume: 0.124 },
  south: { src: 'sound/south.m4a?v=09aec406', volume: 0.306 },
  curse: { src: 'sound/curse.m4a?v=94e9eebd', volume: 0.311 },
  depot: { src: 'sound/depot.m4a?v=83439ce1', volume: 0.300 },
  hq: { src: 'sound/hq.m4a?v=be2eef31', volume: 0.097 },
  karakuri: { src: 'sound/karakuri.m4a?v=3b4ae456', volume: 0.268 },
  north_night: { src: 'sound/north_night.m4a?v=06ca731f', volume: 0.245 },
  depot_night: { src: 'sound/depot_night.m4a?v=98bb91c2', volume: 0.164 },
  tent: { src: 'sound/tent.m4a?v=4d023c96', volume: 0.198 },
  siren: { src: 'sound/siren.m4a?v=04f7d158', volume: 0.125 },
  bomb: { src: 'sound/bomb.m4a?v=ecf3fd3e', volume: 0.245 },
  homeward: { src: 'sound/homeward.m4a?v=6338eeba', volume: 0.109 },
  den: { src: 'sound/den.m4a?v=44d2a244', volume: 0.364 },
  rain: { src: 'sound/rain.m4a?v=cd4bb870', volume: 0.069 },
  west_rain: { src: 'sound/west_rain.m4a?v=f39c9bd6', volume: 0.068 },
};
