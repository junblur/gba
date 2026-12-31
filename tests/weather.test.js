import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { battingBonus } from '../js/match_abilities.js';
import { ambienceFor } from '../js/ambience.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { rollError } from '../js/fielding_skill.js';
import { createRng } from '../js/rng.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep, ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { renderForecast, renderWeatherTag, weatherClass } from '../js/ui_weather.js';
import { rollGround } from '../js/park_traits.js';
import { duskOf, homerWind, isDusty, isTailwind, rollWeather, shiftWind, skyEffect, windParts, windText, windWord } from '../js/weather.js';

const wind = (over) => ({ sky: 'clear', from: 8, speed: 10, facing: 0, ...over });

test('外野へ吹けば追い風で本塁打が増え、本塁へ吹けば向かい風で減る', () => {
  // 外野が北の球場。南風は、外野へ吹く
  assert.deepEqual([windWord(wind()), windWord(wind({ from: 0 })), windWord(wind({ from: 12 })), windWord(wind({ from: 4 }))], ['追い風', '向かい風', '右翼への横風', '左翼への横風']);
  assert.deepEqual([homerWind(wind()), homerWind(wind({ from: 0 }))].map((rate) => rate.toFixed(2)), ['1.40', '0.60']);
  assert.ok(Math.abs(homerWind(wind({ from: 12 })) - 1) < 0.001);
  assert.equal(windWord(wind({ facing: 8 })), '向かい風'); // 同じ南風でも、外野が南なら向かい風
  assert.deepEqual([homerWind(wind({ speed: 1 })), homerWind(undefined), windWord(wind({ speed: 0 })), windText(wind({ speed: 6 }))], [1, 1, '無風', '南の風　六米']);
  assert.ok(windParts(wind({ from: 10 })).out > 0 && windParts(wind({ from: 10 })).side > 0);
});

test('天気は決まった割合で出て、雪は北嶺の球場だけに降る', () => {
  const { next } = createRng(7);
  const count = (team) => Array.from({ length: 4000 }, () => rollWeather(team, next)).reduce((sum, { sky }) => ({ ...sum, [sky]: (sum[sky] ?? 0) + 1 }), {});
  const [plain, north] = [count('近衛独立隊'), count('北嶺守備隊')];
  assert.ok(plain.clear > 1800 && plain.rain > 700 && !plain.snow && north.snow > 1400 && !north.rain);
  for (let i = 0; i < 500; i++) { const { speed, from } = rollWeather('鉄甲連隊', next); assert.ok(speed >= 0 && speed <= 10 && from >= 0 && from < 16); }
});

test('球場ごとに、風の強さ・よく吹く向き・雨の多さが違う', () => {
  const { next } = createRng(9);
  const look = (team) => {
    const all = Array.from({ length: 4000 }, () => rollWeather(team, next));
    const mean = (pick) => all.reduce((sum, weather) => sum + pick(weather), 0) / all.length;
    return { speed: mean(({ speed }) => speed), out: mean((weather) => windParts(weather).out), side: mean((weather) => Math.abs(windParts(weather).side)), wet: mean(({ sky }) => (sky === 'rain' || sky === 'snow' ? 1 : 0)) };
  };
  const [beach, north, jungle, yard, river] = ['第二遊撃隊', '北嶺守備隊', '鉄甲連隊', '近衛独立隊', '黒鉄大隊'].map(look);
  assert.ok(north.out < -3 && river.out > 3 && Math.abs(yard.out) < 0.3 && beach.side > Math.abs(beach.out) * 3);
  assert.ok(jungle.speed < 2.5 && north.speed > 5.5 && river.speed > 5.5 && jungle.wet > 0.4 && yard.wet < 0.27);
  const turned = (park) => { let far = 0; for (let i = 0; i < 2000; i++) { const m = { inningNum: 4, weather: wind({ park }) }; shiftWind(m, next); const gap = Math.abs(m.weather.from - 8); far += Math.min(gap, 16 - gap) > 3; } return far; };
  assert.ok(turned('近衛独立隊') > 800 && turned('黒鉄大隊') === 0);
  assert.match(renderForecast(rollWeather('北嶺守備隊', next)), /北颪/);
  assert.doesNotMatch(renderForecast(rollWeather(undefined, next)), /wx-park-line|undefined/); // 対戦など、決まった球場でないとき
});

test('雨と雪では、失策と四球が増える', () => {
  assert.ok(skyEffect({ sky: 'rain' }).errors > skyEffect({ sky: 'snow' }).errors && skyEffect({ sky: 'snow' }).errors > 1);
  assert.deepEqual([skyEffect({ sky: 'clear' }), skyEffect(undefined)], [{ errors: 1, walks: 0 }, { errors: 1, walks: 0 }]);
  const errors = (slip) => { const { next } = createRng(3); return Array.from({ length: 8000 }, () => rollError([{ name: '甲', pos: '遊' }], next, { slip })).filter(Boolean).length; };
  assert.ok(errors(1.5) > errors(1) * 1.3);
});

test('風は、4回・7回・10回の始まりに1回だけ変わり、天気は変わらない', () => {
  const m = (inningNum) => ({ inningNum, weather: wind({ sky: 'rain' }), notices: [] });
  const changed = (inningNum) => { const match = m(inningNum); shiftWind(match, () => 0); return match.weather.speed !== 10; };
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(changed), [4, 7, 10]);
  const match = m(4);
  shiftWind(match, () => 0);
  const { weather } = match;
  shiftWind(match, () => 0.99);
  assert.deepEqual(match.weather, weather);
  assert.deepEqual([weather.sky, match.notices.length], ['rain', 1]);
  const { next } = createRng(1);
  for (let i = 0; i < 400; i++) { const one = { inningNum: 4, weather: rollWeather('鉄甲連隊', next) }; shiftWind(one, next); assert.ok(one.weather.speed >= 0 && one.weather.speed <= 10 && one.weather.from >= 0 && one.weather.from < 16); }
  assert.doesNotThrow(() => shiftWind({ inningNum: 4 })); // 前のセーブ
});

test('本当の試合で、天気が最後まで残り、画面に出て、雨なら雨の音が流れる', () => {
  for (const { week } of ROYAL_MATCH_SCHEDULE) for (let i = 0; i < 6; i++) {
    const state = ensureNineMembers({ week, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
    const prep = createStoryPrep(state);
    const m = createRoyalMatchState(state, null, prep);
    state.royalMatch = m;
    assert.deepEqual([m.weather.sky, m.weather.facing], [prep.weather.sky, prep.weather.facing]);
    for (let turn = 0; turn < 400 && !m.done; turn++) applyMatchTactic(state, m, m.tactics[turn % 4]?.id ?? 'auto_def');
    assert.equal(m.weather.sky, prep.weather.sky);
    assert.doesNotMatch(`${renderWeatherTag(m.weather)}${renderForecast(m.weather)}`, /undefined|NaN/);
    assert.equal(ambienceFor({ screen: 'royal_match', royalMatch: m }) === 'rain', m.weather.sky === 'rain');
  }
  assert.deepEqual([renderWeatherTag(undefined), renderForecast(undefined), weatherClass(undefined)], ['', '', '']);
});

test('雨中行軍は雨でも失策が増えず、風読ミは追い風で打力が上がり、向かい風でも減らない', () => {
  const errors = (ids, slip) => { const { next } = createRng(3); return Array.from({ length: 8000 }, () => rollError([{ name: '甲', pos: '遊', abilities: ids.map((id) => ABILITY_DEFS[id]) }], next, { slip })).filter(Boolean).length; };
  assert.equal(errors(['rain_march'], 1.5), errors(['rain_march'], 1));
  assert.deepEqual([homerWind(wind({ from: 0 }), true), homerWind(wind(), true)], [1, 1.4]);
  const scene = { inning: 5, isScoring: false, hasRunner: false, isOnThird: false, outs: 0, lead: 1, facedCount: 9, conditions: {}, runnerCount: 0 };
  const batter = { name: '甲', pos: '一', abilities: [ABILITY_DEFS.wind_reader] };
  const power = (isTail) => battingBonus({ team: [batter], batter, pitcher: null, scene: { ...scene, isTailwind: isTail } }).bonus.power ?? 0;
  assert.deepEqual([power(false), power(true)], [0, 12]);
  assert.deepEqual([isTailwind(wind()), isTailwind(wind({ from: 0 })), isTailwind(wind({ speed: 1 })), isTailwind(undefined)], [true, false, false, false]);
});

test('砂塵は、かわいた球場の、雨でない強い風の日だけ舞う。舞い始めと収まりを、紙で知らせる', () => {
  const at = (over) => isDusty({ sky: 'clear', speed: 8, from: 0, facing: 0, park: '黒鉄大隊', ...over });
  assert.deepEqual([at({}), at({ park: '第二遊撃隊' }), at({ speed: 5 }), at({ sky: 'rain' }), at({ park: '近衛独立隊' }), isDusty(undefined)], [true, true, false, false, false, false]);
  assert.ok(skyEffect({ sky: 'clear', speed: 8, park: '黒鉄大隊' }).errors > 1);
  assert.equal(rollGround('黒鉄大隊', 0, () => 0.03, true).gloss, '砂ぼこりで見えない');
  assert.equal(rollGround('黒鉄大隊', 0, () => 0.03, false), null);
  const m = { inningNum: 4, weather: { sky: 'clear', speed: 5, from: 0, facing: 0, park: '黒鉄大隊' } };
  shiftWind(m, () => 0.99);
  assert.equal(m.notices[0].title, '砂塵、舞フ');
  assert.match(weatherClass({ sky: 'clear', speed: 8, park: '黒鉄大隊' }, { inningNum: 9 }), /wx-dust dusk-2/);
});

test('日は、7回から傾く。延長は薄暮になる', () => {
  assert.deepEqual([1, 6, 7, 8, 9, 10, 12].map((inningNum) => duskOf({ inningNum })), [0, 0, 1, 1, 2, 3, 3]);
});
