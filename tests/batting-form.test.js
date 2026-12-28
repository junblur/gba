import test from 'node:test';
import assert from 'node:assert/strict';
import { batLine, CONTACT_MS, FINISH_MS, METHODS, STANCES, SWINGS, swingForm } from '../js/batting_form.js';

const BALL = { x: -44, y: -20 }; // 打つ瞬間の球。打者の足元の中心から（duel_view.js）
const styles = Object.keys(SWINGS).flatMap((swing) => Object.keys(STANCES).flatMap((stance) => Object.keys(METHODS).map((method) => ({ swing, stance, method }))));

test('どの構え・打法・振り方でも、打つ瞬間に、バットの芯が球をとらえる', () => {
  for (const style of styles) {
    const form = swingForm(CONTACT_MS, style);
    const top = batLine(form);
    const share = (BALL.x - form.handX) / top.x; // 握りから先までの、どこに当たるか
    assert.ok(share > 0.65 && share < 0.85, `${JSON.stringify(style)} ${share}`);
    assert.ok(Math.abs(form.handY + top.y * share - BALL.y) < 1.5, JSON.stringify(style));
  }
});

test('振り始めてから振り終わるまで、バットは逆に戻らない', () => {
  for (const style of styles) {
    for (let ms = CONTACT_MS - 75; ms < FINISH_MS + 100; ms += 4) {
      assert.ok(swingForm(ms + 4, style).turn >= swingForm(ms, style).turn - 0.01, `${JSON.stringify(style)} ${ms}`);
    }
  }
});

test('踏み込んでから押し込むまで、頭の位置がほとんど動かない', () => {
  const HEAD_HEIGHT = 35; // 腰から頭の中心まで。体の傾きで、この分だけ頭が横へ動く
  for (const swing of Object.keys(SWINGS)) {
    const places = [];
    for (let ms = CONTACT_MS - 140; ms <= CONTACT_MS + 50; ms += 5) {
      const { headX, lean } = swingForm(ms, { swing });
      places.push(headX + lean * HEAD_HEIGHT);
    }
    assert.ok(Math.max(...places) - Math.min(...places) < 2, swing);
  }
});

test('腰と胸は、手が振り始めるより先に回る', () => {
  assert.equal(swingForm(CONTACT_MS - 140, {}).chest, 'side');
  assert.equal(swingForm(CONTACT_MS - 90, {}).chest, 'front');
});
