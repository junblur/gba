// 軍医の孤島の画面。「手術承諾書」で見返りと痛手を見くらべて1つ選び、受けたあとは「手術記録」が出る。決まりは clinic.js
import { operate, TREATMENTS } from './clinic.js';
import { renderConsent } from './clinic_consent.js';
import { openClinicRecord, renderClinicRecord } from './clinic_record.js';
import { renderStatusHeader } from './ui_hud.js';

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
  const { id } = state.clinic ?? {};
  const stage = id ? renderClinicRecord({ label: TREATMENTS[id].label, ...state.clinic }, state.team.some((member) => member.id === 'hirata')) : renderConsent(state);
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      ${stage}
      <div class="msg-bar"><div class="msg-inner">${state.message}</div></div>
      <div class="cmd-dock ${id ? '' : 'cmd-dock-6 cmd-dock-missions'}">${(id ? LEAVE : CHOICES).map((choice, index) => button(choice, index === cursorIndex)).join('')}</div>
    </section>
  `;
}

// 手術を選んだとき。結果を先に決めて保存し、拇印と差し込みを見せてから、手術記録を出す
export function performSurgery(state, treatmentId, { save, render, inserts, sound }) {
  if (!state.clinic || state.clinic.id) return;
  operate(state, treatmentId);
  save();
  inserts.surgery(state.clinic.id, () => {
    render();
    openClinicRecord(document, state.clinic, sound);
  });
}
