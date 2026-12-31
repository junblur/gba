import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { rollRareAbility } from '../js/ability_awards.js';
import { createHayase, createWashio, matchRankOf } from '../js/characters.js';
import { RARE_MISSION_ABILITY, STATUS_DEFAULT, STATUS_INJURED } from '../js/config.js';
import { BOND_WEEKS, DASH_ABILITY_CHANCE, DASH_THIRD_CHANCE, DASH_THIRD_WEEK, dueEvent as dueAny, eventPage, GASPAR_WEEKS, isEventDue, KURODA_WEEKS, MANZAI_CHANCE, RESOLVE_CHANCE, SAEKI_WEEKS, SMOKE_ABILITY_CHANCE, SMOKE_AGAIN_CHANCE, SMOKE_WEEKS, TRADE_WEEKS, WASHIO_WEEKS } from '../js/events.js';
import { DASH_SCENES, HAYASE_SCENES, TRADE_SCENES } from '../js/hayase_scenes.js';
import { MANZAI_HIT_CHANCE, MANZAI_SCENES } from '../js/manzai_scenes.js';
import { BOND_SCENES, GASPAR_SCENES, INTRO_SCENES, KURODA_SCENES, SAEKI_SCENES } from '../js/meeting_scenes.js';
import { RESOLVE_SCENES, WASHIO_SCENES } from '../js/rescue_scenes.js';
import { SMOKE_SCENES } from '../js/smoke_scenes.js';
import { closeMissionResult, createHeroAndTeam, doMission, doRest, ensureNineMembers, nextEventPage, resolveBomb, selectFront, skipTalk, startStory } from '../js/flow.js';
import { ensureBench } from '../js/bench.js';
import { autoLineup } from '../js/lineup.js';
import { useItem } from '../js/items.js';
import { battingBonus, pitchingBonus } from '../js/match_abilities.js';
import { migrateState } from '../js/migrate.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { syncRoster } from '../js/roster.js';
import { renderBaseScreen, renderEventScreen } from '../js/ui.js';

const NEVER = () => 0.99;
// 食べ物・拾い物・ヒル・煙草の話は何度でも、ほかに何もないときに起きるので、ここでは数えない（それぞれのテストで確かめる）
const dueEvent = (state, rng) => {
  const id = dueAny(state, rng);
  return ['food', 'find', 'leech', 'nicotine'].includes(id) ? null : id;
};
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

test('週を過ぎたセーブでも起きるが、続けては起きない。鬼哭島では起きない', () => {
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
  const scenes = Object.entries({ intro: INTRO_SCENES, kuroda: KURODA_SCENES, gaspar: GASPAR_SCENES, saeki: SAEKI_SCENES, bond: BOND_SCENES, hayase: HAYASE_SCENES, trade: TRADE_SCENES, washio: WASHIO_SCENES, resolve: RESOLVE_SCENES, dash: DASH_SCENES, smoke: SMOKE_SCENES })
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
  const rolls = [0, 0, 0, 0, 0, 0, 0, 0.99, 0.2, 0.99, 0.99, 0.99]; // 任務の成否・ツキ・報酬4つ・隊員・成長なし・負傷の判定
  const injured = (abilities) => {
    const queue = [...rolls];
    const state = start({ team: [{ ...tough, abilities }] });
    return doMission(state, 'danger', () => queue.shift() ?? 0.99).team[0].status === STATUS_INJURED;
  };
  assert.equal(injured([]), true);
  assert.equal(injured([{ id: 'fujimi', warEffect: { injuryRateMul: 0.5 } }]), false);
});

test('鷲尾は「不死身」を持たずに入り、40週目からの任務で、まれに1回だけ覚える', () => {
  const washio = createWashio('前田');
  assert.deepEqual(washio.abilities, []);
  const roll = (week, team, value) => rollRareAbility({ week, team }, () => value);
  const { fromWeek, chance } = RARE_MISSION_ABILITY;
  assert.equal(fromWeek, 40);
  assert.equal(roll(fromWeek - 1, [washio], 0), null);
  assert.equal(roll(fromWeek, [washio], chance), null);
  assert.equal(roll(fromWeek, createHeroAndTeam('前田', '遊'), 0), null);
  assert.equal(roll(fromWeek, [{ ...washio, abilities: [ABILITY_DEFS.fujimi] }], 0), null);

  // 1か所だけ 0 が出る運を順に試し、任務の結果まで届くことを確かめる
  const learnt = (week) => Array.from({ length: 40 }, (_, lucky) => {
    let calls = 0;
    return doMission(start({ week, team: [createWashio('前田')] }), 'safe', () => (calls++ === lucky ? 0 : 0.99));
  }).filter(({ team }) => team[0].abilities.some(({ id }) => id === 'fujimi'));
  assert.equal(learnt(fromWeek - 1).length, 0);
  assert.deepEqual(learnt(fromWeek).map(({ lastMission }) => lastMission.gainedAbility.ability.id), ['fujimi']);
});

test('拠点には、主人公の立ち絵が出る', () => {
  const html = renderBaseScreen(start());
  assert.match(html, /stage-hero[^>]*>.*img\/talk\/hero\.png/);
  assert.doesNotMatch(html, /stage-chara/);
});

const withWashio = (pos, extra = {}) => start({
  week: 20, team: [...createHeroAndTeam('前田', pos), createWashio('前田')], eventCounts: { manzai: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, mud: 1, shield: 1, ride: 1, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, cargo: 1, washio: 3, smoke: 2, taicho_meet: 1 }, eventFlags: { washioNextWeek: 16 }, ...extra,
});
const LUCKY = () => 0;
const heroAbilities = ({ team }) => team.find(({ id }) => id === 'hero').abilities.map(({ id }) => id);

['投', '遊'].forEach((pos) => test(`鷲尾がいると、たまに起きる話で「九死一生」を1回だけ覚える（${pos}）`, () => {
  const state = closeMissionResult(withWashio(pos), LUCKY);
  assert.deepEqual([state.screen, state.event.id], ['event', 'resolve']);
  assert.doesNotMatch(renderEventScreen(state), /tk-wreck|tk-smoke/);
  finish(state);
  assert.equal(state.screen, 'base');
  assert.deepEqual(heroAbilities(state), ['shihei']);
  assert.equal(washioIn(state)[0].abilities.some(({ id }) => id === 'shihei'), false);
  assert.equal(dueEvent({ ...state, week: 60 }, LUCKY), null);
}));

test('「九死一生」の話は、確率どおりに、条件がそろったときだけ起きる', () => {
  assert.equal(dueEvent(withWashio('投'), () => RESOLVE_CHANCE - 0.001), 'resolve');
  assert.equal(dueEvent(withWashio('投'), () => RESOLVE_CHANCE), null);
  assert.equal(dueEvent(withWashio('投', { week: 15 }), LUCKY), null);
  assert.equal(dueEvent(withWashio('投', { team: createHeroAndTeam('前田', '投') }), LUCKY), null);
});

test('読み込んでも、ツキの星は10個まで残る', () => {
  assert.deepEqual([0, 5, 8, 10, 40].map((luck) => migrateState(start({ luck })).luck), [0, 5, 8, 10, 10]);
});

const smokeAt = (extra = {}) => start({ week: 6, ...extra, eventCounts: { manzai: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, mud: 1, shield: 1, ride: 1, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, washio: 1, ...extra.eventCounts }, eventFlags: extra.eventFlags ?? { washioNextWeek: 8 } });

test('最初の試合までに、泉水・堰口の愚痴に必ず居合わせる', () => {
  assert.ok(SMOKE_WEEKS.to < ROYAL_MATCH_SCHEDULE[0].week);
  [NEVER, () => 0, Math.random].forEach((rng) => {
    const state = start({ week: 1, screen: 'command' });
    playToFirstMatch(state, (now) => doMission(now, 'safe', rng), rng);
    assert.ok(state.eventCounts.smoke >= 1);
    assert.equal(state.eventCounts.kuroda, 1);
    assert.equal(state.eventCounts.gaspar, 1);
    assert.equal(state.eventCounts.saeki, 1);
    assert.equal(state.eventCounts.bond, 1);
    assert.equal(state.eventCounts.hayase, 1);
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

test('運がよければ、主人公だけが「紫煙一服」も覚え、読み込み直しても変わらない', () => {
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

test('「紫煙一服」は、得点圏の打席と投球で効く', () => {
  const [hero] = createHeroAndTeam('前田', '投');
  const smoker = { ...hero, abilities: [ABILITY_DEFS.shien] };
  const scene = { inning: 5, isScoring: true, lead: 0, tacticId: 'swing' };
  const batting = (now) => battingBonus({ team: [smoker], batter: smoker, pitcher: smoker, scene: now });
  const pitching = (now) => pitchingBonus({ team: [smoker], pitcher: smoker, scene: now });
  assert.deepEqual([batting(scene).bonus.meet, pitching(scene).bonus.control], [8, 8]);
  assert.deepEqual(batting(scene).labels, ['紫煙一服']);
  const calm = { ...scene, isScoring: false };
  assert.deepEqual([batting(calm).bonus.meet, pitching(calm).bonus.control], [0, 0]);
});

test('2回目の一服は、4週以上あけて、たまに起きる。3回目はない', () => {
  const first = finish(meet(smokeAt({ eventCounts: { washio: 3, taicho_meet: 1 }, eventFlags: { washioNextWeek: 6, taichoNextWeek: 999 } })));
  assert.equal(first.eventCounts.smoke, 1);
  assert.equal(dueEvent({ ...first, week: 9 }, LUCKY), null);
  assert.equal(dueEvent({ ...first, week: 10 }, () => SMOKE_AGAIN_CHANCE), null);
  assert.equal(dueEvent({ ...first, week: 10 }, () => SMOKE_AGAIN_CHANCE - 0.01), 'smoke');
  const again = closeMissionResult({ ...first, week: 20 }, LUCKY);
  assert.deepEqual([again.event.id, again.event.step], ['smoke', 1]);
  finish(again);
  assert.equal(again.eventCounts.smoke, 2);
  assert.equal(dueEvent({ ...again, week: 35 }, LUCKY), null);
});

test('「紫煙一服」を覚えていれば、2回目の一服では能力の話は出ない', () => {
  const opened = closeMissionResult(smokeAt(), LUCKY);
  assert.equal(opened.event.isBonus, true);
  const learnt = finish(opened);
  const again = closeMissionResult({ ...learnt, week: 20, eventCounts: { washio: 3, smoke: 1, taicho_meet: 1 } }, LUCKY);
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
  assert.equal(dueEvent({ ...state, week: 2 }, LUCKY), 'kuroda'); // 次は、黒田軍曹との初対面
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
    { id: 'kuroda', step: 0 },
    { id: 'gaspar', step: 0 },
    { id: 'saeki', step: 0 },
    { id: 'bond', step: 0 },
    { id: 'hayase', step: 0 },
    { id: 'trade', step: 0 },
    ...DASH_SCENES.map((_, step) => ({ id: 'dash', step })),
    { id: 'dash', step: 2, isBonus: true },
  ];
  events.forEach((event) => {
    const open = () => start({ screen: 'event', event: { ...event, page: 0 }, eventCounts: { washio: 3, smoke: 2, taicho_meet: 1 } });
    const skipped = open();
    assert.match(renderEventScreen(skipped), /data-action="event-skip"/);
    skipTalk(skipped);
    assert.equal(skipped.screen, 'event');
    assert.match(eventPage(skipped).text, /助けた|加わった|覚えた|一服|打ち解けた|もらった|走りこんだ|教わった|沸き立った|出会った/);
    assert.doesNotMatch(renderEventScreen(skipped), /event-skip/);
    const { event: atReward } = skipped;
    assert.deepEqual(skipTalk(skipped).event, atReward); // もう飛ばすものがない
    assert.deepEqual(finish(skipped), finish(open()));
  });
});

test('黒田軍曹の次の週に、平田がガスパルを紹介する。1回だけで、名簿は変わらない', () => {
  [(state, rng) => doMission(state, 'safe', rng), doRest].forEach((act) => {
    const state = start({ week: 2, stamina: 50, eventCounts: { kuroda: 1 } });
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
  const midway = (week) => start({ week, eventCounts: { kuroda: 1, washio: 3 } });
  assert.equal(dueEvent(midway(GASPAR_WEEKS.to), NEVER), 'gaspar'); // 途中のセーブでも、最初の試合までに起きる
  assert.notEqual(dueEvent(midway(GASPAR_WEEKS.to + 1), NEVER), 'gaspar');
  assert.equal(dueEvent(start({ week: 3, eventCounts: { kuroda: 1 }, team: start().team.filter(({ id }) => id !== 'gaspar') }), NEVER), null);
});

test('最初の試合の直前に、補給先の早瀬に申し込まれ、士気が5上がって試合になる', () => {
  const [{ week, enemyTeam }] = ROYAL_MATCH_SCHEDULE;
  const at = (extra = {}) => start({ week, eventCounts: { manzai: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, mud: 1, shield: 1, ride: 1, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, cargo: 1, smoke: 2, taicho_meet: 1, washio: 3 }, ...extra });
  const state = meet(at({ eventFlags: { lastEventWeek: week } })); // 同じ週にほかの出来事があっても起きる
  assert.deepEqual([state.screen, state.event.id], ['event', 'hayase']);
  assert.match(renderEventScreen(state), /img\/talk\/hayase\.png/);
  assert.equal(eventPage({ event: { id: 'hayase', step: 0, page: 2 } }).sign, enemyTeam);
  finish(state);
  assert.deepEqual([state.screen, state.morale], ['match_intro', 55]);
  assert.equal(dueEvent(state, LUCKY), null); // 1回だけ
  [week - 1, week + 1].forEach((other) => assert.equal(dueEvent(at({ week: other }), NEVER), null));
  assert.notEqual(dueEvent(at({ week: ROYAL_MATCH_SCHEDULE[1].week }), NEVER), 'hayase');
  const skipped = skipTalk(meet(at()));
  assert.equal(finish(skipped).screen, 'match_intro');
});

const afterFirstMatch = (extra = {}) => ensureBench(ensureNineMembers(start({
  week: TRADE_WEEKS.from, eventCounts: { manzai: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, mud: 1, shield: 1, ride: 1, kuroda: 1, gaspar: 1, saeki: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1 }, team: [...createHeroAndTeam('前田', '投'), createWashio('前田')], ...extra,
})));

test('第1戦と第2戦の間に、補充兵1人と入れ替わりで早瀬が入る。人数と、選手が決めた打順は変わらない', () => {
  assert.ok(ROYAL_MATCH_SCHEDULE[0].week < TRADE_WEEKS.from && TRADE_WEEKS.to < ROYAL_MATCH_SCHEDULE[1].week);
  const state = afterFirstMatch();
  state.savedLineup = autoLineup(state.team);
  const before = structuredClone(state);
  const leaving = before.team.find(({ id }) => id.startsWith('mob_'));
  meet(state);
  assert.deepEqual([state.screen, state.event.id], ['event', 'trade']);
  assert.match(renderEventScreen(state), /img\/talk\/recruit\.png[\s\S]*img\/talk\/hayase_own\.png/);
  finish(state);
  assert.equal(state.screen, 'base');
  assert.equal(state.team.length, before.team.length);
  assert.deepEqual(state.team.map(({ id }) => id), [...before.team.map(({ id }) => id).filter((id) => id !== leaving.id), 'hayase']);
  assert.deepEqual(state.savedLineup.order, before.savedLineup.order.map((id) => (id === leaving.id ? 'hayase' : id)));
  const reloaded = syncRoster(JSON.parse(JSON.stringify(ensureBench(ensureNineMembers(state)))));
  assert.equal(reloaded.team.length, before.team.length); // 去った補充兵は戻らない
  assert.equal(reloaded.team.filter(({ id }) => id === 'hayase').length, 1);
  assert.notEqual(dueEvent({ ...state, week: TRADE_WEEKS.from + 5 }, NEVER), 'trade'); // 着任は1回だけ
});

test('早瀬の着任は、決まった週のあいだに必ず起き、早すぎたり、第2戦を過ぎたりしたら起きない', () => {
  const dueAt = (week, extra) => dueEvent(afterFirstMatch({ week, ...extra }), NEVER);
  assert.deepEqual([TRADE_WEEKS.from - 1, TRADE_WEEKS.from, TRADE_WEEKS.to, TRADE_WEEKS.to + 1].map((week) => dueAt(week) === 'trade'), [false, true, true, false]);
  const heroHayase = afterFirstMatch({ team: createHeroAndTeam('早瀬', '遊') });
  finish(meet(heroHayase));
  assert.equal(heroHayase.team.find(({ id }) => id === 'hayase').name, '早瀬駿');
});

const withHayase = (pos, extra = {}) => start({
  week: 50, eventCounts: { manzai: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, mud: 1, shield: 1, ride: 1, kuroda: 1, gaspar: 1, saeki: 1, hayase: 1, trade: 1, washio: 3, smoke: 2, taicho_meet: 1, resolve: 1 },
  team: [...createHeroAndTeam('前田', pos), createHayase('前田')], ...extra,
});

['遊', '投'].forEach((pos) => test(`早瀬と走る3回目は、40週目から低い確率で起き、主人公はさらに低い確率で「神速」を覚える（${pos}）`, () => {
  const state = withHayase(pos);
  const before = heroAbilities(state);
  finish(meet(state)); // 1・2回目は、運に関係なく起きる
  assert.deepEqual([state.eventCounts.dash, state.morale, heroAbilities(state)], [1, 55, before]);
  assert.equal(dueEvent({ ...state, week: 53 }, () => 0), null); // 4週はあける
  state.week = 54;
  finish(meet(state));
  assert.deepEqual([state.eventCounts.dash, state.luck, heroAbilities(state)], [2, 3, before]);
  state.week = 58;
  assert.equal(dueEvent(state, () => DASH_THIRD_CHANCE), null);
  assert.equal(dueEvent(state, () => DASH_THIRD_CHANCE - 0.001), 'dash');
  assert.deepEqual([DASH_THIRD_WEEK - 1, DASH_THIRD_WEEK].map((week) => dueEvent({ ...state, week, eventFlags: {}, eventCounts: { ...state.eventCounts, march: 1, snow: 1 } }, () => 0) === 'dash'), [false, true]);

  const unlucky = structuredClone(state);
  const rolls = [0, DASH_ABILITY_CHANCE]; // 話は起きるが、能力は覚えない
  finish(closeMissionResult(unlucky, () => rolls.shift() ?? 0.99));
  assert.deepEqual([unlucky.eventCounts.dash, heroAbilities(unlucky)], [3, before]);
  assert.ok(unlucky.team.find(({ id }) => id === 'hayase').abilities.some(({ id }) => id === 'idaten'));

  finish(closeMissionResult(state, () => 0));
  assert.deepEqual(heroAbilities(state), [...before, 'shinsoku']);
  assert.ok(state.team.slice(1).every(({ abilities = [] }) => !abilities.some(({ id }) => id === 'shinsoku')));
  assert.equal(dueEvent({ ...state, week: 70 }, () => 0), null);
}));

test('早瀬と走るたびに、早瀬本人も強くなる。1回目は走力、2回目は巧打、3回目は「韋駄天」', () => {
  const profileOf = ({ team }) => {
    const { speed, meet, abilities } = team.find(({ id }) => id === 'hayase');
    return [speed, meet, abilities.map(({ id }) => id)];
  };
  const state = withHayase('遊');
  const [speed, meetStat, abilities] = profileOf(state);
  finish(meet(state));
  assert.deepEqual(profileOf(state), [speed + 4, meetStat, abilities]);
  finish(meet(Object.assign(state, { week: 54 })));
  assert.deepEqual(profileOf(state), [speed + 4, meetStat + 4, abilities]);
  finish(closeMissionResult(Object.assign(state, { week: 58 }), () => 0));
  assert.deepEqual(profileOf(state), [speed + 4, meetStat + 4, [...abilities, 'idaten']]);
});

test('早瀬と走る話の1・2回目は、着任が遅れても、第2戦までに必ず起きる', () => {
  const dashWeeks = (from, rng) => {
    const state = afterFirstMatch({ week: from, eventCounts: { manzai: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, mud: 1, shield: 1, ride: 1, kuroda: 1, gaspar: 1, saeki: 1, hayase: 1, washio: 3, smoke: 1, taicho_meet: 1 } });
    const weeks = [];
    for (; state.week < ROYAL_MATCH_SCHEDULE[1].week; state.week += 1) {
      closeMissionResult(state, rng);
      if (state.event?.id === 'dash' && state.event.step < 2) weeks.push(state.week);
      finish(state);
    }
    return weeks;
  };
  [NEVER, () => 0].forEach((rng) => { // 2回目の一服と重なっても、ずれない
    assert.deepEqual([20, 33, 37].map((from) => dashWeeks(from, rng)), [[24, 28], [37, 39], [38, 39]]);
  });
});

test('早瀬がいなければ、走る話は起きない。もう神速を覚えていても、3回目で早瀬は強くなる', () => {
  const lucky = () => 0;
  assert.equal(dueEvent({ ...withHayase('遊'), team: createHeroAndTeam('前田', '遊') }, lucky), null);
  const learnt = withHayase('遊');
  learnt.eventCounts.dash = 2;
  learnt.team[0].abilities = [ABILITY_DEFS.shinsoku];
  finish(closeMissionResult(learnt, lucky));
  assert.equal(heroAbilities(learnt).filter((id) => id === 'shinsoku').length, 1);
  assert.ok(learnt.team.find(({ id }) => id === 'hayase').abilities.some(({ id }) => id === 'idaten'));
});

test('最初の試合までに、平田から体力が回復する握り飯を2つもらい、道具袋から食べられる', () => {
  assert.ok(BOND_WEEKS.to < ROYAL_MATCH_SCHEDULE[0].week);
  const at = (week) => start({ week, stamina: 50, items: [{ id: 'enemy_ration', qty: 1 }], eventCounts: { manzai: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, mud: 1, shield: 1, ride: 1, kuroda: 1, gaspar: 1, saeki: 1, smoke: 2, taicho_meet: 1, washio: 3 } });
  assert.deepEqual([9, 10, 15, 16].map((week) => dueEvent(at(week), NEVER)), [null, 'bond', 'bond', 'hayase']);
  const state = finish(meet(at(10)));
  assert.deepEqual(state.items, [{ id: 'enemy_ration', qty: 1 }, { id: 'onigiri', qty: 2 }]);
  assert.equal(dueEvent({ ...state, week: 11 }, NEVER), null); // 1回だけ
  const { stamina, luck } = state;
  assert.ok(useItem(state, 'onigiri').ok);
  assert.deepEqual([state.stamina, state.luck, state.items.at(-1)], [stamina + 20, luck, { id: 'onigiri', qty: 1 }]);
});

test('最初の任務か休養のあとに、平田が黒田軍曹を紹介する。1回だけで、士気が5上がる', () => {
  [(state, rng) => doMission(state, 'safe', rng), doRest].forEach((act) => {
    const state = start({ week: 1, stamina: 50 });
    act(state, NEVER);
    meet(state);
    assert.deepEqual([state.week, state.screen, state.event.id], [KURODA_WEEKS.from, 'event', 'kuroda']);
    const { morale } = state;
    finish(state);
    assert.deepEqual([state.screen, state.morale, state.eventCounts.kuroda], ['base', morale + 5, 1]);
    assert.equal(dueEvent({ ...state, week: GASPAR_WEEKS.from }, NEVER), 'gaspar');
  });
  const midway = (week) => dueEvent(start({ week, eventCounts: { gaspar: 1, bond: 1, smoke: 2, taicho_meet: 1, washio: 3 } }), NEVER);
  assert.deepEqual([KURODA_WEEKS.to, ROYAL_MATCH_SCHEDULE[0].week].map(midway), ['kuroda', 'hayase']); // 途中のセーブでも、最初の試合までに起きる
});

test('最初の4週間の任務から戻ると、佐伯が落とした写真を拾い、食糧を10もらう。1回だけ起きる', () => {
  const at = (week, extra) => start({ week, eventCounts: { manzai: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, mud: 1, shield: 1, ride: 1, kuroda: 1, gaspar: 1, bond: 1, smoke: 2, taicho_meet: 1, washio: 3 }, ...extra });
  assert.deepEqual([4, 5, 15, 16].map((week) => dueEvent(at(week), NEVER)), [null, 'saeki', 'saeki', 'hayase']);
  assert.equal(SAEKI_WEEKS.from, 5);
  const state = meet(at(5));
  assert.match(renderEventScreen(state), /img\/talk\/saeki\.png[\s\S]*img\/talk\/photo\.png/);
  finish(state);
  assert.deepEqual([state.food, state.eventCounts.saeki], [60, 1]);
  assert.equal(dueEvent({ ...state, week: 6 }, NEVER), null);
});

test('写真は、落としてから佐伯がしまうまで見え、ほかの会話には出ない', () => {
  const photos = [...SAEKI_SCENES[0].pages.keys(), SAEKI_SCENES[0].pages.length].map((page) => eventPage({ event: { id: 'saeki', step: 0, page } }).photo);
  assert.deepEqual([photos[0], photos[1], photos[2], photos[6], photos.at(-1)], [null, 'ground', 'hero', 'saeki', null]);
  assert.doesNotMatch(renderEventScreen(start({ event: { id: 'bond', step: 0, page: 0 } })), /tk-photo/);
});

const manzaiAt = (extra = {}) => start({ week: 7, stamina: 50, luck: 3, eventCounts: { kuroda: 1, gaspar: 1, saeki: 1, bond: 1, cargo: 1, smoke: 2, taicho_meet: 1, washio: 3 }, ...extra });
const playManzai = (scene, isHit) => {
  const rolls = [0, isHit ? MANZAI_HIT_CHANCE - 0.001 : MANZAI_HIT_CHANCE]; // 起きるか・ウケるか
  const state = closeMissionResult(scene, () => rolls.shift() ?? 0.99);
  return finish(JSON.parse(JSON.stringify(state))); // 途中で読み込み直しても、結果は変わらない
};
const staminaAndLuck = ({ stamina, luck }) => [stamina, luck];

test('漫才は、7週目からたまに起きる。大ウケなら体力とツキが増え、だだすべりなら減る', () => {
  assert.deepEqual([dueEvent(manzaiAt({ week: 6 }), LUCKY), dueEvent(manzaiAt(), LUCKY), dueEvent(manzaiAt(), () => MANZAI_CHANCE)], [null, 'manzai', null]);
  const play = (extra, isHit) => staminaAndLuck(playManzai(manzaiAt(extra), isHit));
  assert.deepEqual([play({}, true), play({}, false)], [[60, 4], [45, 2]]);
  assert.deepEqual([play({ stamina: 95, luck: 10 }, true), play({ stamina: 3, luck: 0 }, false)], [[100, 10], [1, 0]]);
});

test('2回目の漫才は、4週以上あけて佐伯に見せる。すべっても、ツキは減らない', () => {
  const second = () => ({ ...playManzai(manzaiAt(), true), stamina: 50, luck: 3 });
  assert.deepEqual([10, 11].map((week) => dueEvent({ ...second(), week }, LUCKY)), [null, 'manzai']);
  assert.match(renderEventScreen(closeMissionResult({ ...second(), week: 11 }, LUCKY)), /img\/talk\/saeki\.png/);
  const [hit, miss] = [true, false].map((isHit) => playManzai({ ...second(), week: 11 }, isHit));
  assert.deepEqual([staminaAndLuck(hit), staminaAndLuck(miss)], [[60, 4], [45, 3]]);
});

test('3回目の漫才は、4週以上あけてガスパルに挑む。大ウケなら主人公だけが「慰問ノ華」を覚える。4回目はない', () => {
  const learners = ({ team }) => team.filter(({ abilities }) => abilities.some(({ id }) => id === 'imon')).map(({ id }) => id);
  ['投', '遊'].forEach((pos) => {
    const third = () => manzaiAt({ week: 15, team: createHeroAndTeam('前田', pos), eventCounts: { ...manzaiAt().eventCounts, manzai: 2 }, eventFlags: { manzaiNextWeek: 15 } });
    assert.deepEqual([14, 15].map((week) => dueEvent({ ...third(), week }, LUCKY)), [null, 'manzai']);
    const [hit, miss] = [true, false].map((isHit) => playManzai(third(), isHit));
    assert.deepEqual([learners(hit), staminaAndLuck(hit)], [['hero'], [50, 3]]);
    assert.deepEqual([learners(miss), staminaAndLuck(miss)], [[], [45, 2]]);
    assert.equal(dueEvent({ ...hit, week: 19 }, LUCKY), null);
  });
});

test('漫才は、どちらの結果でも、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  const endings = [];
  MANZAI_SCENES.forEach((_, step) => ['hit', 'miss'].forEach((outcome) => {
    const open = () => manzaiAt({ screen: 'event', event: { id: 'manzai', step, page: 0, outcome } });
    const state = open();
    while (state.screen === 'event') {
      const { who, text, put, isLast } = eventPage(state);
      assert.ok(text && (!who || (put[who] && put[who] !== 'off')));
      if (isLast) endings.push(text);
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(open())), state);
  }));
  [/大ウケ/, /だだすべり/, /大笑い/, /気を遣われた/, /慰問ノ華/, /完敗/].forEach((ending, i) => assert.match(endings[i], ending));
});
