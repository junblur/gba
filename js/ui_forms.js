// 主人公のフォームを、動きを見ながら選ぶ。入隊届の2枚目（動作検査）と、入隊したあとの「フォーム」の画面で、同じ部品を使う
import { growthNames } from './form_growth.js';
import { FORM_CHOICES, FORM_NOTES, FORM_TRAITS, formOf, handLabel } from './player_forms.js';

// 選ぶ欄。gloss は、いまの野球の言葉
const TABS = {
  pitchLegend: { name: '伝説ノ型', gloss: '1つ選ぶと、全部そろう' }, batLegend: { name: '伝説ノ型', gloss: '1つ選ぶと、全部そろう' },
  setup: { name: '構え', gloss: '始め方' }, kick: { name: '足の上げ方', gloss: 'キック' }, pitchArm: { name: '投げ方', gloss: '腕の角度' }, pitchRoutine: { name: '所作', gloss: 'ルーティン' },
  stance: { name: '足の構え', gloss: 'スタンス' }, hold: { name: '手の構え', gloss: 'バットの位置' }, method: { name: '打ち方', gloss: '足の使い方' },
  swingPath: { name: '軌道', gloss: 'スイング' }, follow: { name: '振り抜き', gloss: 'フォロースルー' }, batRoutine: { name: '所作', gloss: 'ルーティン' },
};
const VIEWS = { pitch: ['pitchLegend', 'setup', 'kick', 'pitchArm', 'pitchRoutine'], bat: ['batLegend', 'stance', 'hold', 'method', 'swingPath', 'follow', 'batRoutine'] };
const LEGENDS = ['pitchLegend', 'batLegend'];
const SHOWS_GLOSS = [...LEGENDS, 'stance', 'swingPath', 'pitchArm'];

const nameOf = (key, id) => FORM_CHOICES[key][id].name.replace(/打法$|投げ$/, '');
export const firstTab = (view) => VIEWS[view][0];
export const isTabOf = (view, key) => VIEWS[view].includes(key);

// おまかせ。その画面で選ぶものを、全部くじで決める。伝説ノ型は、自分で選ぶ
export const randomForms = (view, random = Math.random) => Object.fromEntries(VIEWS[view].map((key) => {
  const ids = LEGENDS.includes(key) ? ['none'] : Object.keys(FORM_CHOICES[key]);
  return [key, ids[Math.floor(random() * ids.length)]];
}));

function renderGrowth(key, form) {
  const { easy, hard } = growthNames(key, form);
  const row = (mark, text, names) => (names.length ? `<span><i class="upgrade-mark is-${mark}">${text}</i>${names.join('・')}</span>` : '');
  return easy.length || hard.length ? `<p class="fm-growth">${row('easy', '上げやすい', easy)}${row('hard', '上げにくい', hard)}</p>` : '';
}

// 得意は青、苦手は赤。強さの変わらないものは、そう書く
function renderNote(key, form) {
  if (LEGENDS.includes(key)) {
    const { text, good, bad } = FORM_CHOICES[key][form];
    return `<p class="dr-note">${text ? `<span>${text}</span><b>得意：${good}</b> <i>苦手：${bad}</i><small>${key === 'batLegend' ? '振り抜きと所作' : '所作'}は、型のまま変えられる</small>` : '自分で組み合わせる<small>下の欄で、1つずつ選ぶ</small>'}</p>`;
  }
  if (!FORM_TRAITS[key] || (key === 'setup' && !FORM_TRAITS[key][form])) return `<p class="dr-note">${FORM_NOTES[key][form]}<small>見た目だけ。強さは同じ</small></p>`;
  const trait = FORM_TRAITS[key][form];
  return `<p class="dr-note">${trait ? `<b>得意：${trait.good}</b> <i>苦手：${trait.bad}</i>` : 'かたよりなし'}</p>`;
}

// 動く見本・欄・選べる形。view は pitch か bat、tab は開いている欄
export function renderDrill(member, view, tab) {
  const form = formOf(member);
  const tabs = VIEWS[view].map((key) => `<button type="button" class="dr-tab${key === tab ? ' is-open' : ''}${LEGENDS.includes(key) ? ' is-legend' : ''}" data-action="form-tab" data-form="${key}" aria-pressed="${key === tab}">${TABS[key].name}<small>${TABS[key].gloss}</small><b>${nameOf(key, form[key])}</b></button>`).join('');
  const choices = Object.entries(FORM_CHOICES[tab]).map(([id, { gloss }]) => `<button type="button" class="en-choice en-wide${id === form[tab] ? ' is-chosen' : ''}" data-action="set-form" data-form="${tab}" data-value="${id}" aria-pressed="${id === form[tab]}">${nameOf(tab, id)}${SHOWS_GLOSS.includes(tab) && gloss ? `<small>${gloss}</small>` : ''}</button>`).join('');
  return `
    <div class="fm-preview dr-stage" data-view="${view}"><canvas role="img" aria-label="フォームの見本"></canvas><span class="dr-name">${handLabel(member)}</span></div>
    <div class="dr-tabs is-${view}">${tabs}</div>
    <div class="dr-choices${tab.endsWith('Routine') ? ' is-many' : ''}" role="group" aria-label="${TABS[tab].name}">${choices}</div>
    ${renderNote(tab, form[tab])}
    ${renderGrowth(tab, form[tab])}`;
}

// 入隊したあとに、フォームを変える画面
export function renderFormScreen(member, view, headerHtml, messageHtml, tab = firstTab(view)) {
  const sides = member.pos === '投'
    ? `<div class="dr-sides">${Object.entries({ pitch: '投げる', bat: '打つ' }).map(([id, text]) => `<button type="button" class="pos-chip ${id === view ? 'is-active' : ''}" data-action="form-view" data-value="${id}" aria-pressed="${id === view}">${text}</button>`).join('')}</div>`
    : '';
  return `
    <section class="game-screen">
      ${headerHtml}
      <div class="dr-panel">${sides}${renderDrill(member, view, isTabOf(view, tab) ? tab : firstTab(view))}</div>
      ${messageHtml}
      <div class="cmd-dock"><button class="tile-btn tile-wide is-cursor" data-action="close-forms"><span class="tile-char">これに決める</span></button></div>
    </section>
  `;
}
