// 軍医の孤島の画面。右の紙で手術の見返りを見くらべて1つ選び、受けたあとは同じ紙に結果が出る。決まりは clinic.js
import { statChangesOf, TREATMENTS } from './clinic.js';
import { TALK_VERSIONS } from './talk_versions.js';
import { renderStatusHeader } from './ui_hud.js';
import { renderStageHero } from './ui_event.js';

const FACES = { before: 'shock', success: 'kiai', fail: 'cry' };
const signed = (amount) => (amount > 0 ? `+${amount}` : `${amount}`);

// 成功か失敗で変わる数の文。危険な手術は、主人公が投手か野手かで上がる能力が違う
function effectText(hero, treatment, result) {
  const { points = 0, luck = 0, stamina = 0 } = treatment[result];
  const stats = treatment.isRisky ? statChangesOf(hero).map((change) => `${change.label}${signed(change[result])}`) : [];
  const rows = [stats, [points && `経験点${signed(points)}`, luck && `ツキ${signed(luck)}`, stamina && `体力${signed(stamina)}`]];
  return rows.map((row) => row.filter(Boolean).join('・')).filter(Boolean).join('<br>');
}

const renderMenu = (hero) => Object.values(TREATMENTS).map((treatment) => `
          <dt>${treatment.label}<b>${Math.round(treatment.chance * 100)}%</b></dt>
          <dd class="is-good">${effectText(hero, treatment, 'success')}</dd>
          <dd class="is-bad">${effectText(hero, treatment, 'fail')}</dd>`).join('');

const renderDoll = (index) => `<i class="cl-doll is-${index}" style="background-image:url('img/talk/doll.png?v=${TALK_VERSIONS.doll}')"></i>`;

const button = ({ label, sub, action, id = '', className = '' }, isCursor) => `
        <button class="tile-btn ${className} ${isCursor ? 'is-cursor' : ''}" data-action="${action}" ${id && `data-treatment="${id}"`}>
          <span class="tile-char">${label}</span>${sub ? `<span class="tile-sub">${sub}</span>` : ''}
        </button>`;

const CHOICES = [
  ...Object.entries(TREATMENTS).map(([id, { label, chance }]) => ({ label, sub: `成功${Math.round(chance * 100)}%`, action: 'clinic-operate', id, className: `tile-mission-${id}` })),
  { label: '断る', action: 'clinic-leave' },
];
const LEAVE = [{ label: '島を出る', action: 'clinic-leave', className: 'tile-wide' }];

export function renderClinicScreen(state, cursorIndex = 0) {
  const { id, isSuccess, logs = [] } = state.clinic ?? {};
  const face = !id ? FACES.before : isSuccess ? FACES.success : FACES.fail;
  const paper = id
    ? `<div class="result-log result-paper">${logs.map((line) => `<div>・${line}</div>`).join('')}</div>`
    : `<dl class="cl-paper">${renderMenu(state.team[0])}</dl>`;
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="game-stage stage-karakuri">
        ${renderDoll(1)}${renderStageHero(face)}${paper}
      </div>
      <div class="msg-bar"><div class="msg-inner">${state.message}</div></div>
      <div class="cmd-dock ${id ? '' : 'cmd-dock-6 cmd-dock-missions'}">${(id ? LEAVE : CHOICES).map((choice, index) => button(choice, index === cursorIndex)).join('')}</div>
    </section>
  `;
}
