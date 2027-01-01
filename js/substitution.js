// 試合中の選手交代（代打・代走・投手交代・守備交代）。画面は ui_substitution.js が描く。
// m.lineup がいまの9人、m.bench が控えの id、m.retired が退いてもう出られない選手の id。
// m.pinch は { id: '代打' か '代走' }。残っているあいだは、次の守りの前に守備位置を決める。
// m.sub は交代の画面の下書きで、決めるまで試合には反映しない。
import { dropWarm, enterMound, startWarm } from './bullpen.js';
import { arrangeField, bringIn, canPitch, pickMember, pitcherIdOf } from './lineup.js';

const WARM_TAB = { id: 'warm', name: '肩慣ラシ' }; // 控え投手に準備をさせる（bullpen.js）。交代はしない
export const SUB_TABS = {
  top: [{ id: 'bat', name: '代打' }, { id: 'run', name: '代走' }, WARM_TAB],
  bottom: [{ id: 'pitch', name: '投手交代' }, { id: 'field', name: '守備交代' }, WARM_TAB],
};

const idOf = (team, name) => team.find((member) => member.name === name)?.id ?? null;
const nameOf = (team, id) => team.find((member) => member.id === id)?.name ?? '';

// 代打や代走のあとで、守備位置をまだ決めていない
export function needsDefense(m) {
  return m.half === 'bottom' && !m.done && Object.keys(m.pinch ?? {}).length > 0;
}

export function canSubstitute(m) {
  return Boolean(m?.lineup) && !m.done && (needsDefense(m) || m.bench.length > 0);
}

// 退かせることができる選手の id。代走は、前の走者から順に並べる
export function getOutgoing(team, m, tab) {
  if (tab === 'bat') return [m.lineup.order[m.batterIndex % m.lineup.order.length]];
  if (tab === 'run') {
    if (m.runners === 'なし') return [];
    return [...(m.runnerNames ?? [])].reverse().map((name) => idOf(team, name)).filter((id) => m.lineup.order.includes(id));
  }
  if (tab === 'pitch') return [pitcherIdOf(m.lineup)];
  return [];
}

function draftFor(team, m, tab) {
  const isForced = needsDefense(m);
  const outgoing = getOutgoing(team, m, tab);
  // 代打・代走のあとは、守れる並びを先に作っておく
  const lineup = isForced ? arrangeField(team, m.lineup, m.bench, m.conditions) : m.lineup;
  return { tab, isForced, outId: outgoing[0] ?? null, inId: null, lineup, initial: lineup, selectedId: null, detailId: null };
}

export function openSubstitution(state, m, tab = SUB_TABS[m.half][0].id) {
  if (!canSubstitute(m)) return;
  m.sub = draftFor(state.team, m, needsDefense(m) ? 'field' : tab);
}

// いま選べる控え。守備交代の下書きで外した選手は、決めるまでは控えに戻せる
export function getReserves(m) {
  const everyone = [...m.lineup.order, ...m.bench];
  return everyone.filter((id) => (m.sub.tab === 'field' ? !m.sub.lineup.order.includes(id) : m.bench.includes(id)));
}

export function pickSubstitute(m, id, team) {
  if (m.sub.tab === 'field') {
    m.sub = pickMember(m.sub, id, team);
  } else if (m.bench.includes(id)) {
    m.sub = { ...m.sub, inId: m.sub.inId === id ? null : id };
  } else {
    m.sub = { ...m.sub, outId: id };
  }
}

export function autoField(state, m) {
  m.sub = { ...m.sub, lineup: arrangeField(state.team, m.sub.lineup, getReserves(m), m.conditions), selectedId: null, refusedId: null };
}

const isSameLineup = (a, b) => a.order.every((id, i) => id === b.order[i] && a.positions[id] === b.positions[id]);

// 交代できないわけ。なければ空の文字。登板できる人が1人もいない途中のセーブでは、止めずに進ませる
export function blockReason(team, m) {
  const { tab, outId, inId, lineup } = m.sub;
  const isAble = (id) => canPitch(team.find((member) => member.id === id));
  const everyone = [...m.lineup.order, ...m.bench];
  if (!everyone.some(isAble)) return '';
  if (tab === 'bat' || tab === 'run') {
    const isLastPitcher = inId && !everyone.filter((id) => id !== outId).some(isAble);
    return isLastPitcher ? `${nameOf(team, outId)}は最後の投手だ。退くと、登板できる者がいなくなる。` : '';
  }
  const pitcherId = ['pitch', 'warm'].includes(tab) ? inId : pitcherIdOf(lineup);
  return pitcherId && !isAble(pitcherId) ? `${nameOf(team, pitcherId)}は投手の適性がない。登板できないぞ。` : '';
}

export function isReady(team, m) {
  if (blockReason(team, m)) return false;
  const { tab, isForced, outId, inId, lineup } = m.sub;
  if (tab === 'warm') return Boolean(inId) && inId !== m.warm?.id;
  return tab === 'field' ? isForced || !isSameLineup(lineup, m.lineup) : Boolean(outId && inId);
}

function applyLineup(team, m, lineup) {
  const before = m.lineup.order;
  const hasNewPitcher = pitcherIdOf(lineup) !== pitcherIdOf(m.lineup);
  m.retired.push(...before.filter((id) => !lineup.order.includes(id)));
  m.bench = m.bench.filter((id) => !lineup.order.includes(id));
  m.lineup = lineup;
  m.activePitcherName = nameOf(team, pitcherIdOf(lineup));
  if (hasNewPitcher) enterMound(m, { id: pitcherIdOf(lineup), name: m.activePitcherName });
  else dropWarm(m, lineup.order);
  return lineup.order.filter((id) => !before.includes(id));
}

export function commitSubstitution(state, m) {
  if (!m.sub || !isReady(state.team, m)) return false;
  const { team } = state;
  const { tab, outId, inId, lineup, isForced } = m.sub;
  Object.assign(m, { sub: null, quirks: null }); // 前の隊員が見ていた嘘の布陣や漏洩を、入った隊員に残さない
  if (tab === 'warm') {
    startWarm(m, { id: inId, name: nameOf(team, inId) });
    return true;
  }
  if (tab === 'field') {
    const entered = applyLineup(team, m, lineup).map((id) => nameOf(team, id));
    m.pinch = {};
    m.logs.push(`【守備${isForced ? 'につく' : '交代'}】${entered.length ? `${entered.join('、')}が入る。` : ''}投手は${m.activePitcherName}！`);
    return true;
  }
  const outName = nameOf(team, outId);
  const inName = nameOf(team, inId);
  applyLineup(team, m, bringIn(m.lineup, outId, inId));
  if (tab === 'pitch') {
    m.logs.push(`【投手交代】${outName}に代わって、${inName}がマウンドへ！`);
    return true;
  }
  if (tab === 'run') m.runnerNames = m.runnerNames.map((name) => (name === outName ? inName : name));
  const { [outId]: _gone, ...pinch } = m.pinch;
  m.pinch = { ...pinch, [inId]: tab === 'bat' ? '代打' : '代走' };
  m.logs.push(`【${m.pinch[inId]}】${outName}に代わって、${inName}！`);
  return true;
}
