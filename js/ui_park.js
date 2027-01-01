// 球場の特徴（park_traits.js）を、上から見た形の絵と言葉で見せる。試合前の画面と手引書で使う
import { fenceY, highAt, traitsOf, wallAt } from './park_traits.js';

const STEP = 4;
const LEFT = 5;
const RIGHT = 107;
const fixed = (value) => Number(value.toFixed(1));

// 扇形の球場。柵は、材料ごとに色を変え、高いほど太く描く
export function renderParkShape(team) {
  const { isOpen, sway } = traitsOf(team); // 柵のない球場は、奥まで入るように引いて見せ、滑走路を描く
  const xs = Array.from({ length: Math.floor((RIGHT - LEFT) / STEP) + 1 }, (_, i) => LEFT + i * STEP);
  const points = xs.map((x) => [x, fixed(fenceY(team, x))]);
  const lines = points.slice(1).map(([x, y], i) => `<path class="pf-${wallAt(team, (x + points[i][0]) / 2)}" stroke-width="${fixed(2 + highAt(team, x) * 0.32)}" d="M${points[i].join(' ')}L${x} ${y}"/>`).join('');
  return `<svg class="pf-shape" viewBox="${isOpen ? '-20 -46 152 138' : '-2 -14 116 106'}" aria-hidden="true">${isOpen ? '<rect class="pf-grass" x="-18" y="-44" width="148" height="136" rx="9"/><path class="pf-strip" d="M-18 -16H130"/><path class="pf-dash" d="M-12 -16H126"/>' : `<path class="pf-grass${sway ? ' is-deck' : ''}" d="M56 90L${points.map((point) => point.join(' ')).join('L')}z"/>`}<path class="pf-dirt" d="M56 89 27 60 56 31 85 60z"/><path class="pf-line" d="M56 87 ${LEFT + 3} ${fixed(Math.max(87 - 48, fenceY(team, LEFT + 3)))}M56 87 ${RIGHT - 3} ${fixed(Math.max(87 - 48, fenceY(team, RIGHT - 3)))}"/>${lines}</svg>`;
}

export function renderParkCard(team) {
  const { name, gloss, note } = traitsOf(team);
  return name ? `<div class="pf-card">${renderParkShape(team)}<p><b>${name}</b><small>${gloss}</small><span>${note}</span></p></div>` : '';
}
