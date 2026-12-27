// 手術のあとの「手術記録」。戦功賞（ui_reward.js）と同じ、机に置いた紙に、変わった数と覚えた能力が1行ずつ出て、最後に判が押される
import { ABILITY_DEFS } from './abilities.js';
import { toRank } from './flow.js';
import { renderAbilityBadge, renderAbilityIcon, renderRankMark } from './ui_ability.js';
import { renderStageHero } from './ui_event.js';

const ROW_GAP_MS = 130;
const FIRST_ROW_MS = 250;
const SEAL_HIT_MS = 450; // 判の音の中で、当たる時刻（tools/sound/stamp.py の HIT_AT）
const signed = (amount) => (amount > 0 ? `+${amount}` : `${amount}`);

// 帯が終わって紙が出たときだけ、行を順に出して判を押す。sound が鳴り始める時刻は、行の数で決まる
export const sealDelayMs = ({ changes = [], learnt = [], role }) => FIRST_ROW_MS + (changes.length + learnt.length + (role ? 1 : 0)) * ROW_GAP_MS;

const renderRank = (rank, className = '') => `<span class="rank-badge rank-${rank} ${className}">${rank}</span>`;

// 段階のある能力は、数の横に、前とあとの文字を付ける。文字が変わったときは、あとのほうを目立たせる
function renderChange({ label, before, after, hasRank }) {
  const isUp = after > before;
  const [from, to] = [before, after].map(toRank);
  const [rankFrom, rankTo] = hasRank ? [renderRank(from), renderRank(to, from === to ? '' : 'is-changed')] : ['<u></u>', '<u></u>'];
  return { className: isUp ? 'is-up' : 'is-down', html: `<span>${label}</span><i>${rankFrom}<s>${before}</s><em>→</em>${rankTo}<s>${after}</s></i><b>${signed(after - before)}</b>` };
}

function renderLearnt(id) {
  const ability = ABILITY_DEFS[id];
  return { className: `is-ability ${ability.rank === 'kou' ? 'is-kou' : ''}`, html: `${renderAbilityIcon(ability)}<span>${renderRankMark(ability)}${renderAbilityBadge(ability)}<small>${ability.desc}</small></span>` };
}

// 危険な手術に初めて成功したときに付く守備位置
const renderRole = ({ subPos, desc }) => ({
  className: 'is-ability is-role',
  html: `<q>${subPos[0]}</q><span>守備位置${subPos.map((pos) => `「${pos}」`).join('')}を習得<small>${desc}</small></span>`,
});

// hasHirata は、平田が隊にいるとき。主人公の隣で、成功なら跳ねて喜び、失敗ならもらい泣きする
export function renderClinicRecord({ label, isSuccess, changes = [], learnt = [], role, logs = [] }, hasHirata = false) {
  const rows = [
    ...changes.map(renderChange),
    ...learnt.map(renderLearnt),
    ...(role ? [renderRole(role)] : []),
  ];
  const old = changes.length ? [] : logs.map((line) => ({ className: 'is-old', html: `<span>${line}</span>` })); // 前のセーブには、文しか残っていない
  const list = [...rows, ...old].map(({ className, html }, i) => `<li class="${className}" style="animation-delay:${FIRST_ROW_MS + i * ROW_GAP_MS}ms">${html}</li>`).join('');
  const seal = isSuccess ? ['is-success', '成功'] : ['is-failure', '失敗'];
  return `
      <div class="rw-stage cr-stage ${isSuccess ? 'is-good' : 'is-bad'}" style="--seal:${sealDelayMs({ changes, learnt, role }) + SEAL_HIT_MS - 200}ms">
        <div class="rw-paper cr-paper is-${isSuccess ? 'win' : 'lose'}">
          <h2>手術記録</h2>
          <p class="cr-line">${label}な手術<span>執刀　Dr.カラクリ</span></p>
          <ul>${list}</ul>
          <strong class="rs-seal ${seal[0]}">${seal[1]}</strong>
        </div>
        ${renderStageHero(isSuccess ? 'smirk' : 'cry')}${hasHirata ? renderStageHero(isSuccess ? 'kiai' : 'cry', 'hirata') : ''}
      </div>`;
}

// 差し込みのあとに紙が出たとき、行と判を動かして、判の音を鳴らす。先に島を出たら、音は鳴らさない
export function openClinicRecord(root, clinic, sound) {
  root.querySelector('.cr-stage')?.classList.add('is-opening');
  setTimeout(() => {
    if (root.querySelector('.cr-stage')) sound.playBugle(clinic.isSuccess ? 'success' : 'failure');
  }, sealDelayMs(clinic));
}
