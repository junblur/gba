// 拠点の上の札（戦線・試合・経験と、病気のときだけ病名）。絵は img/hud/orders.png（tools/art/order_icons.py）
import { FRONTS } from './config.js';
import { weeksUntilMatch } from './flow.js';
import { heroIllness, illnessHarm } from './illness.js';
import { renderStatusIcon } from './ui_status.js';

export const ORDER_ICONS = ['north', 'west', 'south', 'curse', 'match', 'exp']; // 絵の並び
const DEFAULT_FRONT = 'south';
const FULL_TOUR_WEEKS = 4;
const NEAR_WEEKS = 1; // 試合がここまで近づいたら、金色の枠で知らせる

const renderIcon = (name) => `<i class="ot-pic" style="--order:${ORDER_ICONS.indexOf(name)}"></i>`;

const renderTag = ({ kind, icon, name, value, isNear = false }) => `
          <div class="ot-tag is-${kind}${isNear ? ' is-near' : ''}" role="img" aria-label="${name} ${value}">
            ${icon}<span>${name}</span><strong>${value}</strong>
          </div>`;

function frontTag({ front, tourWeeksLeft }) {
  const id = front === 'curse' || FRONTS[front] ? front : DEFAULT_FRONT;
  const name = id === 'curse' ? '鬼哭島' : FRONTS[id].name;
  return { kind: 'front', icon: renderIcon(id), name, value: `残${tourWeeksLeft ?? FULL_TOUR_WEEKS}週` };
}

function matchTag(state) {
  const weeks = weeksUntilMatch(state.week, state);
  return { kind: 'match', icon: renderIcon('match'), name: '試合', value: `${weeks}週後`, isNear: weeks <= NEAR_WEEKS };
}

export function renderOrderTags(state) {
  const illness = heroIllness(state);
  const tags = [
    frontTag(state),
    matchTag(state),
    { kind: 'exp', icon: renderIcon('exp'), name: '経験', value: state.points ?? 0 },
    ...(illness ? [{ kind: 'ill', icon: renderStatusIcon(illness), name: illness, value: illnessHarm(state) ?? '要休養' }] : []),
  ];
  return `<div class="ot-tags${illness ? ' is-four' : ''}">${tags.map(renderTag).join('')}
        </div>`;
}
