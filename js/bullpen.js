// 肩慣ラシ。控え投手に準備をさせてから代える。準備なしで出すと、最初の数人に弱い。待たせすぎると、投げる前に疲れる。数字はすべてここで調整する。
// 味方は m.warm（準備中の人）と m.arm（登板した人の仕上がり）、敵は m.foeWarm と m.foeArm。数えるのは、両軍の打者の人数
const WARM = { half: 2, ready: 4, stale: 24 }; // この人数がたつと、温メ中・出来上ガリ・投ゲ疲レ になる
const EDGE_BATTERS = 3; // 仕上がりが効く、最初の人数
const STATES = {
  cold: { name: '冷エ', control: -26, kmh: -6, label: '冷エた肩' },
  half: { name: '温メ中', control: -12, kmh: -3, label: '温マリきらず' },
  ready: { name: '出来上ガリ', control: 10, kmh: 2, label: '肩、万全' },
  stale: { name: '投ゲ疲レ', control: 0, kmh: 0, label: '' },
};
const FULL_STAMINA = 100;
const STALE_STAMINA = 80; // 待たせすぎた投手の、登板したときの体力
const FOE = { inning: 5, tired: 44, pinch: 60 }; // 敵が準備を始める回と、投手の体力（pinch は、得点圏に走者がいるとき）
const NONE = { control: 0, kmh: 0, label: '' };

export const PIPS = WARM.ready;
export const warmStateOf = (count = 0) => (count >= WARM.stale ? 'stale' : count >= WARM.ready ? 'ready' : count >= WARM.half ? 'half' : 'cold');
export const warmName = (warm) => STATES[warmStateOf(warm?.count)].name;

// 準備を命じる。いちどに1人だけで、別の人に命じると、前の人はやめる
export function startWarm(m, { id, name }) {
  m.warm = { id, name, count: 0 };
  m.warmScene = { id, name };
  m.logs.push(`【肩慣ラシ】${name}が、外野のすみで肩を作り始めた。`);
}

// 投手が代わったとき。仕上がりと、登板したときの体力を決める。準備していた人がほかの所で出たら、準備は終わる
export function enterMound(m, { id, name }) {
  const state = warmStateOf(m.warm?.id === id ? m.warm.count : 0);
  m.arm = { name, state, faced: 0 };
  m.warm = null;
  m.stamina = { ...m.stamina, team: state === 'stale' ? STALE_STAMINA : FULL_STAMINA };
  return STATES[state];
}
export function dropWarm(m, order) {
  if (m.warm && order.includes(m.warm.id)) m.warm = null;
}

// 打席が終わるたびに呼ぶ
export function tickWarm(m) {
  if (m.warm) m.warm = { ...m.warm, count: m.warm.count + 1 };
  if (m.foeWarm) m.foeWarm = { ...m.foeWarm, count: m.foeWarm.count + 1 };
  const key = m.half === 'bottom' ? 'arm' : 'foeArm';
  if (m[key]) m[key] = { ...m[key], faced: m[key].faced + 1 };
}

// いま投げている投手の、仕上がりによる制球と球速の足し引き。最初の3人だけ
const isFresh = (arm) => Boolean(arm) && arm.faced < EDGE_BATTERS;
const activeArm = (m) => (m.half === 'top' ? m.foeArm : m.arm?.name === m.activePitcherName ? m.arm : null);
export const armEdge = (m) => (isFresh(activeArm(m)) ? STATES[activeArm(m).state] : NONE);
export const armLeft = (m) => (armEdge(m).label ? EDGE_BATTERS - activeArm(m).faced : 0);

// ---- 敵 ----
// 準備を始めるか。始めたら true
export function startFoeWarm(m, reliever, isScoring) {
  if (!reliever || m.enemyRelief || m.foeWarm || m.inningNum < FOE.inning || m.stamina.enemy > (isScoring ? FOE.pinch : FOE.tired)) return false;
  m.foeWarm = { name: reliever.name, count: 0 };
  return true;
}
// ピンチで代えられるのは、少しでも温まってから。疲れ切っていれば、冷えたままでも出す（rival_staff.js）
export const isFoeWarm = (m) => warmStateOf(m.foeWarm?.count) !== 'cold';
export function enterFoeMound(m, { name }) {
  m.foeArm = { name, state: warmStateOf(m.foeWarm?.count), faced: 0 };
  m.foeWarm = null;
}
