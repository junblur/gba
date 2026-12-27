// 伝令と固有の技を、使う前に確かめる欄。効き目と残りの回数を見せて「使う／やめる」を選ぶ
import { renderCommandIcon, renderMoveIcon } from './ui_command.js';
import { DENREI } from './royal_match.js';
import { moveOnField } from './unique_moves.js';

const STAT_NAMES = { meet: '巧打', power: '長打力', control: '制球' };

const describe = (effect, stats) => stats.map((stat) => `${STAT_NAMES[stat]}+${effect[stat]}`).join('・');

function denreiInfo(m, isAtk, messengerName) {
  const stats = isAtk ? ['meet', 'power'] : ['control'];
  return {
    icon: renderCommandIcon('denrei'), name: isAtk ? '攻撃の伝令' : '守備の伝令', who: messengerName, left: `残り${isAtk ? m.denreiAtk : m.denreiDef}回`,
    span: `次の${DENREI.duration}打席、${isAtk ? '味方の打者' : '味方の投手'}の`, effect: describe(DENREI.effect, stats),
  };
}

function moveInfo(m, isAtk, member) {
  const { id, name, desc, turns } = moveOnField(m, member);
  const span = isAtk ? (turns > 1 ? `${turns}打席：` : 'この打席：') : `続けて${turns}人：`;
  return { icon: renderMoveIcon(id), name, who: member.name, left: '1試合に1回だけ', span, effect: desc };
}

// member は、操作している隊員（攻撃中は打者、守備中は投手）
export function renderConfirmPanel(m, { member, messengerName }) {
  const isAtk = m.half === 'top';
  const info = m.confirm === 'denrei' ? denreiInfo(m, isAtk, messengerName) : moveInfo(m, isAtk, member);
  return `
    <div class="cf-panel">
      <div class="cf-head">${info.icon}<b>${info.name}</b><span>${info.who}</span><em>${info.left}</em></div>
      <div class="cf-effect">${info.span}<strong>${info.effect}</strong></div>
    </div>
  `;
}

export const CONFIRM_PROMPT = { denrei: '伝令を出すか？', unique: '固有の技を使うか？' };
export const CONFIRM_DOCK = `
  <button class="tile-btn tile-wide cf-no" data-action="match-confirm-cancel"><span class="tile-char">やめる</span></button>
  <button class="tile-btn tile-wide is-cursor" data-action="match-confirm-use"><span class="tile-char">使う</span></button>
`;
