import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { createWashio, matchRankOf } from '../js/characters.js';
import { STATUS_DEFAULT, STATUS_INJURED } from '../js/config.js';
import { dueEvent, eventPage, isEventDue, RESOLVE_CHANCE, RESOLVE_SCENES, WASHIO_SCENES, WASHIO_WEEKS } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, doMission, doRest, nextEventPage, resolveBomb, selectFront } from '../js/flow.js';
import { migrateState } from '../js/migrate.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { syncRoster } from '../js/roster.js';
import { renderBaseScreen, renderEventScreen } from '../js/ui.js';

const NEVER = () => 0.99;
const start = (scene = {}) => ({
  week: 5, food: 50, stamina: 100, luck: 2, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4,
  front: 'south', screen: 'base', visitedFronts: [], team: createHeroAndTeam('前田', '遊'), ...scene,
});
const meet = (state) => closeMissionResult(state, NEVER);
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const washioIn = ({ team }) => team.filter(({ id }) => id === 'washio');

// 試合の画面が出るまで1週ずつ進め、鷲尾を助けた週を返す
function playToFirstMatch(state, act, rng) {
  const weeks = [];
  const fronts = ['north', 'west', 'south', 'curse'];
  while (state.screen !== 'match_intro' && state.week <= ROYAL_MATCH_SCHEDULE[0].week) {
    if (state.screen === 'command') selectFront(state, fronts.shift());
    Object.assign(state, { stamina: 100, food: 50 });
    act(state, rng);
    if (state.screen === 'bomb') resolveBomb(state, 0, rng);
    closeMissionResult(state, rng);
    if (state.screen === 'event' && state.event.id === 'washio') weeks.push(state.week);
    finish(state);
  }
  return weeks;
}

test('最初の試合までに、決まった週に必ず3回起き、鷲尾が部隊に入る', () => {
  const acts = {
    safe: (state, rng) => doMission(state, 'safe', rng),
    danger: (state, rng) => doMission(state, 'danger', rng),
    rest: doRest,
  };
  Object.entries(acts).forEach(([name, act]) => {
    [NEVER, () => 0, Math.random].forEach((rng) => { // 爆撃なし・爆撃と帰還の延期が続く・運まかせ
      const state = start({ week: 1, screen: 'command' });
      assert.deepEqual(playToFirstMatch(state, act, rng), WASHIO_WEEKS, name);
      assert.deepEqual([state.week, state.screen, washioIn(state).length], [16, 'match_intro', 1]);
    });
  });
});

test('1回目は食糧、2回目はツキ、3回目で部隊に入る。それからは起きない', () => {
  const state = start({ week: 4 });
  finish(meet(state));
  assert.deepEqual([state.food, state.luck, state.screen, washioIn(state).length], [65, 2, 'base', 0]);
  state.week = 8;
  finish(meet(state));
  assert.deepEqual([state.food, state.luck, washioIn(state).length], [65, 3, 0]);
  state.week = 12;
  finish(meet(state));
  assert.equal(matchRankOf(washioIn(state)[0]), '飛曹');
  assert.equal(isEventDue({ ...state, week: 30 }), false);
});

test('週を過ぎたセーブでも起きるが、続けては起きない。呪い島では起きない', () => {
  const state = finish(meet(start({ week: 30 })));
  assert.deepEqual([31, 33, 34].map((week) => isEventDue({ ...state, week })), [false, false, true]);
  assert.equal(isEventDue(start({ week: 30, front: 'curse' })), false);
});

test('出来事のあとは、元の続き（試合や帰還）へ戻る', () => {
  const beforeMatch = meet(start({ week: 16 }));
  assert.equal(beforeMatch.screen, 'event');
  assert.equal(finish(beforeMatch).screen, 'match_intro');
  assert.equal(finish(meet(start({ tourWeeksLeft: 0 }))).screen, 'command');
});

test('どのページにも文があり、話す人は画面の中にいる', () => {
  const scenes = Object.entries({ washio: WASHIO_SCENES, resolve: RESOLVE_SCENES })
    .flatMap(([id, list]) => list.map((scene, step) => ({ id, scene, step })));
  scenes.forEach(({ id, scene, step }) => {
    for (let page = 0; page <= scene.pages.length; page++) {
      const { who, text, put, face, isLast } = eventPage({ event: { id, step, page } });
      assert.ok(text);
      assert.equal(isLast, page === scene.pages.length);
      assert.ok(!who || (put[who] && put[who] !== 'off'), `${id}の${step + 1}回目の${page + 1}ページ`);
      Object.values(face).forEach((name) => assert.ok(['base', 'smirk', 'kiai', 'shock', 'cry'].includes(name)));
    }
  });
});

test('場所と表情は、変わるまで前のページのまま続く', () => {
  const at = (page) => eventPage({ event: { step: 2, page } });
  assert.deepEqual([at(3).put.washio, at(3).face.washio], ['far', 'cry']);
  assert.deepEqual([at(4).put.washio, at(4).face.washio], ['stand', 'smirk']);
});

test('どの戦線の会話も、ある絵だけを使う', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  ['south', 'north', 'west', 'curse'].forEach((front) => {
    const html = renderEventScreen(start({ front, event: { id: 'washio', step: 0, page: 0 } }));
    assert.ok(html.includes(`stage-${front}`));
    const files = [...`${html}${css}`.matchAll(/img\/[\w/]+\.png/g)].map(([path]) => path);
    assert.ok(files.includes(`img/fronts/${front}.png`));
    files.forEach((path) => assert.ok(existsSync(new URL(`../${path}`, import.meta.url)), path));
  });
});

test('主人公も鷲尾なら、隊員のほうに名前の一文字が付き、読み込んでも変わらない', () => {
  const state = start({ week: 12, team: createHeroAndTeam('鷲尾', '遊'), eventCounts: { washio: 2 } });
  finish(meet(state));
  assert.equal(washioIn(state)[0].name, '鷲尾亮');
  const [loaded] = washioIn(syncRoster(JSON.parse(JSON.stringify({ ...state, royalMatch: null }))));
  assert.deepEqual([loaded.name, loaded.matchRank], ['鷲尾亮', '飛曹']);
});

test('「不死身」の隊員は負傷しにくい', () => {
  const tough = { id: 'washio', name: '鷲尾', pos: '外', status: STATUS_DEFAULT };
  const rolls = [0, 0, 0, 0, 0, 0.99, 0.2, 0.99, 0.99, 0.99]; // 報酬4つ・隊員・成長なし・負傷の判定
  const injured = (abilities) => {
    const queue = [...rolls];
    const state = start({ team: [{ ...tough, abilities }] });
    return doMission(state, 'danger', () => queue.shift() ?? 0.99).team[0].status === STATUS_INJURED;
  };
  assert.equal(injured([]), true);
  assert.equal(injured([{ id: 'fujimi', warEffect: { injuryRateMul: 0.5 } }]), false);
});

test('拠点には、主人公の立ち絵が出る', () => {
  const html = renderBaseScreen(start());
  assert.match(html, /stage-hero[^>]*>.*img\/talk\/hero\.png/);
  assert.doesNotMatch(html, /stage-chara/);
});

const withWashio = (pos, extra = {}) => start({
  week: 20, team: [...createHeroAndTeam('前田', pos), createWashio('前田')], eventCounts: { washio: 3 }, eventFlags: { washioNextWeek: 16 }, ...extra,
});
const LUCKY = () => 0;
const heroAbilities = ({ team }) => team.find(({ id }) => id === 'hero').abilities.map(({ id }) => id);

['投', '遊'].forEach((pos) => test(`鷲尾がいると、たまに起きる話で「死兵の意地」を1回だけ覚える（${pos}）`, () => {
  const state = closeMissionResult(withWashio(pos), LUCKY);
  assert.deepEqual([state.screen, state.event.id], ['event', 'resolve']);
  assert.doesNotMatch(renderEventScreen(state), /tk-wreck|tk-smoke/);
  finish(state);
  assert.equal(state.screen, 'base');
  assert.deepEqual(heroAbilities(state), ['shihei']);
  assert.equal(washioIn(state)[0].abilities.some(({ id }) => id === 'shihei'), false);
  assert.equal(dueEvent({ ...state, week: 60 }, LUCKY), null);
}));

test('「死兵の意地」の話は、確率どおりに、条件がそろったときだけ起きる', () => {
  assert.equal(dueEvent(withWashio('投'), () => RESOLVE_CHANCE - 0.001), 'resolve');
  assert.equal(dueEvent(withWashio('投'), () => RESOLVE_CHANCE), null);
  assert.equal(dueEvent(withWashio('投', { week: 15 }), LUCKY), null);
  assert.equal(dueEvent(withWashio('投', { team: createHeroAndTeam('前田', '投') }), LUCKY), null);
});

test('読み込んでも、ツキの星は10個まで残る', () => {
  assert.deepEqual([0, 5, 8, 10, 40].map((luck) => migrateState(start({ luck })).luck), [0, 5, 8, 10, 10]);
});
