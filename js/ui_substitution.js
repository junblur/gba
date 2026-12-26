// 試合中の選手交代の画面
import { canPitch } from './lineup.js';
import { blockReason, getOutgoing, getReserves, isReady, needsDefense, SUB_TABS } from './substitution.js';
import { guideField, renderBench, renderDetail, renderMember, renderRows } from './ui_lineup.js';

const CONFIRM_LABELS = { bat: '代打を送る', run: '代走を送る', pitch: '登板させる', field: '交代する' };
const PROMPTS = { bat: '代打に出す控えを押せ。', run: '代走に出す控えを押せ。', pitch: '登板させる控えを押せ。' };

function guideText(state, m) {
  const { tab, outId, inId, isForced } = m.sub;
  const reason = blockReason(state.team, m);
  if (reason) return reason;
  if (tab === 'field') return guideField(m.sub, state.team, isForced ? '次の守りの位置を決めろ。押せば入れ替わる。' : '入れ替える2人を順に押せ。控えも選べる。');
  const nameOf = (id) => state.team.find((member) => member.id === id)?.name;
  if (!outId) return '塁に走者がいない。';
  if (!inId) return `${PROMPTS[tab]}長押しで能力が見える。`;
  return `${nameOf(outId)}に代えて${nameOf(inId)}。退いた選手は、もう出られないぞ。`;
}

function renderSwap(state, m) {
  const { tab, outId, inId } = m.sub;
  const find = (id) => state.team.find((member) => member.id === id);
  const outgoing = getOutgoing(state.team, m, tab).map((id) =>
    renderMember(find(id), { tag: '出', position: m.lineup.positions[id], conditions: m.conditions, isSelected: id === outId, action: 'sub-pick' }));
  const isPitching = tab === 'pitch';
  const reserves = getReserves(m).filter((id) => !isPitching || canPitch(find(id))).map((id) =>
    renderMember(find(id), { tag: '控', position: isPitching ? '投' : find(id).pos, conditions: m.conditions, isSelected: id === inId, action: 'sub-pick' }));
  return `
    <div class="od-label">退く選手</div>${outgoing.join('') || '<div class="od-empty">なし</div>'}
    <div class="od-label">${isPitching ? '登板できる控え' : '控え'}（残り${reserves.length}人）</div>${reserves.join('') || '<div class="od-empty">なし</div>'}
  `;
}

function renderField(state, m) {
  const view = { ...m.sub, conditions: m.conditions, action: 'sub-pick', showsFielding: true };
  return renderRows(state.team, view) + renderBench(getReserves(m).map((id) => state.team.find((member) => member.id === id)), view);
}

export function renderSubstitutionScreen(state) {
  const m = state.royalMatch;
  const { tab, isForced, detailId } = m.sub;
  const isField = tab === 'field';
  const tabs = isForced ? [{ id: 'field', name: '守備につく' }] : SUB_TABS[m.half];
  const detail = state.team.find(({ id }) => id === detailId);
  const situation = m.half === 'top' ? `${m.outs}死 走者${m.runners}` : `投手の体力 ${Math.round(m.stamina.team)}%`;
  return `
    <section class="game-screen od-screen">
      <div class="od-head"><span>選手交代</span><span>${m.inning} ${situation}</span></div>
      <div class="od-tabs">${tabs.map(({ id, name }) => `<button type="button" class="od-tab ${id === tab ? 'is-active' : ''}" data-action="sub-tab" data-tab="${id}">${name}</button>`).join('')}</div>
      <div class="od-list">${isField ? renderField(state, m) : renderSwap(state, m)}</div>
      <div class="msg-bar"><div class="msg-inner">${guideText(state, m)}</div></div>
      <div class="cmd-dock cmd-dock-6 od-dock">
        <button class="tile-btn" data-action="sub-close"><span class="tile-char">${needsDefense(m) ? '戻る' : 'やめる'}</span></button>
        ${isField ? '<button class="tile-btn" data-action="sub-auto"><span class="tile-char">おまかせ</span></button>' : ''}
        <button class="tile-btn is-cursor od-start" data-action="sub-commit" ${isReady(state.team, m) ? '' : 'disabled'}><span class="tile-char">${isForced ? 'これで守る' : CONFIRM_LABELS[tab]}</span></button>
      </div>
      ${detail ? renderDetail(detail, { lineup: m.sub.lineup, conditions: m.conditions }) : ''}
    </section>
  `;
}
