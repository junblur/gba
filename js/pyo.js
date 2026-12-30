// 軍票「ピョー」。任務の分は、いったん預かり（pyoPending）、司令本部へ帰ったときにまとめて受け取る。試合の分は、賞状と一緒にすぐ受け取る
// pyoTotal は、集めたピョーの合計。使っても減らず、終わりの画面に出す
const MATCH_PYO = { win: 10, other: 3 };
const FORMER_START = 50; // 前の版の「評価」の、はじめの数

export const matchPyoOf = ({ score }) => (score.team > score.enemy ? MATCH_PYO.win : MATCH_PYO.other);

const count = (value) => (Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0);

// 次の3つは、変わる項目だけを返す
export const missionPay = ({ pyoPending, pyoTotal }, amount) => ({ pyoPending: count(pyoPending) + amount, pyoTotal: count(pyoTotal) + amount });
export const matchPay = ({ pyo, pyoTotal }, amount) => ({ pyo: count(pyo) + amount, pyoTotal: count(pyoTotal) + amount });
export const settlePay = ({ pyo, pyoPending }) => ({ pyo: count(pyo) + count(pyoPending), pyoPending: 0 });

// 前の版のセーブは、「評価」のはじめの50を引いた残りを、ピョーとして引き継ぐ
export function migratePyo({ rating, pyo, pyoPending, pyoTotal }) {
  const start = pyo === undefined ? count(rating - FORMER_START) : count(pyo);
  return { pyo: start, pyoPending: count(pyoPending), pyoTotal: Math.max(start, count(pyoTotal)) };
}
