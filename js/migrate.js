// 古い版の形のデータを、現在の版の形へ移す共通の手順。
// table[v] は、版vのデータを版v+1の形にする関数（元のデータを書き換えず、新しいものを返す）。
// 保存データと、書き出し文字列の両方で使う。

const fail = (code, message) => ({ ok: false, code, message });

export function migrate(data, from, to, table) {
  if (!Number.isInteger(from) || from < 1 || !Number.isInteger(to)) {
    return fail('unknown', 'データの版を判別できません。');
  }
  if (from > to) {
    return fail('newer', 'このデータは、新しい版のアプリのものです。アプリを更新してから読み込んでください。');
  }
  let d = data;
  for (let v = from; v < to; v++) {
    const step = table && Object.prototype.hasOwnProperty.call(table, v) ? table[v] : null;
    if (typeof step !== 'function') return fail('unknown', 'データの版を判別できません。');
    d = step(d);
  }
  return { ok: true, data: d };
}
