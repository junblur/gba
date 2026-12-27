// ケガと病気の絵。絵は tools/art/status_icons.py で img/status.png に作る（並びは STATUS_ORDER と同じ）
import { STATUS_DEFAULT } from './config.js';

export const STATUS_ORDER = ['負傷', '風邪', 'マラリア', '赤痢', '黄熱', 'ペスト', '戦病'];

const isHealthy = (status) => !status || status === STATUS_DEFAULT;

// 絵のない状態（元気など）では何も出さない
export function renderStatusIcon(status, { label = '' } = {}) {
  const index = STATUS_ORDER.indexOf(status);
  if (index < 0) return '';
  return `<i class="status-icon" style="--status:${index}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}></i>`;
}

// 名簿の札。元気なら緑、ケガか病気なら絵の付いた赤
export function renderStatusBadge({ status }) {
  const name = status || STATUS_DEFAULT;
  return `<span class="badge ${isHealthy(status) ? 'badge-ok' : 'badge-warn'}">${renderStatusIcon(status)}${name}</span>`;
}

// 打順の一覧では、名前の横に絵だけを出す（病名は長押しの詳しい画面に出る）。絵がなければ文字
export function renderStatusMark({ status }) {
  if (isHealthy(status)) return '';
  return renderStatusIcon(status, { label: status }) || `<span class="od-status">${status}</span>`;
}

// 任務の結果の「平田 がマラリアにかかった…」「平田 が負傷した…」に合う絵
export function statusInLog(line) {
  return STATUS_ORDER.find((status) => line.includes(`${status}にかかった`) || line.includes(`${status}した`)) ?? null;
}
