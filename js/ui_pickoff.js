// 牽制（pickoff.js）のボタンと、使う前に確かめる欄。走る気があるかは分からないので、気配だけを見せる
import { escapeText } from './ui_event.js';
import { canPickoff, PICKOFF, targetOf, triesLeft } from './pickoff.js';
import { getRunnerNames } from './runners.js';

const BASES = ['一塁', '二塁', '三塁'];
export const isPickoffAsked = (m) => m.confirm === 'pickoff' && canPickoff(m) && (m.tactics ?? []).length > 0;
export const renderPickoffBar = (m) => (canPickoff(m)
  ? `<button type="button" class="hd-bar is-pick" data-action="match-pickoff"><b>牽制</b><span>${BASES[targetOf(m)]}の走者を刺す（あと${triesLeft(m)}回）</span></button>` : '');

export function renderPickoffPanel(m) {
  const base = targetOf(m);
  const name = escapeText(getRunnerNames(m)[base] ?? '走者');
  return `
  <div class="cf-panel pk-panel">
    <p>${BASES[base]}の<b>${name}</b>をねらう。${m.enemyPlan?.hasRunSign ? '<b>大きく離塁している！</b>' : '今は、走る気配はない。'}</p>
    <div class="cf-effect">走る気の走者ほど<strong>刺しやすい</strong>。戻られても、走る気をくじくことがある</div>
    <p>球が逸れると、走者が進む（約${Math.round(PICKOFF.wild * 100)}%。制球が悪いほど多い）。投手も少し疲れる。</p>
  </div>`;
}
export const PICKOFF_PROMPT = '走者のいる塁へ、牽制球を投げるか？';
export const PICKOFF_DOCK = `
  <button class="tile-btn tile-wide cf-no" data-action="match-confirm-cancel"><span class="tile-char">やめる</span></button>
  <button class="tile-btn tile-wide is-cursor" data-action="match-confirm-use"><span class="tile-char">牽制する</span></button>
`;
