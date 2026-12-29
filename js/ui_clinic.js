// 軍医の孤島の画面。「手術承諾書」で見返りと痛手を見くらべて1つ選び、確かめてから決める。受けたあとは「手術記録」が出る。決まりは clinic.js
import { CLINIC_GAP_WEEKS, operate, TREATMENTS } from './clinic.js';
import { renderConsent } from './clinic_consent.js';
import { openClinicRecord, renderClinicRecord } from './clinic_record.js';
import { renderStatusHeader } from './ui_hud.js';

const button = ({ label, sub, action, id = '', className = '' }, isCursor) => `
        <button class="tile-btn ${className} ${isCursor ? 'is-cursor' : ''}" data-action="${action}" ${id && `data-treatment="${id}"`}>
          <span class="tile-char">${label}</span>${sub ? `<span class="tile-sub">${sub}</span>` : ''}
        </button>`;

// 選んだあとに、もう一度確かめる。state.clinic.asking は、確かめている手術（断るときは LEAVING）
const LEAVING = 'leave';
const percentOf = ({ chance }) => `${Math.round(chance * 100)}%`;
export function askClinic(state, id) {
  if (!state.clinic || state.clinic.id) return;
  state.clinic.asking = id === LEAVING || Object.hasOwn(TREATMENTS, id) ? id : null;
}
export const askTextOf = (id) => (id === LEAVING
  ? `手術を断って、島を出る。${CLINIC_GAP_WEEKS}週は、ここへ来られない。本当によいか？`
  : `「${TREATMENTS[id].label}」の手術（成功${percentOf(TREATMENTS[id])}）を受ける。${TREATMENTS[id].isRisky ? '何が起きるか、分からないぞ。' : ''}本当によいか？`);
const answersFor = (id) => [
  { label: '考え直す', action: 'clinic-ask', className: 'cf-no' },
  id === LEAVING ? { label: '島を出る', action: 'clinic-leave' } : { label: '受ける', action: 'clinic-operate', id, className: `tile-mission-${id}` },
];

const CHOICES = [
  ...Object.entries(TREATMENTS).map(([id, treatment]) => ({ label: treatment.label, sub: `成功${percentOf(treatment)}`, action: 'clinic-ask', id, className: `tile-mission-${id}` })),
  { label: '断る', action: 'clinic-ask', id: LEAVING },
];
const LEAVE = [{ label: '島を出る', action: 'clinic-leave', className: 'tile-wide' }];

export function renderClinicScreen(state, cursorIndex = 0) {
  const { id, asking } = state.clinic ?? {};
  const choices = id ? LEAVE : asking ? answersFor(asking) : CHOICES;
  const stage = id ? renderClinicRecord({ label: TREATMENTS[id].label, ...state.clinic }, state.team.some((member) => member.id === 'hirata')) : renderConsent(state, asking);
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      ${stage}
      <div class="msg-bar"><div class="msg-inner">${!id && asking ? askTextOf(asking) : state.message}</div></div>
      <div class="cmd-dock ${id ? '' : 'cmd-dock-6 cmd-dock-missions'}">${choices.map((choice, index) => button(choice, index === cursorIndex)).join('')}</div>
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
