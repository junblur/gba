import test from 'node:test';
import assert from 'node:assert/strict';
import { ARMS, RELEASE_MS, resetSet, setForm, throwForm } from '../js/pitching_form.js';

const arms = Object.keys(ARMS);
const LANDING_MS = 990; // 踏み出した足が着いた時刻

test('グラブが体の前を横切るあいだは、体に隠れる（後頭部を通らない）', () => {
  for (const arm of arms) {
    for (let ms = 0; ms <= 1700; ms += 5) {
      const { gloveX, gloveZ } = throwForm(ms, arm);
      if (gloveX < 20) assert.ok(gloveZ < 0, `${arm} ${ms}ミリ秒`);
    }
  }
  for (let q = 0; q <= 1; q += 0.02) if (resetSet(q).gloveX < 18) assert.ok(resetSet(q).gloveZ < 0);
  assert.ok(setForm(0).gloveZ > 0);
});

test('グラブは、足が着くまで捕手の側に残り、放すときは脇腹にある', () => {
  for (const arm of arms) {
    assert.ok(throwForm(LANDING_MS, arm).gloveX > 20, arm);
    assert.ok(throwForm(RELEASE_MS, arm).gloveX < -10, arm);
  }
});

test('足が着くときの手の高さは、上手・斜め・横手・下手の順に高い', () => {
  const heights = ['over', 'three', 'side', 'under'].map((arm) => -throwForm(LANDING_MS, arm).throwY);
  assert.deepEqual(heights, [...heights].sort((a, b) => b - a));
  assert.equal(new Set(heights).size, 4);
});
