// 場面の窓の大きさを決める。端末の画素で整数倍にして、ドットがにじまないようにする。

// viewportWidth は CSS px、dpr は端末の画素比。
// 戻り値 k = 倍率（論理1ドット = 端末の k 画素）、cssWidth = 窓の幅（CSS px）、left = 左の余白（整数のCSS px）
export function fitScale({ viewportWidth, dpr, logicalWidth = 240, maxCssWidth = 480, maxK = Infinity }) {
  const d = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  const vw = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : logicalWidth;
  // 浮動小数の誤差で1つ小さくならないよう、ごく小さな値を足す
  // maxK は、倍率の上限（本文の高さを確保するために、外枠が窓を小さくするとき）。1未満でも、倍率は1以上
  const k = Math.max(1, Math.min(Math.floor(Math.min(vw, maxCssWidth) * d / logicalWidth + 1e-9), Math.floor(maxK)));
  const cssWidth = k * logicalWidth / d;
  // 左の余白は整数のCSS px にする（Chrome は 7.5px を 8px に丸めて描くので、最初から整数にして、どのブラウザでも同じ位置にする）
  const left = Math.max(0, Math.floor((vw - cssWidth) / 2 + 1e-9));
  return { k, cssWidth, left };
}

// 絵（w×h ドット）を k 倍にしたときの、canvas の箱。
// Chrome は canvas の箱の高さを整数のCSS px に丸める（640画素÷3 = 213.33 を 213 にして、窓が639画素に縮んだ。213.5 以上は 214 で642画素）。
// そこで箱を整数のCSS px に切り上げ、canvas の画素数も「箱 × 倍率」にそろえる。ブラウザが丸める余地がなく、ドットの行が不ぞろいにならない。
// 絵より大きくなる分（端末の画素で倍率1つぶん未満）は、絵の端の画素を延ばして埋める（pixels.js の upscale）。
export function boxSize({ w, h, k, dpr }) {
  const d = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  // 割り切れる長さが、浮動小数の誤差で1つ上の単位に飛ばないよう、ごく小さな値を引く
  const cssW = Math.ceil(k * w / d - 1e-9), cssH = Math.ceil(k * h / d - 1e-9);
  return { cssW, cssH, devW: Math.round(cssW * d), devH: Math.round(cssH * d) };
}
