// 軍医の孤島の画面。右の紙で手術の見返りを見くらべて1つ選び、受けたあとは同じ紙に結果が出る。決まりは clinic.js
import { statChangesOf, TREATMENTS } from './clinic.js';
import { TALK_VERSIONS } from './talk_versions.js';
import { renderStatusHeader } from './ui_hud.js';
import { renderStageHero } from './ui_event.js';

const DOCTOR = 'karakuri';
const signed = (amount) => (amount > 0 ? `+${amount}` : `${amount}`);

// 成功か失敗で変わる数の文。危険な手術の能力は、打つ力と投げる力で行を分ける
function effectText(hero, treatment, result) {
  const { points = 0, luck = 0, stamina = 0 } = treatment[result];
  const stats = treatment.isRisky ? statChangesOf(hero, result).map((changes) => changes.map((change) => `${change.label}${signed(change[result])}`)) : [];
  const rows = [...stats, [points && `経験点${signed(points)}`, luck && `ツキ${signed(luck)}`, stamina && `体力${signed(stamina)}`]];
  return rows.map((row) => row.filter(Boolean).join('・')).filter(Boolean).join('<br>');
}

// 短い文どうしなら、成功と失敗を1行に並べる（二刀流では、危険な手術の行が増えるため）
const SHORT_TEXT = 8;
function renderTreatment(hero, treatment) {
  const [good, bad] = ['success', 'fail'].map((result) => effectText(hero, treatment, result));
  const short = Math.max(good.length, bad.length) <= SHORT_TEXT ? 'is-short' : '';
  return `
          <dt>${treatment.label}<b>${Math.round(treatment.chance * 100)}%</b></dt>
          <dd class="is-good ${short}">${good}</dd>
          <dd class="is-bad ${short}">${bad}</dd>`;
}

const renderMenu = (hero) => Object.values(TREATMENTS).map((treatment) => renderTreatment(hero, treatment)).join('');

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
  const figure = id ? renderStageHero(isSuccess ? 'kiai' : 'cry') : renderStageHero('smirk', DOCTOR); // 選ぶ間は博士、受けたあとは主人公
  const paper = id
    ? `<div class="result-log result-paper">${logs.map((line) => `<div>・${line}</div>`).join('')}</div>`
    : `<dl class="cl-paper">${renderMenu(state.team[0])}</dl>`;
  return `
    <section class="game-screen">
      ${renderStatusHeader(state)}
      <div class="game-stage stage-karakuri">
        ${renderDoll(1)}${figure}${paper}
      </div>
      <div class="msg-bar"><div class="msg-inner">${state.message}</div></div>
      <div class="cmd-dock ${id ? '' : 'cmd-dock-6 cmd-dock-missions'}">${(id ? LEAVE : CHOICES).map((choice, index) => button(choice, index === cursorIndex)).join('')}</div>
    </section>
  `;
}
