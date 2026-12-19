// 時間切れの部品。応答しない保存先やブラウザの確認を、いつまでも待たないために使う。

// promise が ms ミリ秒以内に終われば、その結果（成功も失敗も）をそのまま返す。越えたら失敗にする。
export function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const id = setTimeout(() => reject(new Error('応答がありません')), ms);
    promise.then(
      v => { clearTimeout(id); resolve(v); },
      e => { clearTimeout(id); reject(e); },
    );
  });
}

// 成功ならその値、失敗・時間切れ・同期的な例外なら fallback を返す。start は Promise か、Promise を返す関数。
export async function orFallback(start, ms, fallback) {
  try {
    return await withTimeout(typeof start === 'function' ? Promise.resolve().then(start) : start, ms);
  } catch {
    return fallback;
  }
}
