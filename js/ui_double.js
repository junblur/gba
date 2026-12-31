// 重盗（double_steal.js）のボタンと、使う前に確かめる欄。攻撃で、走者が一塁と三塁にいるときだけ出る
import { canDouble, doubleOdds } from './double_steal.js';
import { getRunnerNames } from './runners.js';
import { escapeText } from './ui_event.js';

const percent = (rate) => `約${Math.round(rate * 100)}%`;
export const isDoubleAsked = (m) => m.confirm === 'double' && canDouble(m) && (m.tactics ?? []).length > 0;
export const renderDoubleBar = (m) => (canDouble(m)
  ? '<button type="button" class="hd-bar is-double" data-action="match-double"><b>重盗</b><span>一塁と三塁の走者が、同時に走る</span></button>' : '');

export function renderDoublePanel(m, team) {
  const [first, , third] = getRunnerNames(m).map((name) => escapeText(name ?? ''));
  const { run, out } = doubleOdds(m, team);
  return `
  <div class="cf-panel pk-panel">
    <p><b>${first}</b>が二塁へ走る。捕手が投げたら、三塁の<b>${third}</b>が本塁を突く。</p>
    <div class="cf-effect">1点入る見こみは<strong>${percent(run)}</strong>。足の速い走者ほど決まりやすい</div>
    <p>走者を失う見こみは${percent(out)}。まれに<b>2人とも刺される</b>。捕手が投げなければ、二・三塁になる。${m.outs === 2 ? '<b>2死なので、二塁で刺されると点は入らない。</b>' : ''}</p>
  </div>`;
}
export const DOUBLE_PROMPT = '一塁と三塁の走者を、同時に走らせるか？';
export const DOUBLE_DOCK = `
  <button class="tile-btn tile-wide cf-no" data-action="match-confirm-cancel"><span class="tile-char">やめる</span></button>
  <button class="tile-btn tile-wide is-cursor" data-action="match-confirm-use"><span class="tile-char">走らせる</span></button>
`;
