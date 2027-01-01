import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { ambienceFor } from '../js/ambience.js';
import { bgmFor } from '../js/bgm.js';
import { chooseInTalk, eventPage, openEvent } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage } from '../js/flow.js';
import { homePages, isRosterPage } from '../js/homeward.js';
import { BEYOND, DEEP_CALL, GATHER, isLastNightDue, LAST_NIGHT, nightOf, REOPEN_MESSAGE, reopenNight, RETURN, SEATED, SPLIT, TAG, VANISH, YEARS_LATER } from '../js/kaii.js';
import { bowlOf, closeStage, startBowl, turnHomePage } from '../js/kaii_end.js';
import { HOME, TO_ISLAND } from '../js/kaii_end_scenes.js';
import { battingBonus, pitchingBonus } from '../js/match_abilities.js';
import { staminaSupport } from '../js/pitcher_stamina.js';
import { createBlankState } from '../js/save_store.js';
import { renderBaseScreen, renderEndScreen } from '../js/ui.js';
import { FACES, renderEventDock, renderEventStage, SPOTS } from '../js/ui_event.js';

const NEVER = () => 0.99;
const MATES = ['hirata', 'kuroda', 'recruit_1'];
const FIGHT = { boss: 0, tools: [{ id: 'onigiri', isUsed: true }, { id: 'bandage', isUsed: false }] }; // 握り飯だけを使った
const POSES = { umpire: ['base', 'out', 'safe'], fox: ['base', 'smirk', 'shock'] };
const teamOf = (pos) => {
  const { team } = ensureNineMembers({ team: createHeroAndTeam('前田', pos) });
  return [...team, { ...team[1], id: 'akai_1', name: '赤井男' }];
};
const start = ({ pos = '遊', sense = 45, isPlaced = true, ...extra } = {}) => ({
  ...createBlankState(), week: 201, stamina: 80, luck: 4, morale: 50, items: [{ id: TAG, qty: 1 }], front: 'hq', screen: 'mission_result', eventFlags: { finalMatch: 'win' },
  lastMission: { riskId: 'normal', label: '', logs: [] }, kaii: { isPlaced, sense, leftWeek: 40 }, team: structuredClone(teamOf(pos)), ...extra,
  eventCounts: { [DEEP_CALL]: 1, rollcall: 1, ...extra.eventCounts },
});
// 会話を最後まで進める。選ぶ所では answer を選ぶ
function talkThrough(state, answer = HOME) {
  const { id } = state.event;
  const pages = [];
  while (state.screen === 'event' && state.event?.id === id && pages.length < 80) {
    assert.ok(renderEventStage(state).includes('tk-stage') && renderEventDock(state)); // 途中から再開しても、画面が作れる
    pages.push(eventPage(state));
    if (eventPage(state).choices) chooseInTalk(state, [HOME, TO_ISLAND].indexOf(answer));
    nextEventPage(state, NEVER);
  }
  return pages;
}
// 幕の向こうから、仲間選びの前まで
const atPick = (extra) => {
  const state = start(extra);
  openEvent(state, BEYOND, NEVER);
  const pages = [...talkThrough(state), ...talkThrough(state), ...talkThrough(state)];
  return { state, pages };
};
// 仲間を選び、一面に勝って、二面の前まで
const atStageTwo = (extra) => {
  const { state, pages } = atPick(extra);
  startBowl(state, { mates: MATES, tools: ['onigiri', 'bandage'] });
  closeStage(state, { isWin: true, fight: FIGHT });
  return { state, pages: [...pages, ...talkThrough(state)] };
};
const finish = (hasWon, extra, lostBy = 'two') => {
  const { state, pages } = atStageTwo(extra);
  closeStage(state, { isWin: hasWon, lostBy: hasWon ? null : lostBy, fight: FIGHT });
  const { id } = state.event;
  const last = talkThrough(state);
  return { state, id, last, pages: [...pages, ...last] };
};
const heroHas = (state, id) => state.team[0].abilities.some((ability) => ability.id === id);

test('終戦の夜は、条件がそろった人にだけ、結末の前に起きる', () => {
  assert.equal(isLastNightDue(start()), true);
  assert.equal(isLastNightDue(start({ isPlaced: false })), true); // 札を取っていてもよい
  [{ items: [] }, { eventCounts: { [DEEP_CALL]: 0 } }, { eventCounts: { [LAST_NIGHT]: 1 } }, { team: teamOf('遊').filter(({ id }) => id !== 'akai_1') }]
    .forEach((extra) => assert.equal(isLastNightDue(start(extra)), false, JSON.stringify(Object.keys(extra))));
  assert.equal(closeMissionResult(start(), NEVER).event?.id, LAST_NIGHT);
  assert.equal(closeMissionResult(start({ items: [] }), NEVER).screen, 'ending');
});

test('帰るを選べば、ふつうの結末。島へ寄れば、夜の鬼哭島になり、週は進まない', () => {
  const run = (answer) => { const state = closeMissionResult(start(), NEVER); talkThrough(state, answer); return state; };
  const home = run(HOME);
  assert.deepEqual([home.screen, nightOf(home)], ['ending', null]);
  assert.ok(!heroHas(home, 'futae') && !heroHas(home, 'ikai'));
  const island = run(TO_ISLAND);
  assert.deepEqual([island.screen, nightOf(island), island.front, island.week], ['base', 'base', 'curse', 201]);
  assert.equal(ambienceFor(island), null);
  const actions = [...renderBaseScreen(island).matchAll(/data-action="([^"]+)"/g)].map(([, action]) => action);
  ['night-den', 'goto-roster', 'manual-save', 'night-boat'].forEach((action) => assert.ok(actions.includes(action), action));
  assert.ok(!actions.some((action) => /mission|rest|goto-den/.test(action)), actions.join());
});

test('勝って気配が80未満なら生還、負けか80以上なら異界還リ', () => {
  assert.deepEqual([[true, 79], [true, 80], [false, 79], [false, 85]].map(([hasWon, sense]) => finish(hasWon, { sense }).id), [RETURN, VANISH, VANISH, VANISH]);
});

test('幕の向こう → 座らされる → みんなが来る → 仲間選び → 一面 → 分離 → 二面の順に進む', () => {
  const state = start();
  const order = [];
  const talk = () => { order.push(state.event.id); talkThrough(state); };
  const fight = () => order.push(`${nightOf(state)} ${bowlOf(state).step}`);
  openEvent(state, BEYOND, NEVER);
  talk(); talk(); talk(); fight();
  startBowl(state, { mates: MATES, tools: [] });
  fight();
  closeStage(state, { isWin: true, fight: FIGHT });
  talk(); fight();
  assert.deepEqual(order, [BEYOND, SEATED, GATHER, 'battle pick', 'battle one', SPLIT, 'battle two']);
  assert.match(renderBaseScreen(state), /bw-host/);
});

test('ほかの隊員がいなければ、狐の言葉だけになる', () => {
  const only = teamOf('遊').filter(({ id }) => ['hero', 'hirata', 'kuroda', 'akai_1'].includes(id));
  const textOf = (extra) => atPick(extra).pages.map(({ text }) => text).join('');
  assert.ok(/足音/.test(textOf()) && /客が増えた/.test(textOf()));
  assert.ok(!/足音/.test(textOf({ team: only })) && /では、<em>丼/.test(textOf({ team: only })));
});

test('負けたわけで、始めの文が変わる。使った道具だけが、決着のときに減る', () => {
  const items = [{ id: TAG, qty: 1 }, { id: 'onigiri', qty: 2 }, { id: 'bandage', qty: 1 }];
  const first = (lostBy) => finish(false, { items }, lostBy).last[0].text;
  assert.match(first('two'), /<em>二<\/em>/);
  assert.match(first('other'), /届かなかった/);
  const { state } = atPick({ items });
  startBowl(state, { mates: MATES, tools: ['onigiri'] });
  assert.equal(state.items.find(({ id }) => id === 'onigiri').qty, 2);
  closeStage(state, { isWin: false, lostBy: 'one', fight: FIGHT });
  assert.match(eventPage(state).text, /笑っていた/);
  assert.deepEqual(['onigiri', 'bandage'].map((id) => state.items.find((item) => item.id === id).qty), [1, 1]);
  assert.equal(state.kaii.bowl, null);
});

test('勝負の途中で閉じると、夜の鬼哭島から始まる。ふつうのセーブは変わらない', () => {
  [atPick().state, atStageTwo().state].forEach((state) => {
    const again = reopenNight(JSON.parse(JSON.stringify(state)));
    assert.deepEqual([nightOf(again), again.screen, again.event, again.message, again.kaii.bowl], ['base', 'base', null, REOPEN_MESSAGE, null]);
  });
  const plain = start();
  assert.equal(reopenNight(plain), plain);
});

test('生還は、能力値がすべて5、投手は球速も2上がり、二重人格を覚える。上限は100のまま', () => {
  const before = start({ pos: '投' }).team[0];
  const { state } = finish(true, { pos: '投' });
  const after = state.team[0];
  assert.deepEqual([after.speedKmh - before.speedKmh, after.control - before.control], [2, 5]);
  assert.ok(heroHas(state, 'futae') && state.screen === 'ending' && state.homePage === 0);
  assert.match(homePages(state).map(({ text }) => text).join(''), /2km\/h/);
  const batter = finish(true).state;
  assert.equal(batter.team[0].speedKmh, undefined);
  assert.doesNotMatch(homePages(batter).map(({ text }) => text).join(''), /km\/h/);
  const team = teamOf('遊').map((member, i) => (i ? member : { ...member, meet: 98 }));
  assert.equal(finish(true, { team }).state.team[0].meet, 100);
  assert.equal(bgmFor(batter), null); // 故郷の沖
  assert.equal(ambienceFor(batter), 'south');
});

test('異界還リは、帰り道のあとに数十年後が1回だけ入り、名簿の名前がかすれる', () => {
  const { state } = finish(false);
  const seen = [];
  for (let i = 0; i < 40 && !(state.screen === 'ending' && isRosterPage(state)); i += 1) {
    if (state.screen === 'event') { seen.push(state.event.id); talkThrough(state); } else turnHomePage(state);
  }
  assert.deepEqual(seen, [YEARS_LATER]);
  assert.ok(heroHas(state, 'ikai') && isRosterPage(state));
  const roster = renderEndScreen(state, false);
  assert.equal(roster.match(/hw-worn/g)?.length, 1);
  turnHomePage(state);
  assert.equal(state.screen, 'ending');
});

test('立つ場所と表情はどれも画面にあり、真紅の文字は審判擬キだけが、さかさ言葉で話す', () => {
  const state = closeMissionResult(start(), NEVER);
  const later = openEvent(start(), YEARS_LATER, NEVER);
  const pages = [...talkThrough(state, TO_ISLAND), ...finish(true).pages, ...finish(false).pages, ...finish(true, { sense: 90 }).pages, ...talkThrough(later)];
  pages.forEach(({ put, face, text }) => {
    Object.entries(put).forEach(([who, spot]) => assert.ok(SPOTS[who]?.[spot] && spot !== 'hand', `${who} ${spot} ${text}`));
    Object.entries(face).forEach(([who, name]) => assert.ok((POSES[who] ?? FACES).includes(name), `${who} ${name}`));
  });
  const red = pages.filter(({ text }) => text.includes('k-crimson'));
  assert.ok(red.every(({ who, named }) => who === 'umpire' && named === '審判擬キ'));
  const words = new Set(red.map(({ text }) => [...text.match(/k-crimson">([^<]+)</)[1]].reverse().join('')));
  assert.deepEqual([...words].sort(), ['ハジメ', 'ヨシ', 'ヒラタ', 'ダメ', 'ソロッタ', 'フタリメ、ヨコセ'].sort());
});

test('取り込まれてから分離まで、赤井男は画面にいない。みんなが来る場面でも、審判擬キは赤くゆらぐ', () => {
  const { pages } = atPick();
  const from = pages.findIndex(({ text }) => text.includes('吸い込まれた'));
  pages.slice(from).forEach(({ put, marks, text }) => assert.ok((!put.akai_1 || marks.akai_1 === 'lost') && marks.umpire === 'seated', text));
  assert.ok(pages.at(-1).text.includes('四人で'));
});

test('透けた炊飯係は生還だけに出て、異界還リでは寝床が空になる。死体は、どこでも「炊飯係擬キ」と呼ぶ', () => {
  const won = finish(true).last;
  const ghosts = won.filter(({ put }) => put.ghost === 'mist');
  assert.ok(ghosts.length === 3 && ghosts.at(-1).who === 'ghost');
  const lost = finish(false).last.map(({ text }) => text).join('');
  assert.match(lost, /二つとも空いた[\s\S]*平田の代わりに[\s\S]*一つ埋まった[\s\S]*寝床が、<em>空/);
  const night = (eventCounts) => talkThrough(closeMissionResult(start({ eventCounts }), NEVER), TO_ISLAND).map(({ text }) => text).join('');
  assert.match(night({ omen_radio: 1 }), /炊飯係擬キ[\s\S]*眠ったまま<\/em>ッス/);
  assert.match(night({ omen_radio: 0 }), /いるはず/);
});

const player = (name, pos, ...ids) => ({ name, pos, abilities: ids.map((id) => ABILITY_DEFS[id]) });
const scene = (over = {}) => ({ inning: 5, isScoring: false, lead: 0, tacticId: 'center', conditions: {}, suppressRed: false, ...over });

test('二重人格は、リードか同点なら巧打と制球、負けていると長打力が上がる', () => {
  const both = player('二', '投', 'futae');
  const bat = (lead) => battingBonus({ team: [both], batter: both, pitcher: null, scene: scene({ lead }) }).bonus;
  const pitch = (lead) => pitchingBonus({ team: [both], pitcher: both, scene: scene({ lead }) }).bonus;
  assert.deepEqual([0, 3, -1].map((lead) => [bat(lead).meet, bat(lead).power]), [[8, 0], [8, 0], [0, 14]]);
  assert.deepEqual([pitch(0).control, pitch(-1).control, pitch(-1).enemyMeet, pitch(-1).enemyPower], [8, 0, -8, -8]);
});

test('異界還リには、味方の助けも弱点も届かないが、自分の能力と守りは働く', () => {
  const aid = [player('士', '三', 'shiki_up'), player('参', '捕', 'meisanbo'), player('壁', '遊', 'teppeki')];
  const alone = player('異', '投', 'ikai', 'taihou');
  const plain = player('普', '投', 'taihou');
  const bat = (batter) => battingBonus({ team: [batter, ...aid], batter, pitcher: null, scene: scene({ tacticId: 'swing' }) }).bonus;
  const pitch = (pitcher) => pitchingBonus({ team: [pitcher, ...aid], pitcher, scene: scene() }).bonus;
  assert.deepEqual([bat(plain).meet, bat(alone).meet, bat(alone).power], [5, 0, 20]);
  assert.deepEqual([pitch(plain).control, pitch(alone).control, pitch(alone).defense], [12, 0, 10]);
  assert.equal(staminaSupport([alone, ...aid], alone, {}), 0);
});

test('異界還リの打者には、相手投手の三振や打力を下げる能力が届かない', () => {
  const foe = player('敵', '投');
  const own = Object.entries(ABILITY_DEFS).find(([, { trigger, bonus }]) => trigger === 'always' && bonus?.strikeout > 0)[0];
  const thrower = { ...foe, abilities: [ABILITY_DEFS[own]] };
  const pitch = (batter) => pitchingBonus({ team: [thrower], pitcher: thrower, scene: scene({ matchup: { batter, pitcher: thrower } }) });
  assert.ok(pitch(player('普', '一')).bonus.strikeout > 0);
  assert.ok(!pitch(player('異', '一', 'ikai')).bonus.strikeout);
});
