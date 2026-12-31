// 本体の上の枠に出る英題
import test from 'node:test';
import assert from 'node:assert/strict';
import { renderTopBar } from '../js/ui.js';

test('上の枠の英題は ALL QUIET IN THE OUTFIELD で、前の英題は出ない', () => {
  for (const isSoundOn of [true, false]) {
    const html = renderTopBar(isSoundOn);

    assert.match(html, /<span class="bezel-brand">ALL QUIET IN THE OUTFIELD<\/span>/);
    assert.doesNotMatch(html, /NO NEWS FRONT/);
  }
});
