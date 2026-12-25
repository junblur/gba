import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { createWashio, matchRankOf } from '../js/characters.js';
import { STATUS_DEFAULT, STATUS_INJURED } from '../js/config.js';
import { dueEvent, eventPage, GASPAR_SCENES, GASPAR_WEEKS, INTRO_SCENES, isEventDue, RESOLVE_CHANCE, RESOLVE_SCENES, SMOKE_ABILITY_CHANCE, SMOKE_AGAIN_CHANCE, SMOKE_SCENES, SMOKE_WEEKS, WASHIO_SCENES, WASHIO_WEEKS } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, doMission, doRest, nextEventPage, resolveBomb, selectFront, skipTalk, startStory } from '../js/flow.js';
import { battingBonus, pitchingBonus } from '../js/match_abilities.js';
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
  const scenes = Object.entries({ intro: INTRO_SCENES, gaspar: GASPAR_SCENES, washio: WASHIO_SCENES, resolve: RESOLVE_SCENES, smoke: SMOKE_SCENES })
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
  week: 20, team: [...createHeroAndTeam('前田', pos), createWashio('前田')], eventCounts: { gaspar: 1, washio: 3, smoke: 2 }, eventFlags: { washioNextWeek: 16 }, ...extra,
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

const smokeAt = (extra = {}) => start({ week: 6, ...extra, eventCounts: { gaspar: 1, washio: 1, ...extra.eventCounts }, eventFlags: extra.eventFlags ?? { washioNextWeek: 8 } });

test('最初の試合までに、泉水・堰口の愚痴に必ず居合わせる', () => {
  assert.ok(SMOKE_WEEKS.to < ROYAL_MATCH_SCHEDULE[0].week);
  [NEVER, () => 0, Math.random].forEach((rng) => {
    const state = start({ week: 1, screen: 'command' });
    playToFirstMatch(state, (now) => doMission(now, 'safe', rng), rng);
    assert.ok(state.eventCounts.smoke >= 1);
    assert.equal(state.eventCounts.gaspar, 1);
    assert.equal(state.screen, 'match_intro');
  });
});

test('一服すると士気が5、ツキの星が1つ増え、ふだんは能力を覚えない', () => {
  const state = finish(closeMissionResult(smokeAt(), () => SMOKE_ABILITY_CHANCE));
  assert.deepEqual([state.morale, state.luck, state.screen], [55, 3, 'base']);
  assert.deepEqual(heroAbilities(state), []);
  assert.equal(dueEvent({ ...state, week: 9 }, LUCKY), 'washio');
  const full = finish(meet(smokeAt({ morale: 98, luck: 10 })));
  assert.deepEqual([full.morale, full.luck], [100, 10]);
});

test('運がよければ、主人公だけが「紫煙の間合い」も覚え、読み込み直しても変わらない', () => {
  ['投', '遊'].forEach((pos) => {
    const opened = closeMissionResult(smokeAt({ team: createHeroAndTeam('前田', pos) }), () => SMOKE_ABILITY_CHANCE - 0.01);
    assert.equal(opened.event.isBonus, true);
    const state = finish(JSON.parse(JSON.stringify(opened)));
    assert.deepEqual([state.morale, state.luck], [55, 3]);
    assert.deepEqual(heroAbilities(state), ['shien']);
    assert.equal(state.team.filter(({ abilities }) => abilities.some(({ id }) => id === 'shien')).length, 1);
  });
});

test('一服は、ほかの出来事と同じ週には起きず、煙草をくわえるのは出ている人だけ', () => {
  assert.equal(dueEvent(smokeAt({ week: 8, eventCounts: { washio: 2 }, eventFlags: { washioNextWeek: 12, lastEventWeek: 8 } }), LUCKY), null);
  assert.equal(dueEvent(smokeAt({ week: 9, eventCounts: { washio: 2 }, eventFlags: { washioNextWeek: 12 } }), LUCKY), 'smoke');
  assert.equal(dueEvent(smokeAt({ week: 5 }), LUCKY), null);
  const lit = (page) => eventPage({ event: { id: 'smoke', step: 0, page } }).lit;
  assert.deepEqual([lit(0).length, lit(7).length, lit(8).length], [2, 2, 3]); // 主人公は、勧められてからくわえる
  const html = renderEventScreen(smokeAt({ event: { id: 'smoke', step: 0, page: 0 } }));
  assert.doesNotMatch(html, /tk-wreck|washio|hirata/);
});

test('「紫煙の間合い」は、得点圏の打席と投球で効く', () => {
  const [hero] = createHeroAndTeam('前田', '投');
  const smoker = { ...hero, abilities: [ABILITY_DEFS.shien] };
  const scene = { inning: 5, isScoring: true, lead: 0, tacticId: 'swing' };
  const batting = (now) => battingBonus({ team: [smoker], batter: smoker, pitcher: smoker, scene: now });
  const pitching = (now) => pitchingBonus({ team: [smoker], pitcher: smoker, scene: now });
  assert.deepEqual([batting(scene).bonus.meet, pitching(scene).bonus.control], [8, 8]);
  assert.deepEqual(batting(scene).labels, ['紫煙の間合い']);
  const calm = { ...scene, isScoring: false };
  assert.deepEqual([batting(calm).bonus.meet, pitching(calm).bonus.control], [0, 0]);
});

test('2回目の一服は、4週以上あけて、たまに起きる。3回目はない', () => {
  const first = finish(meet(smokeAt({ eventCounts: { washio: 3 }, eventFlags: { washioNextWeek: 6 } })));
  assert.equal(first.eventCounts.smoke, 1);
  assert.equal(dueEvent({ ...first, week: 9 }, LUCKY), null);
  assert.equal(dueEvent({ ...first, week: 10 }, () => SMOKE_AGAIN_CHANCE), null);
  assert.equal(dueEvent({ ...first, week: 10 }, () => SMOKE_AGAIN_CHANCE - 0.01), 'smoke');
  const again = closeMissionResult({ ...first, week: 20 }, LUCKY);
  assert.deepEqual([again.event.id, again.event.step], ['smoke', 1]);
  finish(again);
  assert.equal(again.eventCounts.smoke, 2);
  assert.equal(dueEvent({ ...again, week: 40 }, LUCKY), null);
});

test('「紫煙の間合い」を覚えていれば、2回目の一服では能力の話は出ない', () => {
  const opened = closeMissionResult(smokeAt(), LUCKY);
  assert.equal(opened.event.isBonus, true);
  const learnt = finish(opened);
  const again = closeMissionResult({ ...learnt, week: 20, eventCounts: { washio: 3, smoke: 1 } }, LUCKY);
  assert.deepEqual([again.event.id, again.event.isBonus], ['smoke', undefined]);
});

test('始まりは平田と出会い、部隊名を知って、ツキの星が1つ増え、戦線を選ぶ画面へ進む', () => {
  const state = startStory(start({ week: 1 }));
  assert.deepEqual([state.screen, state.event.id], ['event', 'intro']);
  const html = renderEventScreen(state);
  assert.match(html, /stage-depot/);
  assert.doesNotMatch(html, /tk-wreck/);
  const signs = INTRO_SCENES[0].pages.map((_, page) => eventPage({ event: { id: 'intro', step: 0, page } }).sign);
  const shownAt = signs.indexOf('第一補給隊');
  assert.match(INTRO_SCENES[0].pages[shownAt - 1].text, /うちの部隊にようこそッス！/);
  assert.ok(signs.slice(0, shownAt).every((sign) => sign === null));
  assert.ok(signs.slice(shownAt).every((sign) => sign === '第一補給隊')); // 出たあとは、立てたまま
  finish(JSON.parse(JSON.stringify(state)));
  finish(state);
  assert.deepEqual([state.screen, state.week, state.luck, state.event], ['command', 1, 3, null]);
  assert.equal(state.message, '前田（遊）、入隊完了！派遣先を選べ！');
  assert.equal(dueEvent({ ...state, week: 2 }, LUCKY), 'gaspar'); // 次は、ガスパルとの初対面
});

test('始まりの話は途中で飛ばせて、最後まで見たときと同じ結果になる', () => {
  const watched = finish(startStory(start({ week: 1 })));
  [0, 5, INTRO_SCENES[0].pages.length - 1].forEach((page) => {
    const state = startStory(start({ week: 1 }));
    for (let i = 0; i < page; i++) nextEventPage(state, NEVER);
    assert.match(renderEventScreen(state), /data-action="event-skip"/);
    assert.deepEqual(skipTalk(state), watched);
  });
});

test('どの会話も飛ばせて、もらえるもののページから、最後まで見たときと同じ結果になる', () => {
  const events = [
    ...WASHIO_SCENES.map((_, step) => ({ id: 'washio', step })),
    ...SMOKE_SCENES.map((_, step) => ({ id: 'smoke', step })),
    { id: 'smoke', step: 0, isBonus: true },
    { id: 'resolve', step: 0 },
    { id: 'gaspar', step: 0 },
  ];
  events.forEach((event) => {
    const open = () => start({ screen: 'event', event: { ...event, page: 0 }, eventCounts: { washio: 3, smoke: 2 } });
    const skipped = open();
    assert.match(renderEventScreen(skipped), /data-action="event-skip"/);
    skipTalk(skipped);
    assert.equal(skipped.screen, 'event');
    assert.match(eventPage(skipped).text, /助けた|加わった|覚えた|一服|打ち解けた/);
    assert.doesNotMatch(renderEventScreen(skipped), /event-skip/);
    const { event: atReward } = skipped;
    assert.deepEqual(skipTalk(skipped).event, atReward); // もう飛ばすものがない
    assert.deepEqual(finish(skipped), finish(open()));
  });
});

test('最初の任務か休養のあとに、平田がガスパルを紹介する。1回だけで、名簿は変わらない', () => {
  [(state, rng) => doMission(state, 'safe', rng), doRest].forEach((act) => {
    const state = start({ week: 1, stamina: 50 });
    const before = state.team.map(({ id }) => id);
    act(state, NEVER);
    meet(state);
    assert.deepEqual([state.week, state.screen, state.event.id], [GASPAR_WEEKS.from, 'event', 'gaspar']);
    const { luck } = state;
    assert.match(renderEventScreen(state), /stage-depot[\s\S]*img\/talk\/gaspar\.png/);
    finish(state);
    assert.deepEqual([state.screen, state.luck], ['base', luck + 1]);
    assert.deepEqual(state.team.map(({ id }) => id), before);
    assert.equal(dueEvent({ ...state, week: 3 }, LUCKY), null);
  });
  assert.ok(GASPAR_WEEKS.to < ROYAL_MATCH_SCHEDULE[0].week);
  const midway = (week) => start({ week, eventCounts: { washio: 3 } });
  assert.equal(dueEvent(midway(GASPAR_WEEKS.to), NEVER), 'gaspar'); // 途中のセーブでも、最初の試合までに起きる
  assert.equal(dueEvent(midway(GASPAR_WEEKS.to + 1), NEVER), null);
  assert.equal(dueEvent(start({ week: 2, team: start().team.filter(({ id }) => id !== 'gaspar') }), NEVER), null);
});
