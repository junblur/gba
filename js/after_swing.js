// 打ったあと（三振したあと）の、打者の動き。打席の結果に合わせて自動で出る。見た目だけで、結果と強さは変わらない
// 形は batting_form.js と同じで、時刻は打った瞬間からのミリ秒。x は、右打ちで本塁のほう（一塁のほう）が負
import { KINDS } from './after_kinds.js';
import { buntForm, CONTACT_MS, swingForm, takeForm } from './batting_form.js';
import { aimOf } from './batted_spots.js';
import { createCurve } from './form_curve.js';
import { metersOf } from './homer_far.js';

const START_MS = 250; // 振り抜いてから、次の動きに移る時刻
export const AFTER_KINDS = Object.keys(KINDS);
export const afterWaitMs = (after) => (after ? KINDS[after.kind].waitMs : 0);

const isBreaking = (pitch) => Boolean(pitch?.type);
const FAST_KMH = 138;
const isFast = (pitch) => !isBreaking(pitch) && pitch?.kmh >= FAST_KMH;
const EDGE_METERS = 3; // 柵を越えたのが、これより短ければ、ぎりぎり
const FENCE = { pole: 98, center: 120 }; // 柵までの長さ（homer_far.js の REAL）
const OPPOSITE = 0.35; // 打球がこれより逆へ飛べば、逆方向
const BIG_PATHS = ['upper', 'golf', 'door'];
// 同じ打席では、いつも同じ目になるさいころ。新しい乱数は使わない
const diceOf = ({ batterName = '', inningNum = 0, pitchesBefore = 0 }) => ([...batterName].reduce((sum, letter) => sum + letter.codePointAt(0), 0) + inningNum * 7 + pitchesBefore * 3) % 12;
const isGoAhead = ({ runs = 0, leadBefore = 1, inningNum = 0 }) => inningNum >= 5 && leadBefore <= 0 && leadBefore + runs > 0; // 中盤からの勝ち越し

function afterHomer(play, plan, dice) {
  const { swing, finish, path, isLeft } = play.forms?.batter ?? {};
  const aim = plan ? aimOf(plan) : 0; // 正なら左翼のほう
  const fence = FENCE.center - (FENCE.center - FENCE.pole) * Math.abs(aim);
  if (plan && metersOf(play) <= fence + EDGE_METERS) return 'edge';
  if (aim * (isLeft ? -1 : 1) < -OPPOSITE) return 'tilt';
  if (swing === 'power' || ['high', 'whip'].includes(finish) || BIG_PATHS.includes(path)) return dice % 2 ? 'flip' : 'stroll';
  return dice < 4 ? 'quiet' : dice < 7 ? 'stroll' : null; // ほかは、今までどおり跳びはねて喜ぶ
}
function afterHit(play, plan, dice) {
  if (isGoAhead(play)) return 'raise';
  if (play.kind !== 'single') return dice < 8 ? 'pump' : null;
  const { arc = 0, t0 = 0, t1 = 0, isGround } = plan?.ball[0] ?? {};
  if (isGround || play.label) return null;
  if (arc >= 20) return 'pray';
  return arc > 0 && t1 - t0 <= 620 && dice < 6 ? 'stun' : null;
}
function afterOut(play, plan, dice) {
  const { swing, path } = play.forms?.batter ?? {};
  if (play.label === '併殺打') return 'grimace';
  if (plan?.type === 'grounder') return isFast(play.lastPitch) && dice < 4 ? 'numb' : path === 'down' || swing === 'compact' || dice < 7 ? 'dash' : null;
  if (plan?.type === 'popup') return isFast(play.lastPitch) && dice % 2 ? 'arch' : 'skyward';
  return plan?.type === 'fly' && dice < 4 ? 'skyward' : null;
}
function afterStrikeout(play, dice) {
  const { swing, path } = play.forms?.batter ?? {};
  if (play.judge === 'strikeout') return dice % 2 ? 'glance' : 'freeze'; // 見逃し
  if (dice === 11) return 'puzzled';
  if ((swing === 'power' || BIG_PATHS.includes(path)) && dice >= 6) return 'spin';
  return dice < 4 ? (isBreaking(play.lastPitch) ? 'knee' : 'poke') : null;
}

// どの動きをするか。plan は打球の映像の計画（fielding.js）。なければ null
export function afterOf(play, plan = null) {
  if (play.grand || play.isBatBroken || play.dropped || play.blunder || play.isHomeChosen || play.isDiveSeen || play.isHitByPitch) return null;
  const dice = diceOf(play);
  const kind = play.bunt ? (play.bunt.ball === 'pop' ? 'hug' : null)
    : play.kind === 'homerun' && plan?.type === 'hit' ? null // 走って返る本塁打。見とれずに、すぐ走り出す
      : play.kind === 'homerun' ? afterHomer(play, plan, dice)
      : play.kind === 'strikeout' ? afterStrikeout(play, dice)
        : play.kind === 'walk' ? (dice < 8 ? 'trot' : null)
          : play.kind === 'out' || plan?.type === 'grounder' ? afterOut(play, plan, dice)
            : ['single', 'double', 'triple'].includes(play.kind) ? afterHit(play, plan, dice) : null;
  return kind && { kind };
}

// 惜しいファウルで、打球の切れるほうへ体をかたむける。戻ってから、次の球に構える
const WILL = { fromMs: 230, toMs: 640, lean: 0.24 };
export function leanFoul(form, { kmh = 0 }, sinceMs) {
  if (kmh % 3 || sinceMs < WILL.fromMs || sinceMs > WILL.toMs) return form;
  const share = Math.sin((Math.PI * (sinceMs - WILL.fromMs)) / (WILL.toMs - WILL.fromMs));
  return { ...form, lean: form.lean + WILL.lean * share, headX: form.headX + 7 * share, hipX: form.hipX - 3 * share };
}

const NAMES = ['handX', 'handY', 'handZ', 'turn', 'lift', 'hipX', 'hipY', 'headX', 'headY', 'lean', 'frontX', 'frontY', 'frontTilt', 'frontZ', 'backX', 'backY'];
const MOVED = ['handX', 'hipX', 'headX', 'frontX', 'backX', 'offX'];
const curves = new Map();
function curveOf(kind, style) {
  const id = [kind, style.hold, style.stance, style.method, style.swing, style.path, style.finish].join('/');
  if (!curves.has(id)) {
    const { keys, startMs = START_MS, isTake, isBunt } = KINDS[kind];
    const from = (isTake ? takeForm : isBunt ? (ms) => buntForm(ms, 'bunt', style) : swingForm)(CONTACT_MS + startMs, style);
    const turn = from.turn > 360 ? from.turn - 360 : from.turn;
    const filled = keys.reduce((done, key) => [...done, { ...done[done.length - 1], ...key }], [{ ...Object.fromEntries(NAMES.map((name) => [name, from[name]])), turn, at: startMs }]);
    curves.set(id, createCurve(filled, NAMES));
  }
  return curves.get(id);
}
const lastOf = (list, ms) => list.filter(([at]) => ms >= at).pop();

// 打者の形と表情。sinceMs は、打った瞬間（空振りなら、球が来た瞬間）から。まだ始まらないうちは null
export function afterPose({ kind }, sinceMs, style = {}) {
  const spec = KINDS[kind];
  const { startMs = START_MS, tossMs, toss, walk, off, dustMs, stride = 8, shake, views } = spec;
  if (sinceMs < startMs) return null;
  const curve = curveOf(kind, style);
  const form = { ...curve(sinceMs), length: swingForm(CONTACT_MS, style).length, chest: 'front', isHeadSide: false, trail: [] };
  if (kind === 'freeze' && sinceMs < 1100) Object.assign(form, { chest: 'side', isHeadSide: true }); // 構えたまま
  const view = views && lastOf(views, sinceMs)?.[1];
  if (view) Object.assign(form, view === 'back' ? { chest: 'back_square', isHeadBack: true } : { chest: view, isHeadSide: view === 'side' });
  const free = off && lastOf(off, sinceMs);
  if (free) Object.assign(form, { isOff: true, offX: free[1], offY: free[2] });
  if (shake?.hand && free) form.offY += Math.sin(sinceMs / shake.ms) * shake.hand;
  if (shake?.head && sinceMs > shake.fromMs && sinceMs < shake.toMs) form.headX += Math.sin(sinceMs / shake.ms) * shake.head;
  if (sinceMs >= (tossMs ?? Infinity)) { // 手を離れたバットは、回りながら落ちる
    const from = curve(tossMs);
    const q = Math.min(1, (sinceMs - tossMs) / toss.ms);
    const [landY, lift] = [-2, from.lift + 360 * toss.spins * q];
    form.tossed = { x: from.handX + (toss.to - from.handX) * q, y: from.handY + (landY - from.handY) * q - toss.rise * 4 * q * (1 - q), turn: 90, lift: q < 1 ? lift : 4, length: form.length };
  }
  if (walk && sinceMs >= walk[0]) { // 一塁へ歩く・走る。左打者は、本塁と反対のほうへ進む
    const passed = sinceMs - walk[0];
    const phase = (passed / walk[2]) * Math.PI;
    const far = ((passed / 1000) * walk[1]) * Math.min(1, 0.5 + passed / 600) * (style.isLeft ? 1 : -1);
    const reach = Math.cos(phase) * stride;
    form.frontX += reach; form.backX -= reach;
    form.frontY -= Math.max(0, Math.sin(phase)) * stride * 0.5; form.backY -= Math.max(0, -Math.sin(phase)) * stride * 0.5;
    for (const name of ['hipY', 'headY', 'handY']) form[name] -= Math.abs(Math.sin(phase)) * 2;
    if (style.isLeft && form.lean) for (const name of ['lean', 'headX', 'hipX']) form[name] *= -1; // 走るほうへ、体をかたむける
    for (const name of MOVED) if (name in form) form[name] += far;
  }
  if (sinceMs >= (dustMs ?? Infinity)) form.dustMs = sinceMs - dustMs;
  return { form, face: lastOf(spec.faces, sinceMs)[1] };
}
