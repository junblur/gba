// 利き手を選ぶ欄（入隊のとき）と、主人公のフォームを変える画面
import { BATS, FORM_CHOICES, FORM_NOTES, formOf, handLabel, THROWS } from './player_forms.js';

const renderChips = (choices, current, attrs) => Object.entries(choices).map(([id, text]) =>
  `<button type="button" class="pos-chip ${id === current ? 'is-active' : ''}" ${attrs} data-value="${id}" aria-pressed="${id === current}">${text}</button>`).join('');

export function renderHandFields({ throws, bats }) {
  return `
    <div class="fm-hands">
      <div class="create-field"><div class="create-label">投げる手</div><div class="fm-chips">${renderChips(THROWS, throws, 'data-action="pick-hand" data-hand="throws"')}</div></div>
      <div class="create-field"><div class="create-label">打つ手</div><div class="fm-chips">${renderChips(BATS, bats, 'data-action="pick-hand" data-hand="bats"')}</div></div>
    </div>
  `;
}

const GROUPS = { pitchArm: '投げ方', stance: '足の構え', method: '打法' };
const PITCHER_GROUPS = ['pitchArm', 'stance', 'method'];
const FIELDER_GROUPS = ['stance', 'method'];
export const formGroupsOf = ({ pos }) => (pos === '投' ? PITCHER_GROUPS : FIELDER_GROUPS);

function renderGroup(member, key) {
  const current = formOf(member)[key];
  const { gloss } = FORM_CHOICES[key][current];
  const names = Object.fromEntries(Object.entries(FORM_CHOICES[key]).map(([id, { name }]) => [id, name.replace(/打法|投げ/, '')]));
  return `
    <div class="fm-group">
      <div class="create-label">${GROUPS[key]}${gloss ? `<small>${gloss}</small>` : ''}</div>
      <div class="fm-chips">${renderChips(names, current, `data-action="set-form" data-form="${key}"`)}</div>
      <p class="fm-note">${FORM_NOTES[key][current]}</p>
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
        ${formGroupsOf(member).filter((key) => (key === 'pitchArm') === (view === 'pitch')).map((key) => renderGroup(member, key)).join('')}
      </div>
      ${messageHtml}
      <div class="cmd-dock"><button class="tile-btn tile-wide is-cursor" data-action="close-forms"><span class="tile-char">これに決める</span></button></div>
    </section>
  `;
}
