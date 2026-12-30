// 任務や休養から帰還した画面の上半分。天幕の中で、主人公がその週の出来事に合った顔をし、右の紙に戦果が並び、成否の判が押される
import { renderItemIcon } from './item_icon.js';
import { ITEM_DEFS } from './items.js';
import { renderStageHero } from './ui_event.js';
import { PYO_ICON } from './ui_hud.js';
import { renderStatusIcon, statusInLog } from './ui_status.js';

const DIRECT_HIT = '爆撃'; // js/flow.js の resolveBomb が、直撃のときに付ける label
const DEFAULT_LOGS = ['任務から帰還した。'];
const REPORT = /^(?:鬼哭島での)?任務（(.+?)）に(成功|失敗)した/; // 成否を伝える行（js/flow.js の doMission）
const FIGURE = /^([^\s！：]{1,4}) ([+-]\d+)$/; // 「爆撃が直撃した！体力 -20」のような文は、表に入れない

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

// 任務の種類と成否。休養と大空襲では null。あとに爆撃が来ても、任務の成否は残る
export function reportOf(mission) {
  const [, label, result] = (mission?.logs ?? []).map((line) => line.match(REPORT)).find(Boolean) ?? [];
  return label ? { label, result, isSuccess: result === '成功' } : null;
}

const tone = (amount) => (amount.startsWith('+') ? 'is-up' : 'is-down');

// 「経験点 +8／体力 -12」のように、数字だけが並ぶ行は表にする
function renderFigures(line) {
  const figures = line.split('／').map((part) => part.match(FIGURE));
  if (!figures.every(Boolean)) return null;
  return `<div class="rs-figures">${figures.map(([, name, amount]) => `<span>${name}<b class="${tone(amount)}">${amount}</b></span>`).join('')}</div>`;
}

const renderHead = ({ label, result, isSuccess }) =>
  `<h2 class="rs-head">${label}任務</h2><strong class="rs-seal ${isSuccess ? 'is-success' : 'is-failure'}">${result}</strong>`;

// 紙の中身。見出しと判、数字の表、そのほかの出来事の順に並べる
// 任務で稼いだピョー。受け取るのは司令本部へ帰ってからなので、これまでの合計も書く
const renderPay = ({ pyo } = {}, pending) => (pyo > 0 ? `<div class="rs-pyo">${PYO_ICON}<span>ピョー <b>+${pyo}</b><small>帰還時に、合計${pending}を受け取る</small></span></div>` : '');

function renderPaper(mission, pending) {
  const report = reportOf(mission);
  const lines = (mission?.logs ?? DEFAULT_LOGS).filter((line) => !REPORT.test(line));
  const isFigures = (line) => renderFigures(line) !== null;
  const events = lines.filter((line) => !isFigures(line)).map(renderLog);
  const figures = lines.filter(isFigures).map(renderFigures);
  const pay = renderPay(mission ?? undefined, pending);
  return (report ? [renderHead(report), ...figures, pay, ...events] : [...events.slice(0, 1), ...figures, ...events.slice(1)]).join('');
}

// 帰還の画面に替わったときだけ、判を押す動きと音を出す。開き直したときや、同じ画面を描き直したときは、押してある
export function createStampShow({ sound }) {
  let shownScreen = null;
  return {
    sync(root, { screen, lastMission }) {
      const isArriving = screen === 'mission_result' && shownScreen !== null && shownScreen !== screen;
      shownScreen = screen;
      const report = isArriving && reportOf(lastMission);
      if (!report) return;
      root.querySelector('.result-paper')?.classList.add('is-stamping');
      sound.playBugle(report.isSuccess ? 'success' : 'failure');
    },
  };
}

export function renderResultStage(mission, pending = 0) {
  return `
      <div class="game-stage stage-tent">
        ${renderStageHero(resultFace(mission))}
        <div class="result-log result-paper">${renderPaper(mission, pending)}</div>
      </div>`;
}
