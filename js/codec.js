// 書き出し文字列の部品。形は HG.<base64url(UTF-8のJSON)>.<CRC32の16進8桁>。
// http のローカルサーバーでは crypto.subtle が使えないため、検査の数値（CRC32）は自前で計算する。

const fail = (code, message) => ({ ok: false, code, message });

const MESSAGES = {
  empty: '文字列が空です。書き出した文字列を貼り付けてください。',
  format: 'この形式の文字列ではありません。「HG.」で始まる、書き出した文字列を、最後まで貼り付けてください。',
  checksum: '文字列が途中で切れているか、一部が変わっています。コピーし直すか、書き出し直してください。',
  json: '文字列の中身を読み取れません。',
};
const failWith = code => fail(code, MESSAGES[code]);

// CRC32（多項式 0xEDB88320）。表は最初に1回だけ作る。
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const B64_INDEX = new Map([...B64].map((ch, i) => [ch, i]));

// バイト列 → base64url（= の詰め物なし）
export function bytesToB64Url(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i], b1 = bytes[i + 1], b2 = bytes[i + 2];
    out += B64[b0 >> 2];
    out += B64[((b0 & 3) << 4) | ((b1 || 0) >> 4)];
    if (b1 !== undefined) out += B64[((b1 & 15) << 2) | ((b2 || 0) >> 6)];
    if (b2 !== undefined) out += B64[b2 & 63];
  }
  return out;
}

// base64url → バイト列。使えない文字、長さの不正、正規でない書き方（余りのビットが非0）は null。
export function b64UrlToBytes(s) {
  if (typeof s !== 'string' || s.length % 4 === 1) return null;
  const v = [];
  for (const ch of s) {
    const x = B64_INDEX.get(ch);
    if (x === undefined) return null;
    v.push(x);
  }
  const out = [];
  for (let i = 0; i < v.length; i += 4) {
    out.push((v[i] << 2) | (v[i + 1] >> 4));
    if (v[i + 2] !== undefined) out.push(((v[i + 1] & 15) << 4) | (v[i + 2] >> 2));
    if (v[i + 3] !== undefined) out.push(((v[i + 2] & 3) << 6) | v[i + 3]);
  }
  const bytes = Uint8Array.from(out);
  // 同じバイト列になる別の書き方（1文字だけ変えても読めてしまう）を許さない
  return bytesToB64Url(bytes) === s ? bytes : null;
}

const hex8 = n => n.toString(16).padStart(8, '0');

export function encodeExport(payload) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  return `HG.${bytesToB64Url(bytes)}.${hex8(crc32(bytes))}`;
}

export function decodeExport(text) {
  // 貼り付けで混ざる改行・空白（全角空白を含む）・ゼロ幅文字を、先にすべて取り除く
  const t = String(text).replace(/[\s\u200b-\u200d\ufeff]/g, '');
  if (t === '') return failWith('empty');
  const parts = t.split('.');
  if (parts.length !== 3 || parts[0] !== 'HG' || !/^[0-9a-f]{8}$/.test(parts[2])) return failWith('format');
  const bytes = b64UrlToBytes(parts[1]);
  if (!bytes) return failWith('format');
  if (hex8(crc32(bytes)) !== parts[2]) return failWith('checksum');
  let payload;
  try {
    payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return failWith('json');
  }
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) return failWith('json');
  return { ok: true, payload };
}
