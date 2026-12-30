// 敬遠（pass_play.js）のボタンと、使う前に確かめる欄。いまの打者と次の打者を見くらべて決める
import { canPass, RESOLVE, PASS } from './pass_play.js';
import { enemyBatterOf, enemyBattingStats } from './rivals.js';
import { renderBatterPlate } from './ui_nameplate.js';

export const renderPassBar = (m) => (canPass(m) ? '<button type="button" class="hd-bar is-pass" data-action="match-pass"><b>敬遠</b><span>歩かせて、次の打者と勝負する</span></button>' : '');

function renderRow(m, title) {
  const batter = enemyBatterOf(m);
  return `<div class="ps-row"><em>${title}</em>${renderBatterPlate(batter, batter.pos, enemyBattingStats(m, batter))}</div>`;
}
export const renderPassPanel = (m) => `
  <div class="cf-panel ps-panel">
    ${renderRow(m, '歩かせる')}${renderRow({ ...m, enemyBatterIndex: (m.enemyBatterIndex ?? 0) + 1 }, '次と勝負')}
    <div class="cf-effect">投手は覚悟を決め、<strong>次の打者にだけ制球+${RESOLVE}</strong></div>
  </div>
`;
export const PASS_PROMPT = 'わざと歩かせて、次の打者と勝負するか？';
export const PASS_DOCK = `
  <button class="tile-btn tile-wide cf-no" data-action="match-confirm-cancel"><span class="tile-char">やめる</span></button>
  <button class="tile-btn tile-wide is-cursor" data-action="match-tactic" data-tactic-id="${PASS.id}"><span class="tile-char">歩かせる</span></button>
`;
