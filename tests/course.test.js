import assert from 'node:assert/strict';
import test from 'node:test';
import { renderAimMark, setControl } from '../js/control_switch.js';
import { AIM_WIDE, aimResult, courseName, courseOffset, rollCourse } from '../js/course.js';
import { composeDuel } from '../js/duel_view.js';
import { idlePose, playPose, TIMING } from '../js/duel_motion.js';
import { skillOdds, touchOf } from '../js/manual_rules.js';
import { skillWord } from '../js/manual_view.js';
import { PITCH_TYPES } from '../js/pitch_types.js';
import { TEAM_NAMES } from '../js/team_colors.js';

const share = (type, isIn, forms) => Array.from({ length: 4000 }, () => rollCourse(type, forms)).filter(isIn).length / 4000;
const isHigh = (cell) => cell < 3;
const isLow = (cell) => cell > 5;

test('どの球も九分割のどこかに来る。直球は高め、落ちる球は低めに来やすい', () => {
  for (const type of [null, ...Object.keys(PITCH_TYPES)]) for (let i = 0; i < 60; i += 1) assert.ok(rollCourse(type) >= 0 && rollCourse(type) < 9, type);
  assert.ok(share(null, isHigh) > 0.45 && share(null, isLow) < 0.35);
  for (const type of ['フォーク', 'カーブ']) assert.ok(share(type, isLow) > 0.55 && share(type, isHigh) < 0.2, type);
});

test('横に曲がる球は、利き手が同じなら外角、ちがえば内角に来やすい', () => {
  const isLeftSide = (cell) => cell % 3 === 0; // 画面の左。右打者の外角、左打者の内角
  assert.ok(share('スライダー', isLeftSide) > 0.55);
  assert.ok(share('スライダー', isLeftSide, { isLeftBatter: true }) > 0.55);
  assert.ok(share('スライダー', isLeftSide, { isLeftBatter: true, isLeftPitcher: true }) < 0.2);
});

test('マスの名前は、打者の利き手で内と外が入れかわる', () => {
  assert.deepEqual([courseName(4), courseName(6), courseName(6, true), courseName(1), courseName(5)], ['ど真ん中', '外角低め', '内角低め', '真ん中高め', '内角の真ん中']);
  assert.deepEqual(courseOffset(4), { x: 0, y: 0 });
});

test('狙いが当たると合わせやすく、安打と本塁打も増える。遠いと合わせにくい', () => {
  assert.deepEqual([aimResult(6, 6), aimResult(6, 3), aimResult(6, 4), aimResult(null, 6), aimResult(undefined, 6)], ['hit', 'near', 'far', 'none', 'none']);
  assert.ok(AIM_WIDE.hit > AIM_WIDE.near && AIM_WIDE.near > AIM_WIDE.far && AIM_WIDE.none === 1);
  assert.deepEqual([touchOf(35, AIM_WIDE.hit), touchOf(35, AIM_WIDE.none)], ['core', 'good']);
  const odds = { strikeout: 0.2, hit: 0.3, homer: 0.05, walk: 0.08 };
  const [read, plain, none] = ['hit', 'near', undefined].map((aimed) => skillOdds({ touch: 'good', aimed }, odds));
  assert.ok(read.hit > plain.hit && read.homer > plain.homer);
  assert.deepEqual(plain, none);
});

test('枠と、来た場所の球を描ける。ひとことは、狙いに合う', () => {
  for (let cell = 0; cell < 9; cell += 1) {
    composeDuel({ ...playPose({ kind: 'single', isOwnBatting: true, runs: 0 }, TIMING.contact - 1), course: cell, zone: { aim: cell } }, 290, TEAM_NAMES[0]);
  }
  composeDuel({ ...idlePose(true, 9000), zone: { aim: null } }, 290, TEAM_NAMES[0]);
  assert.equal(skillWord({ touch: 'good', gapMs: 10, aimed: 'hit' }), '読みどおり！');
  assert.equal(skillWord({ touch: 'graze', gapMs: 60, aimed: 'far' }), '狙いを外された…');
});

test('九マスの印は、自操作式で狙いが有のとき、狙える作戦の札だけに付く', () => {
  setControl({ isManual: true, hasAim: true });
  assert.ok(['contact', 'swing', 'center', 'pull', 'opposite', 'grounder', 'auto_atk'].every((id) => renderAimMark(id)));
  assert.ok(['bunt', 'squeeze', 'safety', 'steal', 'hit_and_run'].every((id) => !renderAimMark(id)));
  setControl({ hasAim: false });
  assert.equal(renderAimMark('contact'), '');
  setControl({ isManual: false, hasAim: true });
  assert.equal(renderAimMark('contact'), '');
});
