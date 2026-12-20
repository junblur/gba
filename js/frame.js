// 外枠の中の窓の大きさと、本文の高さを計算する（画面には触らない純粋な関数）。
import { LAYOUT, SIDE, CHROME } from './layout.js';
import { fitScale, boxSize } from './fit.js';

const num = (v, d) => (Number.isFinite(v) ? v : d);

// 画面の大きさから、窓の倍率と大きさ、本文の高さ、主要ボタンの高さを決める。
// 窓は固定で、本文パネルの中だけがスクロールする。本文の高さが足りないと、ボタンの列が本文を押しのけるので、
//   1. 窓の倍率を、本文が textMin 残るところまで下げる（ただし窓の幅は240以上。それ以下にはしない）
//   2. 主要ボタンは、64にしても本文が textMin 残るときだけ64（そうでなければ48）
// flat = true は、横向き（外枠なし）。窓は今までと同じ（画面の幅の中央、窓の幅は最大480）。
// 戻り値: fitWidth（窓に使える幅）、k（倍率）、windowW・windowH（窓の CSS px）、contentH（本文パネルの中身の高さ）、btnH（主要ボタンの高さ）
export function frameLayout({ viewportWidth, viewportHeight, dpr, safeTop = 0, safeBottom = 0, flat = false }) {
  const vw = num(viewportWidth, LAYOUT.logicalW);
  const vh = num(viewportHeight, 0);
  const d = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  const wide = Math.min(vw, LAYOUT.maxShellWidth);
  // 横向き（flat）は、窓を画面の幅の中央に置く（倍率は、fitScale が最大幅480で決める）
  const fitWidth = flat ? vw : Math.max(LAYOUT.logicalW / d, wide - 2 * SIDE);
  const opts = { viewportWidth: fitWidth, dpr: d, logicalWidth: LAYOUT.logicalW, maxCssWidth: LAYOUT.maxShellWidth };
  const boxOf = k => boxSize({ w: LAYOUT.logicalW, h: LAYOUT.logicalH, k, dpr: d });
  const room = k => vh - num(safeTop, 0) - num(safeBottom, 0) - boxOf(k).cssH - CHROME;

  let k = fitScale(opts).k;
  if (!flat) {
    const kMin = Math.min(k, Math.max(1, Math.ceil(d - 1e-9)));     // 窓の幅が240になる倍率（これより小さくしない）
    while (k > kMin && room(k) - LAYOUT.actionsMin < LAYOUT.textMin) k--;
  }
  const fit = fitScale({ ...opts, maxK: k });
  const contentH = flat ? Infinity : room(k);
  const btnH = !flat && contentH - LAYOUT.actionsMain >= LAYOUT.textMin ? LAYOUT.btnMain : LAYOUT.btnMin;
  return { fitWidth, k: fit.k, windowW: fit.cssWidth, windowH: boxOf(fit.k).cssH, contentH, btnH };
}

// 色の比（WCAG の相対輝度）。文字と地の組が、読める比（4.5以上）かを確かめるのに使う
function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
export function contrast(a, b) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
