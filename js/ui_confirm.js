// 伝令と固有を、使う前に確かめる欄。効き目と残りの回数を見せて「使う／やめる」を選ぶ
import { renderCommandIcon } from './ui_command.js';
import { DENREI, UNIQUE_TACTIC } from './royal_match.js';

const STAT_NAMES = { meet: '巧打', power: '長打力', control: '制球' };

const describe = (effect, stats) => stats.map((stat) => `${STAT_NAMES[stat]}+${effect[stat]}`).join('・');

export function renderConfirmPanel(m, { heroName, messengerName }) {
  const isAtk = m.half === 'top';
  const stats = isAtk ? ['meet', 'power'] : ['control'];
  const target = isAtk ? '味方の打者' : '味方の投手';
  const info = m.confirm === 'denrei'
    ? { name: isAtk ? '攻撃の伝令' : '守備の伝令', who: messengerName, ...DENREI, left: `残り${isAtk ? m.denreiAtk : m.denreiDef}回` }
    : { name: '固有戦術', who: heroName, ...UNIQUE_TACTIC, left: '1試合に1回だけ' };
  return `
    <div class="cf-panel">
      <div class="cf-head">${renderCommandIcon(m.confirm)}<b>${info.name}</b><span>${info.who}</span><em>${info.left}</em></div>
      <div class="cf-effect">次の${info.duration}打席、${target}の<strong>${describe(info.effect, stats)}</strong></div>
    </div>
  `;
}

export const CONFIRM_PROMPT = { denrei: '伝令を出すか？', unique: '固有戦術を使うか？' };
export const CONFIRM_DOCK = `
  <button class="tile-btn tile-wide cf-no" data-action="match-confirm-cancel"><span class="tile-char">やめる</span></button>
  <button class="tile-btn tile-wide is-cursor" data-action="match-confirm-use"><span class="tile-char">使う</span></button>
`;
