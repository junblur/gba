// 主人公のフォームを変える画面
import { growthNames } from './form_growth.js';
import { FORM_CHOICES, FORM_NOTES, formOf, handLabel } from './player_forms.js';

const renderChips = (choices, current, attrs) => Object.entries(choices).map(([id, text]) =>
  `<button type="button" class="pos-chip ${id === current ? 'is-active' : ''}" ${attrs} data-value="${id}" aria-pressed="${id === current}">${text}</button>`).join('');

const GROUPS = { pitchArm: '投げ方', pitchRoutine: '投げる前の所作', stance: '足の構え', method: '打法', batRoutine: '打席での所作' };
const PITCH_KEYS = ['pitchArm', 'pitchRoutine'];
const ROUTINE_LABEL = '見た目だけ。強さは変わらない'; // 所作の見出しに添える
const PITCHER_GROUPS = [...PITCH_KEYS, 'stance', 'method', 'batRoutine'];
const FIELDER_GROUPS = ['stance', 'method', 'batRoutine'];
export const formGroupsOf = ({ pos }) => (pos === '投' ? PITCHER_GROUPS : FIELDER_GROUPS);

function renderGrowth(key, form) {
  const { easy, hard } = growthNames(key, form);
  if (!easy.length && !hard.length) return '';
  const row = (mark, text, names) => (names.length ? `<span><i class="upgrade-mark is-${mark}">${text}</i>${names.join('・')}</span>` : '');
  return `<p class="fm-growth">${row('easy', '上げやすい', easy)}${row('hard', '上げにくい', hard)}</p>`;
}

function renderGroup(member, key) {
  const current = formOf(member)[key];
  const isRoutine = key.endsWith('Routine');
  const gloss = isRoutine ? ROUTINE_LABEL : FORM_CHOICES[key][current].gloss;
  const names = Object.fromEntries(Object.entries(FORM_CHOICES[key]).map(([id, { name }]) => [id, name.replace(/打法|投げ/, '')]));
  return `
    <div class="fm-group">
      <div class="create-label">${GROUPS[key]}${gloss ? `<small>${gloss}</small>` : ''}</div>
      <div class="fm-chips ${isRoutine ? 'is-routine' : ''}">${renderChips(names, current, `data-action="set-form" data-form="${key}"`)}</div>
      <p class="fm-note">${FORM_NOTES[key][current]}</p>
      ${renderGrowth(key, current)}
    </div>
  `;
}

// view は、見本に出す動き（pitch か bat）
export function renderFormScreen(member, view, headerHtml, messageHtml) {
  const tabs = member.pos === '投'
    ? `<div class="fm-tabs">${renderChips({ pitch: '投げる', bat: '打つ' }, view, 'data-action="form-view"')}</div>`
    : '';
  return `
    <section class="game-screen">
      ${headerHtml}
      <div class="fm-panel">
        <div class="fm-stage"><div class="fm-preview" data-view="${view}"><canvas role="img" aria-label="フォームの見本"></canvas></div><b>${member.name}　${handLabel(member)}</b>${tabs}</div>
        ${formGroupsOf(member).filter((key) => PITCH_KEYS.includes(key) === (view === 'pitch')).map((key) => renderGroup(member, key)).join('')}
      </div>
      ${messageHtml}
      <div class="cmd-dock"><button class="tile-btn tile-wide is-cursor" data-action="close-forms"><span class="tile-char">これに決める</span></button></div>
    </section>
  `;
}
