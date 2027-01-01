// 山張り（sit_on.js）の帯。打つ番は待つ球を選び、守る番は敵の待っている球を見せる。どちらにも、いまの投手が投げた球の数を出す
import { seenBalls, SIT_KINDS } from './sit_on.js';

const CHOICES = [['', 'なし'], ...Object.entries(SIT_KINDS)];
const renderSeen = ({ fast, bend }) => `<span class="st-seen">${fast + bend > 0 ? `<b>直球${fast}</b><b>変化球${bend}</b>` : 'まだ、球を見ていない'}</span>`;

// pitcher は、いまマウンドにいる投手。balls は持ち球で、変化球がない投手なら出さない
export function renderSitBar(m, pitcher, balls) {
  if (!balls?.length) return '';
  const seen = renderSeen(seenBalls(m, pitcher?.name));
  if (m.half === 'top') return `<div class="st-bar"><strong>山張り</strong>${CHOICES.map(([id, label]) => `<button type="button" data-action="match-sit" data-sit="${id}" aria-pressed="${(m.sit ?? '') === id}">${label}</button>`).join('')}${seen}</div>`;
  const tip = { fast: '緩急重視で裏をかけ', bend: '内角攻めで裏をかけ' }[m.foeSit];
  return m.foeSit ? `<div class="st-bar is-foe"><strong>${SIT_KINDS[m.foeSit]}を待っている！</strong><em>${tip}</em>${seen}</div>` : '';
}
