import test from 'node:test';
import assert from 'node:assert/strict';
import { createUniqueMembers, INITIAL_UNIQUE_MEMBERS, NPC_DEFS } from '../js/characters.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { replacePlaceholders, syncRoster } from '../js/roster.js';
import { renderMemberDetailScreen, renderRosterScreen } from '../js/ui.js';

const POSITIONS = ['投', '捕', '一', '二', '三', '遊', '外'];
const NAMES = INITIAL_UNIQUE_MEMBERS.map(({ name }) => name).sort();
const uniqueNames = (team) => team.map(({ name }) => name).filter((name) => NAMES.includes(name)).sort();

function oldSave(over = {}) {
  const hero = { id: 'hero', name: '前田', pos: '投', isUnique: true, control: 77, abilities: [] };
  const mates = [['u1', '森下 剛', '投'], ['u2', '高峰 勇', '捕'], ['u3', '佐伯 誠', '一'], ['u4', '黒田 健', '遊']]
    .map(([id, name, pos]) => ({ id, name, pos, isUnique: true, abilities: [] }));
  const mobs = [1, 2, 3, 4].map((n) => ({ id: `mob_1_${n}`, name: `補充兵${n}`, pos: '左', isUnique: false, abilities: [] }));
  return { week: 20, points: 33, stamina: 80, luck: 2, morale: 50, royalMatch: null, team: [hero, ...mates, ...mobs], ...over };
}

test('入隊すると、設定の6人が部隊に入る', () => {
  const team = createHeroAndTeam('前田', '投');
  assert.equal(team.length, 7);
  assert.equal(team[0].name, '前田');
  assert.equal(team[1].pos, '投'); // 投手交代で登板する
  assert.deepEqual(uniqueNames(team), NAMES);
  team.slice(1).forEach(({ pos, subPos }) => [pos, ...subPos].forEach((p) => assert.ok(POSITIONS.includes(p), p)));
});

test('部隊の選手が成長しても、元の設定は変わらない', () => {
  const [member] = createUniqueMembers();
  member.abilities.push('x');
  member.control = 99;
  assert.notEqual(createUniqueMembers()[0].control, 99);
  assert.ok(!createUniqueMembers()[0].abilities.includes('x'));
});

test('補充兵は、空いている守備位置に入って9人になる', () => {
  for (const pos of POSITIONS) {
    const { team } = ensureNineMembers({ team: createHeroAndTeam('前田', pos) });
    assert.equal(team.length, 9);
    for (const need of ['投', '捕', '一', '二', '三', '遊']) assert.ok(team.some((m) => m.pos === need), `主人公${pos}：${need}がいない`);
  }
});

test('途中のセーブでは、仮の4人だけが入れ替わり、主人公と進み具合は残る', () => {
  const before = oldSave();
  const conscript = { id: 'd1', name: '赤紙 太郎', pos: '二', isUnique: true, abilities: [] };
  const after = replacePlaceholders({ ...before, team: [...before.team, conscript] });
  assert.deepEqual(after.team[0], before.team[0]);
  assert.deepEqual([after.week, after.points], [20, 33]);
  assert.deepEqual(uniqueNames(after.team), NAMES);
  assert.ok(after.team.some(({ name }) => name === '赤紙 太郎'));
  assert.ok(!after.team.some(({ name }) => ['森下 剛', '高峰 勇', '佐伯 誠', '黒田 健'].includes(name)));
  assert.equal(after.team.length, 9);
  assert.equal(replacePlaceholders(after), after); // 2回目は何もしない
});

test('試合の途中では入れ替えない', () => {
  const state = oldSave({ royalMatch: { half: 'top' } });
  assert.equal(replacePlaceholders(state), state);
});

test('詳細画面に、階級・性格・サブ守備・そのときのひとことが出る', () => {
  const team = createHeroAndTeam('前田', '投');
  const index = team.findIndex(({ name }) => name === '堰口');
  const show = (over, status) => renderMemberDetailScreen({
    ...oldSave(over), selectedMemberIndex: index, team: team.map((m, i) => (i === index && status ? { ...m, status } : m)),
  });
  const { lines, personality } = team[index];
  const normal = show({});
  for (const text of ['一等兵・万能内野手', personality, 'サブ守備：外・捕', lines.base]) assert.ok(normal.includes(text), text);
  assert.ok(show({ morale: 90 }).includes(lines.happy));
  assert.ok(show({ morale: 90 }, '負傷').includes(lines.pinch));
});

test('得意な能力と弱点は、別の色の札で出る', () => {
  const html = renderRosterScreen({ ...oldSave(), viewTab: 'team', team: createHeroAndTeam('前田', '投') });
  assert.match(html, /badge-pos">大砲</);
  assert.match(html, /badge-neg">厭戦気質</);
});

test('途中のセーブでも、人物の説明は最新になり、育った能力と状態は残る', () => {
  const team = createHeroAndTeam('前田', '投').map((m) =>
    (m.name === '泉水' ? { ...m, id: 'old_pitcher_id', personality: '古い説明', control: 88, status: '負傷' } : m));
  const saved = { ...oldSave(), team };
  const pitcher = syncRoster(saved).team.find(({ name }) => name === '泉水');
  const setting = INITIAL_UNIQUE_MEMBERS.find(({ name }) => name === '泉水');
  assert.deepEqual([pitcher.id, pitcher.personality], [setting.id, setting.personality]);
  assert.deepEqual([pitcher.control, pitcher.status], [88, '負傷']);
  assert.deepEqual(syncRoster(saved).team[0], team[0]);
});

// 姓名で登録していたころのセーブ
function fullNameSave(heroName) {
  const team = createHeroAndTeam(heroName, '投').map((m) => (m.id === 'kuroda' ? { ...m, name: '黒田 源一郎', meet: 90 } : m));
  const royalMatch = { half: 'top', activePitcherName: '黒田 源一郎', runnerNames: ['黒田 源一郎', null, null], conditions: { '黒田 源一郎': 1 }, logs: ['1回表：黒田 源一郎 単打！'] };
  return { ...oldSave({ royalMatch }), team };
}

test('姓名のころのセーブは、試合の途中でも、記録ごと苗字だけになる', () => {
  const saved = fullNameSave('前田');
  const after = syncRoster(saved);
  assert.equal(after.team.find(({ id }) => id === 'kuroda').name, '黒田');
  assert.equal(after.team.find(({ id }) => id === 'kuroda').meet, 90);
  assert.deepEqual(after.royalMatch, { half: 'top', activePitcherName: '黒田', runnerNames: ['黒田', null, null], conditions: { 黒田: 1 }, logs: ['1回表：黒田 単打！'] });
  assert.equal(saved.royalMatch.activePitcherName, '黒田 源一郎');
});

test('主人公が同じ苗字でも、隊員には名前の一文字が付いて、混ざらない', () => {
  for (const [i, heroName] of INITIAL_UNIQUE_MEMBERS.map(({ name }) => name).entries()) {
    const team = createHeroAndTeam(heroName, '投');
    assert.equal(new Set(team.map(({ name }) => name)).size, team.length);
    assert.equal(team[0].name, heroName);
    assert.ok(team.some(({ id, name }) => id === INITIAL_UNIQUE_MEMBERS[i].id && name.startsWith(heroName)));
    assert.deepEqual(syncRoster({ ...oldSave(), team }).team.map(({ name }) => name), team.map(({ name }) => name));
  }
  const after = syncRoster(fullNameSave('黒田'));
  assert.deepEqual([after.team[0].name, after.team.find(({ id }) => id === 'kuroda').name], ['黒田', '黒田源']);
  assert.equal(after.royalMatch.activePitcherName, '黒田源');
});

test('人物の名前は、だれとも重ならない', () => {
  const names = [...INITIAL_UNIQUE_MEMBERS, ...Object.values(NPC_DEFS)].map(({ name }) => name);
  assert.equal(new Set(names).size, names.length);
});
