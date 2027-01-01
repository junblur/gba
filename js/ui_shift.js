// 試合画面の、守備シフトの図と、シフト選び・バントの方向選び
import { pitchTypeOf, rivalPitches } from './pitch_types.js';
import { seenShift } from './tactic_quirks.js';
import { movesOf, SPOTS } from './field_positions.js';
import { battingLabel, isLeftBatter, pitchingLabel } from './player_forms.js';
import { aimBonus, BUNTS, rateAim, shiftName, SHIFTS, SIDES, suggestShifts } from './shift.js';
import { legendInUse } from './rival_legends.js';
import { enemyBatterOf, enemyPitcherOf } from './rivals.js';
import { SHIFT_GLOSS, SIDE_GLOSS } from './words.js';

const gloss = (word) => (word ? `<i class="gloss">${word}</i>` : '');
const HOME = [56, 87];
const AIM_ENDS = { third: [32, 70], push: [45, 62], first: [80, 70] };
const AIM_LABELS = { good: 'ねらい目！', even: 'ふつう', bad: '危ない' };
// attack は相手が敷いたとき、defend は自分で選ぶときの説明
const NOTES = {
  normal: { attack: 'かたよりなし。', defend: 'かたよりのない守り。' },
  bunt: { attack: '一・三塁手が前。打てば安打が出やすい！', defend: '軽打に強い。打たれると安打になりやすい。' },
  third: { attack: '三塁手が前。1塁側があいた。', defend: '3塁側の軽打に強い。' },
  first: { attack: '一塁手が前。3塁側があいた。', defend: '1塁側の軽打に強い。' },
  dp: { attack: '併殺ねらい。転がすと危ない！', defend: '走者1塁で併殺を取りやすい。' },
  pull: { attack: '引っ張りを警戒。流し打ちがねらい目！', defend: '引っ張りや強打に強い。ほかの打者には弱い。' },
  shallow: { attack: '外野が浅い。強振で頭を越せ！', defend: '巧打の、手前に落ちる安打を防ぐ。長打には弱い。' },
  deep: { attack: '外野が深い。巧打で前に落とせ！', defend: '二塁打を防ぐ。前に落ちる安打は増える。' },
  in: { attack: '1点もやらない守り。安打が出やすい！', defend: '3塁からの1点を防ぐ。安打と長打は増える。' },
  five: { attack: '外野が2人だけ。強振で外野へ！', defend: 'ゴロに強く1点を防ぐ。外野へ飛ぶと長打。' },
};

function renderField(shiftId, side, isOwn, isLeft) {
  const moves = movesOf(shiftId, isLeft);
  const players = Object.entries({ ...SPOTS, ...moves }).map(([name, [x, y]]) =>
    `<circle cx="${x}" cy="${y}" r="7" class="${moves[name] ? 'is-moved' : ''}"/><text x="${x}" y="${y + 3.2}">${name}</text>`).join('');
  const [x, y] = AIM_ENDS[side] ?? HOME;
  const aim = side ? `<path class="sh-aim" d="M${HOME.join(' ')}L${x} ${y}"/><circle class="sh-ball" cx="${x}" cy="${y}" r="3.5"/>` : '';
  return `
    <svg class="sh-field ${isOwn ? 'is-own' : ''}" viewBox="0 -7 112 100" role="img" aria-label="${SHIFTS[shiftId].name}">
      <path class="sh-grass" d="M56 91L2 40Q56 -50 110 40Z"/><path class="sh-dirt" d="M56 88L30 62L56 36L82 62Z"/>${players}${aim}
    </svg>
  `;
}

// 相手投手の持ち球。数字は球のレベルで、金色は決め球（特別な球）。継投で投手が代わると、その投手の球になる
export const pitchesOf = (m, pitcher) => (m.isGuest ? pitcher : rivalPitches(m.enemyTeam, m.enemyRelief))?.breakingBalls ?? []; // 相手投手の変化球
function renderArsenal(m, pitcher) {
  const { speedKmh, breakingBalls = [] } = m.isGuest ? pitcher : rivalPitches(m.enemyTeam, m.enemyRelief);
  const balls = [...breakingBalls].sort((a, b) => b.lv - a.lv).map(({ name, lv }) => {
    const { name: word, gloss: plain, isSpecial } = pitchTypeOf(name);
    return `<em class="${isSpecial ? 'is-special' : ''}">${word}${gloss(plain)}<b>${lv}</b></em>`;
  });
  return `<div class="sh-balls" aria-label="相手投手の持ち球"><em>直球${speedKmh ? `<b>${speedKmh}粁</b>` : ''}</em>${balls.join('')}</div>`;
}

// 敵が伝説ノ型を使っているあいだ、得意と苦手を出す
const renderLegend = (rival) => {
  const legend = legendInUse(rival);
  return legend ? `<span class="sh-legend"><b>${legend.name}ノ型</b><em>得意：${legend.good}</em> <i>苦手：${legend.bad}</i></span>` : '';
};

// own は、画面に出ている自軍の隊員（攻撃中は打者、守備中は投手）
export function renderShiftPanel(m, own) {
  if (m.half === 'top') {
    const shiftId = seenShift(m);
    const pitcher = enemyPitcherOf(m);
    const isLeft = isLeftBatter(own, pitcher);
    return `
      <div class="sh-panel">
        ${renderField(shiftId, m.aim?.side, false, isLeft)}
        <div class="sh-text"><span>投手は<strong>${pitchingLabel(pitcher)}投げ</strong></span>${renderLegend(pitcher)}<b>${shiftName(shiftId, isLeft)}${gloss(SHIFT_GLOSS[shiftId])}</b><small>${NOTES[shiftId].attack}</small>${renderArsenal(m, pitcher)}</div>
      </div>
    `;
  }
  const shiftId = m.ownShift ?? 'normal';
  const batter = enemyBatterOf(m);
  const isLeft = isLeftBatter(batter, own);
  return `
    <div class="sh-panel">
      ${renderField(shiftId, null, true, isLeft)}
      <div class="sh-text">
        <span>${batter.spot}番 <strong>${batter.name}</strong>（${batter.typeName}）</span>
        <span class="sh-form">${isLeft ? '左' : '右'}打ち${legendInUse(batter) ? '' : `・${battingLabel(batter)}`}</span>
        ${renderLegend(batter)}
        ${m.enemyPlan?.hasSign ? '<span class="is-alert">打棒を短く持った…！</span>' : ''}
        ${m.enemyPlan?.hasWaitSign ? '<span class="is-alert">打者が、じっくり見ている… 三振が有利</span>' : ''}
        ${m.enemyPlan?.hasRunSign ? '<span class="is-alert">走者が離塁！ 外角が有利</span>' : ''}
        <b>${shiftName(shiftId, isLeft)}${gloss(SHIFT_GLOSS[shiftId])}</b><small>${NOTES[shiftId].defend}</small>
      </div>
      <button type="button" class="sh-change" data-action="match-shift-open" aria-expanded="${Boolean(m.isChoosingShift)}">${m.isChoosingShift ? '決定' : '布陣<br>変更'}</button>
    </div>
  `;
}

// 10種類のシフト。★は場面に合いそうなもの
export function renderShiftCards(m, bases) {
  const batter = enemyBatterOf(m);
  const isClose = m.inningNum >= 7 && Math.abs(m.score.team - m.score.enemy) <= 1;
  const suggested = suggestShifts({ bases, outs: m.outs, isClose, inningNum: m.inningNum, batter, hasSign: m.enemyPlan?.hasSign });
  const current = m.ownShift ?? 'normal';
  return `<div class="sh-shifts">${Object.entries(SHIFTS).map(([id, { short }]) =>
    `<button type="button" class="sh-choice ${id === current ? 'is-active' : ''}" data-action="match-shift" data-shift="${id}" aria-pressed="${id === current}">${suggested.includes(id) ? '<i>★</i>' : ''}${short}</button>`).join('')}</div>`;
}

export function renderAimCards(m, bases) {
  const { tacticId, side } = m.aim;
  const cards = SIDES.map(({ id, name }) => {
    const rating = rateAim(aimBonus(seenShift(m), id, tacticId, bases));
    return `<button type="button" class="sh-side ${id === side ? 'is-active' : ''}" data-action="match-aim" data-side="${id}" aria-pressed="${id === side}">${name}${gloss(SIDE_GLOSS[id])}<em class="is-${rating}">${AIM_LABELS[rating]}</em></button>`;
  }).join('');
  return `<div class="sh-sides">${cards}<button type="button" class="sh-back" data-action="match-aim-cancel">戻る</button></div>`;
}

export const SHIFT_PROMPT = '布陣を選べ。★は場面に合いそうな守り。';
export const aimPrompt = ({ aim }) => `${BUNTS[aim.tacticId]}：どこへ転がす？`;
export const aimConfirm = ({ aim }) => (aim.side === 'push' ? '押し出して転がす' : `${SIDES.find(({ id }) => id === aim.side).name}へ転がす`);
