// 爆撃が来たときの差し込み。出撃の帯と同じ形で、サイレンが鳴り、主人公と平田が左へ逃げ、敵機が追い越していく。
// 当たる壕の手がかりにならないよう、いつも同じ動きにする。ゲームの計算には触らない（時間と飛ばし方は insert.js）
import { marchPace, placeClass } from './sortie.js';

export const ALARM_MS = { bomb: 2200, raid: 2200, wave: 1100 };
const TITLES = { bomb: '敵襲', raid: '大空襲', wave: '第二波' };
const WING = [[0, 0], [1, 1], [1, -1], [2, 2], [2, -2]]; // 5機のV字。先頭からの列と、上下
// 編隊ごとの、先頭の高さ（px）と、出てくる時刻（秒）
const WINGS = {
  bomb: [[22, 0.55]],
  raid: [[24, 0.4], [16, 0.8], [30, 1.2]],
  wave: [[30, 0], [18, 0.2]],
};
const COLUMN_GAP_SEC = 0.09;
const SIDE_GAP = 9;

// 爆撃の画面へ入ったときだけ、敵襲を知らせる。大空襲の2回目は短い
export function alarmOf(screenBefore, { screen, raid, front }) {
  if (screen !== 'bomb' || screenBefore === 'bomb') return null;
  return { front, kind: !raid ? 'bomb' : raid.wave === 0 ? 'raid' : 'wave' };
}

const renderPlanes = (kind) => WINGS[kind].flatMap(([y, at]) => WING.map(([column, side]) =>
  `<i class="al-plane" style="top:${y + side * SIDE_GAP}px;--at:${(at + column * COLUMN_GAP_SEC).toFixed(2)}s"></i>`)).join('');

export function renderAlarm({ front, kind }) {
  const { walkSec, groundSec } = marchPace('danger');
  const style = `--total:${ALARM_MS[kind]}ms;--walk:${walkSec.toFixed(3)}s;--ground:${groundSec.toFixed(3)}s`;
  const people = kind === 'wave' ? '' : `
        <i class="al-siren"></i>
        <span class="al-people"><span class="al-runner is-hero"></span><span class="al-runner is-hirata"></span></span>`;
  return `
    <button type="button" class="so-insert al-insert is-${kind}" data-action="skip-insert" aria-label="${TITLES[kind]}。押すと先へ進む" style="${style}">
      <span class="so-band ${placeClass(front)}">
        ${renderPlanes(kind)}${people}
        <strong class="so-title al-title">${TITLES[kind]}</strong>
      </span>
    </button>`;
}
