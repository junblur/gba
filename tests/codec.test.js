import test from 'node:test';
import assert from 'node:assert/strict';
import { crc32, bytesToB64Url, b64UrlToBytes, encodeExport, decodeExport } from '../js/codec.js';

const enc = s => new TextEncoder().encode(s);

// 本物の書き出し文字列と同じ形を、任意のバイト列から作る（壊れたJSONの試験用）
const wrap = bytes => `HG.${bytesToB64Url(bytes)}.${crc32(bytes).toString(16).padStart(8, '0')}`;

test('crc32: 既知の値', () => {
  assert.equal(crc32(enc('123456789')), 0xcbf43926);
  assert.equal(crc32(new Uint8Array(0)), 0);
});
test('日本語・絵文字・「𠮷」を含む項目が、書き出して読み込むと同じになる', () => {
  const p = { kind: 'x', name: '灰ヶ丘中 𠮷野家 ⚾', n: [1, 2, 3], nested: { a: null, b: true } };
  const r = decodeExport(encodeExport(p));
  assert.equal(r.ok, true);
  assert.deepEqual(r.payload, p);
});
test('書き出した文字列は ASCII の英数字と . - _ だけ', () => {
  assert.match(encodeExport({ name: '日本語のテキスト', v: 1 }), /^HG\.[A-Za-z0-9_-]+\.[0-9a-f]{8}$/);
});
test('改行・空白・全角空白・前後の改行・ゼロ幅文字が混ざっても読める', () => {
  const p = { name: '改行の試験', list: Array.from({ length: 30 }, (_, i) => i) };
  const s = encodeExport(p);
  const wrapped = s.match(/.{1,40}/g).join('\n');                 // 40文字ごとに改行
  const spaced = s.split('.').join(' \u3000 . \t');                // 区切りの前後に空白
  const zw = s.slice(0, 10) + '\u200b' + s.slice(10, 20) + '\ufeff' + s.slice(20);
  for (const t of [wrapped, spaced, `\n\n${s}\n`, `  ${s}  `, zw]) {
    const r = decodeExport(t);
    assert.equal(r.ok, true);
    assert.deepEqual(r.payload, p);
  }
});
test('1文字削る・1文字変える・末尾を切る、どれでも読み込めない', () => {
  // JSONのバイト数を3で割った余りが0・1・2になる3通りで行う（末尾の余りビットの扱いを含めるため）
  for (const name of ['試験', '試験a', '試験ab']) {
    const s = encodeExport({ name, v: 1 });
    for (let i = 0; i < s.length; i++) {
      assert.notEqual(decodeExport(s.slice(0, i) + s.slice(i + 1)).ok, true, `削除 ${name} ${i}`);
      for (const c of ['A', 'Z', 'a', '0', '9', '_', '-', '!', 'あ']) {
        if (c === s[i]) continue;
        assert.notEqual(decodeExport(s.slice(0, i) + c + s.slice(i + 1)).ok, true, `置換 ${name} ${i} ${c}`);
      }
      assert.notEqual(decodeExport(s.slice(0, i)).ok, true, `切り取り ${name} ${i}`);
    }
  }
});
test('空・空白だけは empty、HGで始まらないものは format、正しいcrcの壊れたJSONは json、配列やnullは json', () => {
  assert.equal(decodeExport('').code, 'empty');
  assert.equal(decodeExport(' \n\u3000 ').code, 'empty');
  assert.equal(decodeExport('abc').code, 'format');
  assert.equal(decodeExport('XX.AAAA.00000000').code, 'format');
  assert.equal(decodeExport(wrap(enc('{bad'))).code, 'json');
  assert.equal(decodeExport(wrap(enc('[1]'))).code, 'json');
  assert.equal(decodeExport(wrap(enc('null'))).code, 'json');
  assert.equal(decodeExport(wrap(new Uint8Array([0xff, 0xfe]))).code, 'json');   // UTF-8として不正
});
test('エラーには日本語の message が付く', () => {
  for (const t of ['', 'abc', 'HG.AAAA.00000000', wrap(enc('{bad'))]) {
    const r = decodeExport(t);
    assert.equal(r.ok, false);
    assert.match(r.message, /[\u3040-\u30ff\u4e00-\u9fff]/);
  }
});
test('base64url: 往復で同じ。正規でない書き方（使わない下位ビットが非0）は断る', () => {
  for (const n of [0, 1, 2, 3, 4, 5, 100]) {
    const b = Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) & 255);
    assert.deepEqual(b64UrlToBytes(bytesToB64Url(b)), b);
  }
  assert.equal(b64UrlToBytes('AB'), null);      // 'AA' が正規。'AB' は余りのビットが立っている
  assert.equal(b64UrlToBytes('A'), null);       // 長さが不正
  assert.equal(b64UrlToBytes('AA=='), null);    // = は使わない
});
