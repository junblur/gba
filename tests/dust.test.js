import test from 'node:test';
import assert from 'node:assert/strict';
import { DUST_MS, dustPuffs, drawDust } from '../js/dust.js';
import { idlePose, PITCH_TIMING, pitchPose, playPose, TIMING } from '../js/duel_motion.js';
import { STRIDE_MS } from '../js/pitching_form.js';

const isShown = (kind, ageMs) => dustPuffs(kind, ageMs).length > 0;

test('土ぼこりは、広がりながら薄くなって消える', () => {
  for (const kind of ['stride', 'mitt']) {
    const [early, late] = [dustPuffs(kind, 30), dustPuffs(kind, DUST_MS - 30)];
    late.forEach((puff, i) => {
      assert.ok(Math.abs(puff.x) >= Math.abs(early[i].x) && puff.r >= early[i].r);
      assert.ok(puff.alpha < early[i].alpha);
    });
    assert.ok(!isShown(kind, -1) && !isShown(kind, DUST_MS));
  }
});

test('踏み込みの土ぼこりは、足が着いてから出る', () => {
  const at = (ms) => isShown('stride', playPose({ kind: 'out', isOwnBatting: true }, ms).dust.strideMs);
  assert.equal(at(STRIDE_MS - 1), false);
  assert.equal(at(STRIDE_MS + 50), true);
  assert.equal(idlePose(true).dust, undefined);
});

test('ミットの土ぼこりは、捕手が捕ったときだけ出る', () => {
  const pitched = (call) => isShown('mitt', pitchPose({ call, spot: 0 }, true, PITCH_TIMING.call + 50).dust.mittMs);
  assert.deepEqual(['ball', 'looking', 'swinging', 'foul'].map(pitched), [true, true, true, false]);
  const played = (kind) => isShown('mitt', playPose({ kind, isOwnBatting: true }, TIMING.contact + 150).dust.mittMs);
  assert.deepEqual(['strikeout', 'walk', 'out', 'homerun'].map(played), [true, true, false, false]);
});

test('画面の端にかかっても、はみ出して描かない', () => {
  const img = { w: 20, h: 10, data: new Uint8ClampedArray(800).fill(100) };
  drawDust(img, 'stride', 0, 0, 200);
  drawDust(img, 'stride', 19, 9, 200);
  assert.equal(img.data.length, 800);
  assert.ok(img.data.some((value) => value !== 100));
});
