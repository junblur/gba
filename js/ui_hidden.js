// 隠し球（hidden_ball.js）のボタンと、使う前に確かめる欄。走者にすきがあるときだけ出る
import { canHide, HIDDEN, hiddenRate, hiddenTarget, reasonOf } from './hidden_ball.js';
import { getRunnerNames } from './runners.js';
import { escapeText } from './ui_event.js';

const BASES = ['一塁', '二塁', '三塁'];
export const isHiddenAsked = (m) => m.confirm === 'hidden' && canHide(m) && (m.tactics ?? []).length > 0;
export const renderHiddenBar = (m) => (canHide(m)
  ? '<button type="button" class="hd-bar is-hide" data-action="match-hidden"><b>隠し球</b><span>走者にすきがある！（1試合に1回）</span></button>' : '');

export function renderHiddenPanel(m) {
  const base = hiddenTarget(m);
  return `
  <div class="cf-panel pk-panel">
    <p>${BASES[base]}の<b>${escapeText(getRunnerNames(m)[base] ?? '走者')}</b>をだます。${reasonOf(m)}。</p>
    <div class="cf-effect">刺せる見こみは<strong>約${Math.round(hiddenRate(m) * 100)}%</strong>。1試合に1回だけ</div>
    <p>見破られると、<b>敵の次の${HIDDEN.batters}人の巧打+${HIDDEN.cheer}</b>。投手が投手板を踏むと反則投球（ボーク）になり、走者が進む。</p>
  </div>`;
}
export const HIDDEN_PROMPT = '返球したふりをして、球を隠すか？';
export const HIDDEN_DOCK = `
  <button class="tile-btn tile-wide cf-no" data-action="match-confirm-cancel"><span class="tile-char">やめる</span></button>
  <button class="tile-btn tile-wide is-cursor" data-action="match-confirm-use"><span class="tile-char">隠す</span></button>
`;
