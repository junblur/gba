// 軍医の孤島で手術を選んだときの差し込み。帯の左は廊下で待つ平田、右は手術台の主人公とDr.カラクリ。
// 結果は、始める前に決めて保存してある。先に分からないよう、成功でも失敗でも同じ動きにする（時間と飛ばし方は insert.js）
export const SURGERY_MS = { safe: 2400, normal: 2800, danger: 3600 };
const SHUT_MS = 350; // 戸が閉まって、手術が始まる時刻
const HUSH_MS = 550; // 音と動きが止まってから、紙が出るまで
const SPARKS = { safe: 3, normal: 5, danger: 9 };
const HITS_PER_SEC = { safe: 2, normal: 3, danger: 5 }; // スパナを振る速さ

const renderSparks = (count) => Array.from({ length: count }, (_, i) =>
  `<i class="su-spark" style="left:${66 + ((i * 29) % 52)}px;bottom:${58 + ((i * 17) % 34)}px;--at:${((i * 0.13) % 0.6).toFixed(2)}s"></i>`).join('');

export function renderSurgery(id) {
  const workMs = SURGERY_MS[id] - SHUT_MS - HUSH_MS;
  const hits = Math.round((workMs / 1000) * HITS_PER_SEC[id]);
  const style = `--total:${SURGERY_MS[id]}ms;--shut:${SHUT_MS}ms;--work:${workMs}ms;--hits:${hits};--hit:${(workMs / hits).toFixed(1)}ms`;
  return `
    <button type="button" class="so-insert su-insert is-${id}" data-action="skip-insert" aria-label="手術開始。押すと先へ進む" style="${style}">
      <span class="su-band">
        <span class="su-hall">
          <i class="su-door"></i><i class="su-lamp"></i>
          <span class="su-pacer"><b></b><i class="su-sweat"></i></span>
        </span>
        <span class="su-room">
          <i class="su-gear"></i><i class="su-gear is-small"></i>
          <span class="su-doctor"><b></b><i class="su-wrench"></i></span>
          <span class="su-bed"><b></b><i class="su-table"></i></span>
          ${renderSparks(SPARKS[id])}
        </span>
        <strong class="so-title su-title">手術開始</strong>
      </span>
    </button>`;
}
