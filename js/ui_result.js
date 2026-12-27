// 任務や休養から帰還した画面の上半分。天幕の中で、主人公がその週の出来事に合った顔をし、右の紙に戦果が並ぶ
import { renderItemIcon } from './item_icon.js';
import { ITEM_DEFS } from './items.js';
import { renderStageHero } from './ui_event.js';
import { renderStatusIcon, statusInLog } from './ui_status.js';

const DIRECT_HIT = '爆撃'; // js/flow.js の resolveBomb が、直撃のときに付ける label
const DEFAULT_LOGS = ['任務から帰還した。'];

export function resultFace(mission) {
  if (mission?.riskId === 'bomb') return mission.label === DIRECT_HIT ? 'cry' : 'smirk';
  const hasBadNews = mission?.isFailed || mission?.troubleMember || mission?.gainedAbility?.ability?.type === 'red';
  return hasBadNews ? 'base' : 'smirk';
}

// 鬼哭島で見つけた道具と、ケガや病気の行には、その絵を付ける
function renderLog(line) {
  const item = Object.values(ITEM_DEFS).find(({ name }) => line.startsWith(`「${name}」`));
  const icon = item ? renderItemIcon(item.id) : renderStatusIcon(statusInLog(line));
  return icon ? `<div class="has-item">${icon}<span>${line}</span></div>` : `<div>・${line}</div>`;
}

export function renderResultStage(mission) {
  const lines = (mission?.logs ?? DEFAULT_LOGS).map(renderLog).join('');
  return `
      <div class="game-stage stage-tent">
        ${renderStageHero(resultFace(mission))}
        <div class="result-log result-paper">${lines}</div>
      </div>`;
}
