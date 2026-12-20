// 画面の canvas に、場面と小さな絵を貼り付ける。
// 画面は innerHTML で描き直されるので、描き直すたびに paintAll を呼ぶ（ui.js の mount が呼ぶ）。
// canvas の中身は、絵を整数倍（k倍）にした、端末の解像度の画像にする。箱は整数のCSS px で、画素数は「箱 × 倍率」（fit.js の boxSize）。
// 絵のデータが壊れていても、例外を外へ出さない（その canvas が空になるだけで、操作は続く）。
import { composeScene, composeIcon, upscale } from './pixels.js';
import { fitScale, boxSize } from './fit.js';

// canvas の data- 属性から、場面の指定を作る。
// data-scene（必須）、data-hero（表情）、data-opp="1"（他部隊を出す）、data-own と data-rival（得点板）
function specOf(dataset) {
  const hasScore = dataset.own !== undefined && dataset.rival !== undefined;
  return {
    scene: dataset.scene,
    hero: dataset.hero || null,
    opp: dataset.opp === '1',
    score: hasScore ? { own: Number(dataset.own), opp: Number(dataset.rival) } : null,
  };
}

// 画像 img（RGBA）を1つの canvas に貼る。絵を k 倍にして、箱の大きさの canvas に貼り、箱の CSS の大きさを決める。
// canvas の大きさを変えると中身が消えるので、先に大きさを決める。
// 再生（replay）が毎コマ呼ぶ。そのとき viewportWidth と dpr は、そのときの画面の値を渡す。
export function paintImage(cv, img, { viewportWidth, dpr, maxK, makeImageData }) {
  const make = makeImageData || ((data, w, h) => new ImageData(data, w, h));
  const fit = fitScale({ viewportWidth, dpr, maxK });
  const box = boxSize({ w: img.w, h: img.h, k: fit.k, dpr });
  const big = upscale(img, fit.k, box.devW, box.devH);
  cv.width = big.w; cv.height = big.h;
  const ctx = cv.getContext('2d');
  if (!ctx) throw new Error('canvasが使えません');
  ctx.putImageData(make(big.data, big.w, big.h), 0, 0);
  cv.style.width = box.cssW + 'px';
  cv.style.height = box.cssH + 'px';
  cv.style.marginLeft = fit.left + 'px';
}

// root の中の canvas[data-scene] と canvas[data-icon] を描く。
// makeImageData(data, w, h) は試験用の差し替え口（既定は new ImageData）。
export function paintAll(root, { art, viewportWidth, dpr, maxK, makeImageData }) {
  let painted = 0, failed = 0;
  const env = { viewportWidth, dpr, maxK, makeImageData };

  // 小さな絵（アイコン）は、場面と同じ倍率で貼る。余白（marginLeft）は付けない
  const drawIcon = (cv, img) => {
    paintImage(cv, img, env);
    cv.style.marginLeft = '';
  };

  for (const cv of Array.from(root.querySelectorAll('canvas[data-scene]'))) {
    try {
      paintImage(cv, composeScene(art, specOf(cv.dataset)), env);
      painted++;
    } catch (e) {
      failed++;
    }
  }
  for (const cv of Array.from(root.querySelectorAll('canvas[data-icon]'))) {
    try {
      drawIcon(cv, composeIcon(art, cv.dataset.icon));      // 場面と同じ整数倍（論理1ドット = 端末の k 画素）
      painted++;
    } catch (e) {
      failed++;
    }
  }
  return { painted, failed };
}
