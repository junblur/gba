// 大記録への緊張。無安打・完全試合・全塁打達成が近づくと、三つの段階で空気が変わる。一ノ段は5回を終えてから、二ノ段は7回、三ノ段は8回を終えてから。
// 強さには影響しない。絵は record_watch_view.js、画面の帯と言葉は ui_record_watch.js
const GAME_OUTS = 27;
const STAGE_OUTS = [15, 21, 24]; // 一ノ段・二ノ段・三ノ段が始まるアウトの数
const stageOf = (outs) => STAGE_OUTS.filter((from) => outs >= from).length;

// 味方の投手の記録。1人で投げていて、安打も点も許していないとき
export function ownWatch({ box, done }) {
  const pitchers = Object.entries(box?.pitching ?? {});
  const [name, line] = pitchers[0] ?? [];
  const stage = line ? stageOf(line.outs) : 0;
  if (done || pitchers.length !== 1 || !stage || line.hits + line.lost > 0) return null;
  return { id: line.walks + line.errors === 0 ? 'perfect' : 'noHit', side: 'own', name, stage, left: Math.max(0, GAME_OUTS - line.outs) };
}

// 味方が、敵に無安打におさえられているとき
export function foeWatch({ line, inningNum, outs, half, done }) {
  if (done || half !== 'top' || !line || line.team.hits > 0) return null;
  const gone = (inningNum - 1) * 3 + outs;
  const stage = stageOf(gone);
  return stage ? { id: 'foeNoHit', side: 'foe', stage, left: Math.max(0, GAME_OUTS - gone) } : null;
}

// 全塁打達成まで、あと1種類の打者
const HITS = [['単打', ({ hits, doubles, triples, homers }) => hits - doubles - triples - homers], ['二塁打', ({ doubles }) => doubles], ['三塁打', ({ triples }) => triples], ['本塁打', ({ homers }) => homers]];
export function cycleWatch({ box, half, inningNum, done }, batterName) {
  const line = box?.batting?.[batterName];
  if (done || half !== 'top' || !line) return null;
  const rest = HITS.filter(([, count]) => !(count(line) > 0));
  return rest.length === 1 ? { id: 'cycle', side: 'own', name: batterName, stage: inningNum >= 9 ? 3 : inningNum >= 7 ? 2 : 1, missing: rest[0][0] } : null;
}

// いまの打席で見せる記録。守る番は味方の投手、打つ番は打者の全塁打達成が先で、次が敵の無安打
export const watchOf = (m, batterName = null) => (m.half === 'bottom' ? ownWatch(m) : cycleWatch(m, batterName) ?? foeWatch(m));

// 打席を見せるか。一ノ段は回の先頭だけ、二ノ段からは全部。全塁打達成がかかる打席は、いつでも
export const isWatchStop = (m, batterName) => {
  const watch = watchOf(m, batterName);
  return Boolean(watch) && (watch.id === 'cycle' || watch.stage >= 2 || (m.outs === 0 && m.runners === 'なし'));
};

// 味方の記録が二ノ段に入ると、曲が止まる
export const isHushed = (m) => m.half === 'bottom' && (ownWatch(m)?.stage ?? 0) >= 2;

// 打席の前と後をくらべる。{ kind: broken（途切れた）・slipped（完全試合だけ消えた）・broke（敵の記録を破った）・done（達成）, id, name }
export function watchEnd(before, m) {
  if (!before || before.id === 'cycle') return null;
  const { id, name, side } = before;
  if (side === 'foe') return m.line.team.hits > 0 ? { kind: 'broke', id, name } : null;
  const after = ownWatch({ ...m, done: false });
  if (!after) return { kind: 'broken', id, name };
  if (m.done) return after.left === 0 && m.score.team > m.score.enemy ? { kind: 'done', id: after.id, name } : null;
  return id === 'perfect' && after.id === 'noHit' ? { kind: 'slipped', id, name } : null;
}

// 終わったときの言葉。[大きい字, 小さい字]
export const RECORD_NAMES = { perfect: '完全試合', noHit: '無安打', foeNoHit: '敵の無安打', cycle: '全塁打達成' };
export const endWord = ({ kind, id, name }) => ({
  broken: ['嗚呼…', `${RECORD_NAMES[id]}は途切れた。${name}に、拍手がおくられる`],
  slipped: ['嗚呼…', '完全試合は消えた。無安打は、まだ続く！'],
  broke: ['破ッタ！', '敵の無安打を、打ちくだいた！'],
  done: [id === 'perfect' ? '完全試合' : '無安打無得点', `${name}、大記録達成！`],
}[kind]);
// 打席のあとに呼ぶ。見ていない打席で終わったときは、紙で知らせる
export function noteWatchEnd(before, m, isWatched, batterName) {
  const ended = watchEnd(before, m);
  if (ended && !isWatched) {
    const [title, text] = endWord(ended);
    m.notices = [...(m.notices ?? []), { title, gloss: '大記録', detail: ended.name ?? batterName, text: `${text}。`, isShown: false }];
  }
  return ended;
}

// まだ見せていない知らせか。見せたら覚える
const keyOf = ({ id, side, name = '', stage, left = 0 }) => [side, side === 'own' && id !== 'cycle' ? '' : id, name, stage, stage === 3 ? left : ''].join('/');
export function takeWatchNews(m, watch) {
  if (!watch) return false;
  const key = keyOf(watch);
  if (m.watchSeen?.includes(key)) return false;
  m.watchSeen = [...(m.watchSeen ?? []), key];
  return true;
}
// ベンチが静まりかえる場面。二ノ段に入ったとき、1回だけ
export function takeSilence(m) {
  const watch = ownWatch(m);
  if (!watch || watch.stage !== 2 || m.watchSeen?.includes('silence')) return null;
  m.watchSeen = [...(m.watchSeen ?? []), 'silence'];
  return watch;
}
