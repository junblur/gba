import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { doMission, doRest, resolveBomb } from '../js/flow.js';
import { renderMissionResultScreen, renderRosterScreen } from '../js/ui.js';
import { createStampShow, renderResultStage, reportOf, resultFace } from '../js/ui_result.js';
import { STAMP_SOUNDS } from '../js/stamp_data.js';

const [GOOD, BAD] = [ABILITY_DEFS.power_hit, ABILITY_DEFS.moody];
const mission = (extra = {}) => ({ riskId: 'normal', label: '普通', logs: ['任務（普通）を遂行した。', '経験点 +8'], gainedAbility: null, troubleMember: null, ...extra });
const state = (extra = {}) => ({ week: 5, stamina: 60, food: 50, morale: 50, luck: 2, front: 'north', message: '', team: [], lastMission: mission(), ...extra });

test('帰還の画面は、天幕の中に主人公と戦果の紙が出る', () => {
  const html = renderMissionResultScreen(state());
  assert.match(html, /stage-tent/);
  assert.match(html, /stage-hero" style="--face:1"/);
  assert.match(html, /result-paper"><div>・任務（普通）を遂行した。<\/div><div class="rs-figures"><span>経験点<b class="is-up">\+8<\/b>/);
  assert.match(html, /data-action="close-mission"/);
});

test('下の欄は、紙の1行目を繰り返さず、残りの週を伝える', () => {
  const barOf = (extra) => renderMissionResultScreen(state({ message: '任務（普通）を遂行した。', ...extra })).split('msg-inner')[1];
  assert.match(barOf({ tourWeeksLeft: 3 }), /派遣、残3週/);
  assert.match(barOf({ tourWeeksLeft: 0 }), /派遣期間、満了/);
  assert.match(barOf({ tourWeeksLeft: 3, message: 'なんとか爆撃をかわした！' }), /かわした/);
});

test('道具袋は、使った道具の結果を出す', () => {
  const bag = (itemNote) => renderRosterScreen(state({ viewTab: 'items', items: [], itemNote }));
  assert.match(bag('握り飯を食べた。体力+20'), /握り飯を食べた。体力\+20/);
  assert.match(bag(null), /使うと効果を発揮する/);
});

test('記録のないセーブでも、画面が出る', () => {
  assert.match(renderMissionResultScreen(state({ lastMission: null })), /任務から帰還した。/);
});

test('隊員の負傷や、悪い能力が付いた週は、笑わない', () => {
  assert.equal(resultFace(mission({ troubleMember: { name: '平田', status: '負傷' } })), 'base');
  assert.equal(resultFace(mission({ gainedAbility: { name: '平田', ability: BAD } })), 'base');
  assert.equal(resultFace(mission({ gainedAbility: { name: '平田', ability: GOOD } })), 'smirk');
});

test('休養と、かわした爆撃はにやり、直撃は男泣きになる', () => {
  const never = () => 0.99;
  const faceAfterBomb = (choice) => resultFace(resolveBomb(state({ bomb: { choice, hit: 0, at: 0 } }), choice, never).lastMission);
  assert.equal(resultFace(doRest(state(), never).lastMission), 'smirk');
  assert.equal(faceAfterBomb(1), 'smirk');
  assert.equal(faceAfterBomb(0), 'cry');
});

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const goOut = (roll, extra = {}) => doMission(state({ tourWeeksLeft: 3, eventFlags: {}, eventCounts: {}, team: [{ id: 'hero', name: '前田', pos: '外', abilities: [] }], ...extra }), 'normal', () => roll);
const CALM = 0.5; // 成功し、爆撃もケガもない
const UNLUCKY = 0.99; // 失敗する

test('任務の成否を、判で伝える。同じことを文で繰り返さない', () => {
  [[CALM, '成功', 'is-success'], [UNLUCKY, '失敗', 'is-failure']].forEach(([roll, result, look]) => {
    const html = renderResultStage(goOut(roll).lastMission);
    assert.match(html, new RegExp(`rs-head">普通任務</h2><strong class="rs-seal ${look}">${result}<`));
    assert.ok(!html.includes(`に${result}した`));
  });
  assert.equal(reportOf(goOut(CALM, { front: 'curse' }).lastMission)?.result, '成功');
});

test('増えた数と減った数を、色で分けて表にする', () => {
  const html = renderResultStage(mission({ logs: ['任務（危険）に成功した！', '経験点 +12／体力 -19'] }));
  assert.match(html, /経験点<b class="is-up">\+12<\/b>/);
  assert.match(html, /体力<b class="is-down">-19<\/b>/);
});

test('任務のあとに爆撃が来ても、任務の判は残り、爆撃は文で伝える', () => {
  const after = resolveBomb({ ...goOut(CALM), bomb: { choice: 0, hit: 0, at: 0 } }, 0, () => UNLUCKY);
  const html = renderResultStage(after.lastMission);
  assert.match(html, /rs-seal is-success/);
  assert.match(html, /<div>・爆撃が直撃した！体力 -\d+／ツキ -1<\/div>/); // 数字の表には入れない
});

test('休養と大空襲では、判を押さない', () => {
  assert.equal(reportOf(doRest(state(), () => UNLUCKY).lastMission), null);
  assert.equal(reportOf(mission({ logs: ['大空襲を生きのびた！', '第一波：なんとかかわした'] })), null);
  assert.equal(reportOf(null), null);
});

test('判を押す動きと音は、帰還の画面に替わったときだけ。開き直しと描き直しでは出さない', () => {
  const log = [];
  const root = { querySelector: () => ({ classList: { add: (name) => log.push(name) } }) };
  const show = createStampShow({ sound: { playBugle: (name) => log.push(name) } });
  const result = { screen: 'mission_result', lastMission: goOut(UNLUCKY).lastMission };
  show.sync(root, result);
  assert.deepEqual(log, []);
  show.sync(root, { screen: 'base' });
  show.sync(root, result);
  show.sync(root, result);
  assert.deepEqual(log, ['is-stamping', 'failure']);
});

test('判の音は、絵の判が紙に当たる時刻に鳴る', () => {
  Object.values(STAMP_SOUNDS).forEach(({ src }) => {
    const [path, version] = src.split('?v=');
    assert.equal(createHash('md5').update(read(path)).digest('hex').slice(0, 8), version, `${path}: tools/sound/stamp.py を実行してください`);
  });
  const [, length, wait] = read('style.css').toString().match(/\.is-stamping \.rs-seal \{ animation: rw-seal ([\d.]+)s ease-in ([\d.]+)s both/).map(Number);
  assert.equal(length + wait, Number(read('tools/sound/stamp.py').toString().match(/^HIT_AT = ([\d.]+)/m)[1]));
});
