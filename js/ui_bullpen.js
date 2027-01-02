// 肩慣ラシの様子を、試合の画面に出す帯。味方の準備・敵の準備・登板したばかりの投手の仕上がり。決まりは bullpen.js
import { armEdge, armLeft, PIPS, warmName, warmStateOf } from './bullpen.js';
import { riseEdge } from './ash_rise.js';
import { escapeText } from './ui_event.js';

const pips = (count) => `<i class="bp-pips" aria-hidden="true">${Array.from({ length: PIPS }, (_, i) => `<u class="${i < count ? 'is-on' : ''}"></u>`).join('')}</i>`;
export const warmLine = (warm) => `<b>${escapeText(warm.name)}</b>${pips(warm.count)}<em class="is-${warmStateOf(warm.count)}">${warmName(warm)}</em>`;

export function renderWarmBar(m) {
  if (m.done) return '';
  const isAttack = m.half === 'top';
  const left = armLeft(m);
  const { label } = armEdge(m);
  const lines = [
    m.warm && `<p class="bp-bar"><span>肩慣ラシ</span>${warmLine(m.warm)}</p>`,
    isAttack && m.foeWarm && `<p class="bp-bar is-foe"><span>敵の肩慣ラシ</span>${warmLine(m.foeWarm)}${warmStateOf(m.foeWarm.count) === 'cold' || warmStateOf(m.foeWarm.count) === 'half' ? '<small>仕上がる前に攻めろ</small>' : ''}</p>`,
    riseEdge(m).label && `<p class="bp-bar is-risen${m.riseScene ? ' is-waiting' : ''}"><span>${escapeText(m.risen)}</span><b>${riseEdge(m).label}</b><small>球は速いが、荒れている</small></p>`,
    left > 0 && `<p class="bp-bar ${isAttack === (label === '肩、万全') ? 'is-bad' : 'is-good'}"><span>${isAttack ? '敵投手' : '投手'}</span><b>${label}</b><small>あと${left}人</small></p>`,
  ];
  return lines.filter(Boolean).join('');
}
