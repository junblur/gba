// 戦線を選ぶ画面の地図。選んでいる戦線の印の横に、吹き出しで主人公を出し、写真と名前も合わせて替える
import { CLINIC } from './clinic.js';
import { FRONTS } from './config.js';
import { renderStageHero } from './ui_event.js';

const CURSE = { id: 'curse', name: '鬼哭島', desc: '爆撃なし・経験点UP' };
const CLINIC_ISLE = { id: CLINIC, name: '軍医の孤島', desc: '週は進まない' }; // 現れたときだけ、海に小島ごと出す
const SPECIALS = { curse: CURSE, [CLINIC]: CLINIC_ISLE };

// x は地図の中心からのpx、y は上からのpx。陸地の位置は tools/art/war_map.py と合わせる。
// side は吹き出しを出す側
const PINS = {
  north: { x: -2, y: 34, side: 'right', face: 'kiai' },
  west: { x: -82, y: 72, side: 'right', face: 'smirk' },
  south: { x: 30, y: 140, side: 'right', face: 'base' },
  curse: { x: 94, y: 80, side: 'left', face: 'shock' },
  [CLINIC]: { x: 94, y: 40, side: 'left', face: 'shock' },
};

// 帰還と御前試合の場所。戦線ではないので、押せない印にする
const HEADQUARTERS = { name: '司令本部', x: 4, y: 84 };

// 下のボタンに並ぶ順
export const mapFronts = (hasCurse, isClinicOpen = false) => ['north', 'west', 'south', ...(hasCurse ? ['curse'] : []), ...(isClinicOpen ? [CLINIC] : [])];

// 下のボタンの何番目か。鬼哭島が消えている間は、軍医の孤島が1つ前へずれる
export const frontIndex = (id, hasCurse) => mapFronts(hasCurse, true).indexOf(id);

export const departHint = (id) => (id === CLINIC ? 'もう一度押すと、島へ渡る！（週は進まない）' : 'もう一度押すと、この戦線へ出発！');

// 十字キーか1回目の押しで、戦線のボタンに合わせている間は、その戦線を見せる。ほかのボタンのときは、今の戦線を見せる（消えている鬼哭島は見せない）
export function previewFront(state, cursorIndex, hasCurse, isClinicOpen) {
  const fronts = mapFronts(hasCurse, isClinicOpen);
  return fronts[cursorIndex] ?? (fronts.includes(state.front) ? state.front : 'south');
}

const pinName = (id) => (SPECIALS[id]?.name ?? `${FRONTS[id].name}戦線`);

function renderPin(id, isSelected) {
  const { x, y, side, face } = PINS[id];
  const mark = isSelected
    ? `<span class="pin-bubble is-${side}" style="--y:${y}px">${renderStageHero(face)}</span>`
    : `<span class="pin-label">${pinName(id)}</span>`;
  return `
          <button class="map-pin ${isSelected ? 'is-selected' : ''} ${SPECIALS[id] ? `pin-${id}` : ''}" style="top:${y}px; left:calc(50% + ${x}px);" data-action="select-front" data-front="${id}" aria-label="${pinName(id)}">
            ${id === CLINIC ? '<i class="map-isle"></i>' : ''}<span class="pin-dot"></span>${mark}
          </button>`;
}

const renderHeadquarters = ({ name, x, y } = HEADQUARTERS) => `
          <div class="map-base" style="top:${y}px; left:calc(50% + ${x}px);"><span class="map-base-mark"></span><span class="pin-label">${name}</span></div>`;

export function renderWarMap(frontId, hasCurse, isClinicOpen) {
  const front = SPECIALS[frontId] ?? FRONTS[frontId] ?? CURSE;
  return `
      <div class="war-map-frame">
        <div class="war-map-paper">
          <div class="war-map-plate">${pinName(front.id)}</div>
          ${renderHeadquarters()}
          ${mapFronts(hasCurse, isClinicOpen).map((id) => renderPin(id, id === front.id)).join('')}
          <div class="war-map-photo photo-${front.id}">
            <span class="photo-caption">${front.desc}</span>
          </div>
        </div>
      </div>`;
}
