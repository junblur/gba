// 外枠（本体、額縁、本文パネル）の寸法と色。数字の置き場はここだけ。
// style.css の :root は、同じ値を書く（tests/frame.test.js が一致を確かめる）。単位は CSS px。
export const LAYOUT = Object.freeze({
  shellMargin: 8,       // 本体の外側（外の暗い背景との間）
  shellPad: 12,         // 本体の内側
  bezelPad: 15,         // 額縁の内側（左右と下）
  bezelTop: 22,         // 額縁の上（電源ランプと題名の印字が入る）
  panelGap: 12,         // 額縁と本文パネルの間
  panelPad: 12,         // 本文パネルの内側
  maxShellWidth: 480,   // 本体の最大の幅（広い画面では中央に寄せる）
  btnMin: 48,           // 押せる大きさの最小
  btnMain: 64,          // 主要ボタン（本文の高さに余裕があるとき）
  textMin: 150,         // 最も縦に長い画面（訓練の選択。ボタン4つ）で、本文（見出しと能力表）として最低限見える高さ
  actionsMin: 240,      // ボタン4つの列の高さ（48のとき）= 4×48 + 3×12 + 上の余白12
  actionsMain: 304,     // 同じ、64のとき = 4×64 + 3×12 + 上の余白12
  logicalW: 240,        // 窓の絵の大きさ（ドット）
  logicalH: 160,
});

// 窓の左右の余白の合計の半分（本体の外側＋本体の内側＋額縁の内側）
export const SIDE = LAYOUT.shellMargin + LAYOUT.shellPad + LAYOUT.bezelPad;

// 窓の高さを除いた、縦の合計（上下の本体の余白 + 額縁の上下 + 額縁と本文パネルの間 + 本文パネルの内側の上下）
export const CHROME = 2 * (LAYOUT.shellMargin + LAYOUT.shellPad)
  + LAYOUT.bezelTop + LAYOUT.bezelPad + LAYOUT.panelGap + 2 * LAYOUT.panelPad;

// 液晶風の4色（lcd0 が最暗、lcd3 が最明）。文字は lcd0 だけ。lcd1 は枠と影だけに使う
export const COLORS = Object.freeze({
  desk: '#1b1d21', shell: '#c9c5bb', bezel: '#3a3c4a', print: '#b8bac8',
  lcd0: '#0f380f', lcd1: '#306230', lcd2: '#8bac0f', lcd3: '#9bbc0f',
});
