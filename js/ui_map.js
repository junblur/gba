// 戦線を選ぶ画面の地図。選んでいる戦線の印の横に、吹き出しで主人公を出し、写真と名前も合わせて替える
import { FRONTS } from './config.js';
import { renderStageHero } from './ui_event.js';

const CURSE = { id: 'curse', name: '鬼哭島', desc: '爆撃なし・経験点UP' };

// x は地図の中心からのpx、y は上からのpx。陸地の位置は tools/art/war_map.py と合わせる。
// side は吹き出しを出す側
const PINS = {
  north: { x: 32, y: 36, side: 'left', face: 'kiai' },
  west: { x: -82, y: 72, side: 'right', face: 'smirk' },
  south: { x: 30, y: 140, side: 'right', face: 'base' },
  curse: { x: 94, y: 80, side: 'left', face: 'shock' },
};

// 帰還と御前試合の場所。戦線ではないので、押せない印にする
const HEADQUARTERS = { name: '司令本部', x: 88, y: 17 };

// 下のボタンに並ぶ順
export const mapFronts = (isCurseUnlocked) => ['north', 'west', 'south', ...(isCurseUnlocked ? ['curse'] : [])];

// 下のボタンの何番目か
export const frontIndex = (id) => mapFronts(true).indexOf(id);

export const DEPART_HINT = 'もう一度押すと、この戦線へ出発！';

// 十字キーか1回目の押しで、戦線のボタンに合わせている間は、その戦線を見せる。ほかのボタンのときは、今の戦線を見せる
export const previewFront = (state, cursorIndex, isCurseUnlocked) =>
  mapFronts(isCurseUnlocked)[cursorIndex] || state.front || 'south';

const pinName = (id) => (id === 'curse' ? CURSE.name : `${FRONTS[id].name}戦線`);

function renderPin(id, isSelected) {
  const { x, y, side, face } = PINS[id];
  const mark = isSelected
    ? `<span class="pin-bubble is-${side}" style="--y:${y}px">${renderStageHero(face)}</span>`
    : `<span class="pin-label">${pinName(id)}</span>`;
  return `
          <button class="map-pin ${isSelected ? 'is-selected' : ''} ${id === 'curse' ? 'pin-curse' : ''}" style="top:${y}px; left:calc(50% + ${x}px);" data-action="select-front" data-front="${id}" aria-label="${pinName(id)}">
            <span class="pin-dot"></span>${mark}
          </button>`;
}

const renderHeadquarters = ({ name, x, y } = HEADQUARTERS) => `
          <div class="map-base" style="top:${y}px; left:calc(50% + ${x}px);"><span class="map-base-mark"></span><span class="pin-label">${name}</span></div>`;

export function renderWarMap(frontId, isCurseUnlocked) {
  const front = FRONTS[frontId] || CURSE;
  return `
      <div class="war-map-frame">
        <div class="war-map-paper">
          <div class="war-map-plate">${pinName(front.id)}</div>
          ${renderHeadquarters()}
          ${mapFronts(isCurseUnlocked).map((id) => renderPin(id, id === front.id)).join('')}
          <div class="war-map-photo photo-${front.id}">
            <span class="photo-caption">${front.desc}</span>
          </div>
        </div>
      </div>`;
}
