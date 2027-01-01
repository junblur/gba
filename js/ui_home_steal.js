// 本盗（home_steal.js）のボタンと、使う前に確かめる欄。攻撃で、三塁に走者がいる（一塁にはいない）ときだけ出る
import { canHomeSteal, homeStealOdds, LOOK_LINES, lookOfPitcher } from './home_steal.js';
import { escapeText } from './ui_event.js';

const percent = (rate) => `${Math.round(rate * 100)}%`;
const signed = (rate) => `${rate > 0 ? '＋' : '−'}${percent(Math.abs(rate))}`;
export const isHomeStealAsked = (m) => m.confirm === 'homesteal' && canHomeSteal(m) && (m.tactics ?? []).length > 0;
export const renderHomeStealBar = (m) => (canHomeSteal(m)
  ? `<button type="button" class="hd-bar is-double is-home is-${lookOfPitcher(m)}" data-action="match-homesteal"><b>本盗</b><span>${LOOK_LINES[lookOfPitcher(m)]}</span></button>` : '');

export function renderHomeStealPanel(m, team, isLeftBatter) {
  const { rate, parts: [[legs, base], ...more], name } = homeStealOdds(m, team, isLeftBatter);
  return `
  <div class="cf-panel pk-panel hs-panel">
    <p>三塁の<b>${escapeText(name ?? '')}</b>が、投手が動いた瞬間に本塁へ走る。</p>
    <div class="cf-effect">成功の見こみは<strong>約${percent(rate)}</strong></div>
    <ul><li>${escapeText(legs)}<b>${percent(Math.max(0, base))}</b></li>${more.map(([text, change]) => `<li class="${change > 0 ? 'is-good' : 'is-bad'}">${escapeText(text)}<b>${signed(change)}</b></li>`).join('')}</ul>
    <p>使えるのは、1試合に1回。決まれば1点。刺されると1死になる。${m.outs === 2 ? '<b>2死なので、刺されると攻撃が終わる。</b>' : '<b>まだ2死ではない。打って返すほうが、確実かもしれない。</b>'}</p>
  </div>`;
}
export const HOME_STEAL_PROMPT = '三塁の走者を、本塁へ走らせるか？';
export const HOME_STEAL_DOCK = `
  <button class="tile-btn tile-wide cf-no" data-action="match-confirm-cancel"><span class="tile-char">やめる</span></button>
  <button class="tile-btn tile-wide is-cursor" data-action="match-confirm-use"><span class="tile-char">走れ！</span></button>
`;
