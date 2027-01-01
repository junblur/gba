// 灰カラ甦ル。敵の投手（rivals.js の rises）が疲れ切ると、1試合に1度だけ、体力を取り戻して立ち上がる。
// 甦ったあとは、球が速く三振も取れるが、制球が荒れて四球が増える。数字はすべてここで調整する
import { armEdge } from './bullpen.js';
import { enemyPitcherOf } from './rivals.js';

export const RISE = { fallen: 14, stamina: 62 }; // 倒れる体力と、甦ったあとの体力
const RISEN = { control: -9, kmh: 6, strikeout: 0.03, walk: 0.035, label: '灰カラ甦ル' };
const NONE = { strikeout: 0, walk: 0 };

const isRisen = (m) => m.half === 'top' && Boolean(m.risen) && enemyPitcherOf(m)?.name === m.risen;
export const riseEdge = (m) => (isRisen(m) ? RISEN : NONE);
// いま投げている投手の、肩の仕上がり（bullpen.js）と甦りを合わせた、制球と球速の足し引き
export function moundEdge(m) {
  const arm = armEdge(m);
  return isRisen(m) ? { control: arm.control + RISEN.control, kmh: arm.kmh + RISEN.kmh, label: arm.label || RISEN.label } : arm;
}

// 味方の打席が終わるたびに呼ぶ。疲れ切っていたら立ち上がらせる。場面は ash_rise_view.js が1回だけ見せる
export function tryRise(m) {
  if (m.done || m.isGuest || m.half !== 'top' || m.risen || m.stamina.enemy > RISE.fallen) return false;
  const pitcher = enemyPitcherOf(m);
  if (!pitcher?.rises) return false;
  m.risen = pitcher.name;
  m.stamina = { ...m.stamina, enemy: RISE.stamina };
  m.riseScene = { name: pitcher.name };
  m.logs.push(`【灰カラ甦ル】力尽きたはずの${pitcher.name}が、立ち上がった！ 球は速いが、荒れている。よく見ていけ！`);
  return true;
}
