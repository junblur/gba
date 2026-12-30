// それた球と、捕手の動き。暴投・捕逸の場面（loose_view.js）と、振り逃げの三振（duel_motion.js）が使う。
// 暴投（投手のせい）: low＝手前の地面で跳ねる、high＝高すぎて頭の上をこす、side＝横へ大きく外れる
// block＝手前で跳ねた球を、捕手が体で止める（走者は進めない）
// 捕逸（捕手のせい）: spill＝ミットに入ったのに弾く、through＝ミットの下を抜ける（後逸）
import { CONTACT_MS } from './batting_form.js';
import { RELEASE_MS } from './pitching_form.js';

export const LOOSE_STYLES = { wild: ['high', 'side'], passed: ['spill', 'through'] };
const ROLL_MS = 760;
const CHASE = { wait: 260, length: 1000, up: 34 };
// それた球の行き先は、外角か内角かで決まる。右打者なら外角は左奥、内角は右奥。左打者では逆。投手の左右では変わらない。
// 画面の場所で、x は幅に対する割合。投手の左右では、投げた角度のまま先へ進んで見えるよう、当たる所と転がる先を少しずらす
export const COURSES = ['outer', 'outer', 'inner'];
const HEIGHTS = { low: 150, block: 150, high: 64, side: 94, through: 136 };
const WIDTH = 230; // 打席の絵の幅
const CATCHER_X = 110;
const LEFT_X = { right: { right: [0.33, 0.24, 0.15], left: [0.29, 0.25, 0.34] }, left: { right: [0.43, 0.41, 0.15], left: [0.4, 0.38, 0.44] } }; // 打者の左右・投手の左右ごとの、左奥へそれるときの [当たる所, 横へ外れるとき, 転がる先]
const RIGHT_X = { right: [0.61, 0.63, 0.89], left: [0.66, 0.76, 0.89] };
const handOf = (isLeft) => (isLeft ? 'left' : 'right');
export function routeOf({ style, course = 'outer', isLeft = false, isLeftPitcher = false }) {
  const toLeft = (course === 'outer') !== isLeft;
  const [near, wide, far] = toLeft ? LEFT_X[handOf(isLeft)][handOf(isLeftPitcher)] : RIGHT_X[handOf(isLeft)];
  const end = { x: far, y: toLeft ? 88 : 100 };
  const side = toLeft ? -1 : 1;
  return { aim: style === 'spill' ? 'crouch' : { x: style === 'side' ? wide : near, y: HEIGHTS[style] }, end, toLeft, lunge: side * (style === 'side' ? 20 : 8), chase: Math.round(far * WIDTH - CATCHER_X) };
}
const ARCS = { low: 26, high: 6, side: 4, spill: 34, through: 3 };

// crouch は、しゃがんだ捕手のミットの場所（duel_view.js）
const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);

// ms は投球動作が始まってからの時間。返り値は、姿勢に重ねる { ball, catcher, mitt }
// 体で止める。跳ねた球を胸に当てて手前へ落とし、ミットと右手で押さえる
const BLOCK = { chestMs: 90, dropMs: 260, holdMs: 620 };
function blockPose(ms) {
  const flown = clamp01((ms - RELEASE_MS) / (CONTACT_MS - RELEASE_MS));
  const since = ms - CONTACT_MS;
  const [ground, chest] = [{ x: 0.5, y: 151 }, { x: 0.48, y: 134 }];
  const falling = clamp01((since - BLOCK.chestMs) / BLOCK.dropMs);
  const ball = ms < RELEASE_MS || since > BLOCK.holdMs ? null
    : flown < 1 ? { from: 'pitcher', to: ground, q: flown, size: 2 }
      : since < BLOCK.chestMs ? { from: ground, to: chest, q: since / BLOCK.chestMs, size: 3 } : { from: chest, to: { x: 0.44, y: 153 }, q: falling, arc: 5, size: 3 };
  if (flown <= 0.3) return { ball, mitt: { x: 0, y: 0 } };
  const drop = ease(clamp01((flown - 0.3) / 0.6));
  const hold = ease(clamp01((since - BLOCK.holdMs + 180) / 180)); // 球へミットをかぶせる
  return { ball, catcher: { shift: 0, drop, face: since < 0 ? 'kiai' : since < BLOCK.holdMs ? 'base' : 'smirk' }, mitt: { x: -3 * drop - 9 * hold, y: Math.round(9 * drop) } };
}

export function loosePose({ style, course, isLeft, isLeftPitcher }, ms) {
  if (style === 'block') return blockPose(ms);
  const place = routeOf({ style, course, isLeft, isLeftPitcher });
  const { aim } = place;
  const flown = clamp01((ms - RELEASE_MS) / (CONTACT_MS - RELEASE_MS));
  const rolled = clamp01((ms - CONTACT_MS) / ROLL_MS);
  const chase = clamp01((ms - CONTACT_MS - CHASE.wait) / CHASE.length);
  const ball = ms < RELEASE_MS ? null : flown < 1 ? { from: 'pitcher', to: aim, q: flown, size: 2 } : { from: aim, to: place.end, q: rolled, arc: ARCS[style], size: 3 };
  if (chase > 0) { // 面を外しながらうしろを向き、球へ走る。追いついたら、体の正面で両手で拾う
    const stoop = clamp01((chase - 0.88) / 0.12);
    const isHeld = chase >= 0.84; // 体の前に入って、見えない
    return {
      ball: isHeld ? null : ball, mitt: { x: 0, y: 0 },
      catcher: {
        shift: Math.round(place.lunge + (place.chase - place.lunge) * Math.min(1, chase / 0.88)), up: Math.round(CHASE.up * Math.min(1, chase / 0.88)), isBack: true, far: chase, stoop, stepMs: stoop > 0 ? null : ms,
        mask: { shift: place.lunge, side: place.toLeft ? 1 : -1, q: clamp01((ms - CONTACT_MS - CHASE.wait) / 420) },
      },
    };
  }
  if (style === 'high' && flown > 0.4) return { ball, catcher: { shift: -4, up: Math.round(8 * Math.sin(Math.PI * clamp01((ms - RELEASE_MS - 140) / 420))), face: 'shock' }, mitt: { x: 6, y: -46 } }; // 立ち上がって手をのばす
  if (style === 'side' && flown > 0.4) return { ball, catcher: { shift: place.lunge, face: 'shock' }, mitt: { x: place.toLeft ? -40 : 38, y: -20 } }; // 横へ飛びつく
  if (style === 'low' && flown > 0.3) { // 手と上半身から前へ落ちて止めにいくが、体の横を抜ける
    const drop = ease(clamp01((flown - 0.3) / 0.6));
    const shift = Math.round(place.lunge * drop);
    return { ball, catcher: { shift, drop, face: flown < 1 ? 'kiai' : 'shock' }, mitt: { x: shift - 3 * drop, y: Math.round(9 * drop) } };
  }
  if (style === 'through') return { ball, mitt: { x: place.lunge * 0.6 * flown, y: -16 * Math.sin(Math.PI * Math.min(1, flown * 0.9)) } }; // ミットを上からかぶせてしまい、下を抜ける
  if (style === 'spill') return { ball, mitt: { x: 0, y: flown < 1 ? 5 * flown : 5 - 9 * Math.min(1, rolled * 6) } }; // 前へ捕りにいって、弾く
  return { ball, mitt: { x: 0, y: 0 } };
}
