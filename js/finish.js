// 試合が終わったときの差し込み。得点ボードの上に帯を出し、勝敗に応じて主人公と平田が動く。背景は、その試合の球場。
// ゲームの計算には触らない（時間と飛ばし方は insert.js）
import { composePark } from './duel_view.js';

export const FINISH_MS = { win: 2600, champion: 3400, draw: 2400, lose: 2800 };
export const BAND_H = 132;
const PARK_TOP = 12; // 球場の絵の、どの高さから見せるか。足元が内野の土になる
const TITLES = { win: '勝利', champion: '優勝', draw: '引分', lose: '惜敗' };
const FINAL_RIVAL = '帝国選抜隊';
const PAPER = { win: 22, champion: 44 };
const PAPER_COLORS = ['#f2c230', '#fff6dc', '#d8472b', '#6fa046'];

export function finishOf({ team = [], royalMatch }) {
  const { score, enemyTeam } = royalMatch;
  const kind = score.team === score.enemy ? 'draw' : score.team < score.enemy ? 'lose' : enemyTeam === FINAL_RIVAL ? 'champion' : 'win';
  return { kind, enemyTeam, hasHirata: team.some(({ id }) => id === 'hirata') };
}

// 紙吹雪。場所と速さは番号から決め、毎回同じに降らせる
const renderPaper = (count) => Array.from({ length: count }, (_, i) => {
  const style = `left:${(i * 37) % 100}%;background:${PAPER_COLORS[i % PAPER_COLORS.length]};--at:${(1 + ((i * 7) % 12) / 10).toFixed(1)}s;--fall:${(1.1 + ((i * 5) % 7) / 10).toFixed(1)}s`;
  return `<i class="fi-paper" style="${style}"></i>`;
}).join('');

export function renderFinish({ kind, hasHirata }) {
  const isWin = kind === 'win' || kind === 'champion';
  const hirata = hasHirata ? `<span class="fi-man is-hirata"><b></b>${isWin ? '<i class="fi-cap"></i>' : ''}</span>` : '';
  return `
    <button type="button" class="so-insert fi-insert is-${isWin ? 'win' : kind}${hasHirata ? '' : ' is-alone'}" data-action="skip-insert" aria-label="${TITLES[kind]}。押すと先へ進む" style="--total:${FINISH_MS[kind]}ms">
      <span class="fi-band">
        <canvas height="${BAND_H}"></canvas>
        <span class="fi-people">${hirata}<span class="fi-man is-hero"><b></b></span></span>
        ${renderPaper(PAPER[kind] ?? 0)}
        <strong class="so-title fi-title">${TITLES[kind]}</strong>
      </span>
    </button>`;
}

export function drawFinishPark(insert, enemyTeam) {
  const canvas = insert.querySelector('canvas');
  canvas.width = Math.ceil(canvas.parentElement.clientWidth);
  const { w, h, data } = composePark(canvas.width, enemyTeam);
  canvas.getContext('2d').putImageData(new ImageData(data, w, h), 0, -PARK_TOP);
}
