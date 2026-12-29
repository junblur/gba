// 賭場へ入るときの差し込み。夜の竹やぶから、桶の縄につかまって枯れ井戸を下りる。底で提灯が消え、狐の面が浮かび、最後に紅い幕が開く。
// 当たり外れの手がかりにならないよう、いつも同じ動きにする（時間と飛ばし方は insert.js）
export const DESCENT_MS = 4800;
const DROP_MS = 3400; // 井戸を下りて、面の目が光るまで。style.css の we* のうち、--drop を使う動きの長さ
// 面の、真ん中からの横のずれ・上からの位置（px）・大きさ・浮かぶ時刻（DROP_MS に対する割合）
const MASKS = [[-98, 40, 1.5, 0.73], [96, 54, 1.5, 0.76], [-74, 142, 2, 0.79], [78, 138, 2, 0.82]];

// この派遣で、まだ賭場に入っていなければ見せる（state.den は、戦線を選ぶと空に戻る）
export const isFirstVisit = ({ den }) => !den;

const renderMask = ([x, y, scale, at]) =>
  `<i class="we-fox" style="--x:${x}px;top:${y}px;--scale:${scale};--at:${Math.round(at * DROP_MS)}ms"></i>`;

export const renderDescent = () => `
    <button type="button" class="so-insert we-insert" data-action="skip-insert" aria-label="井戸の底の賭場へ。押すと先へ進む" style="--total:${DESCENT_MS}ms;--drop:${DROP_MS}ms">
      <span class="we-band">
        <span class="we-shaft"></span>
        <span class="we-people">
          <i class="we-rope"></i><i class="we-bucket"></i>
          <span class="we-man is-hirata"></span>
          <span class="we-man is-hero"></span><i class="we-lantern"></i>
        </span>
        <span class="we-dark"></span><span class="we-black"></span>
        <span class="we-den"></span><span class="we-glow"></span>
        <i class="we-curtain is-left"></i><i class="we-curtain is-right"></i><span class="we-rail"></span>
        <span class="we-masks">${MASKS.map(renderMask).join('')}</span>
        <strong class="so-title we-title">賭場</strong>
      </span>
    </button>`;
