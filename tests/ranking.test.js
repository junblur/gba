import assert from 'node:assert/strict';
import test from 'node:test';
import { GROUPS, KINDS, rankTeam } from '../js/ranking.js';
import { rankingNote, renderRanking } from '../js/ui_ranking.js';
import { renderRosterTabs } from '../js/ui_roster_tabs.js';

const bat = (name, games, atBats, hits, homers = 0, far) => ({ id: name, name, pos: '外', record: { games, batting: { atBats, hits, homers, runs: homers }, pitching: {}, ...(far ? { far } : {}) } });
const pitch = (name, games, outs, earned, strikeouts) => ({ id: name, name, pos: '投', record: { games, batting: {}, pitching: { outs, earned, strikeouts } } });
const TEAM = [bat('甲', 5, 20, 8, 3, 131), bat('乙', 5, 18, 5, 3, 118), bat('丙', 5, 2, 2), pitch('丁', 5, 90, 10, 22), pitch('戊', 2, 3, 0, 1), { id: 'x', name: '新人', pos: '内' }];
const show = (kind) => rankTeam(TEAM, kind).rows.map(({ member, title, text }) => [member.name, title, text]);

test('打率は、打数の足りない隊員を載せない。防御率は、小さいほど上', () => {
  assert.deepEqual(show('average'), [['甲', '横綱', '.400'], ['乙', '大関', '.278']]);
  assert.deepEqual(show('era'), [['丁', '横綱', '3.00']]);
});

test('「一流」の判は、目安に届いた隊員だけ。どの札にも、意味の説明がある', () => {
  assert.deepEqual(rankTeam(TEAM, 'average').rows.map(({ isFine }) => isFine), [true, false]);
  assert.ok(KINDS.every(({ note, gloss, group }) => note && gloss && GROUPS.some(({ id }) => id === group)));
  assert.equal(new Set(KINDS.map(({ id }) => id)).size, KINDS.length);
  for (const { id, name } of KINDS) assert.match(renderRanking(TEAM, id), new RegExp(`${name}番付`));
});

test('同じ数なら同じ位。次の人は、その人数だけ下がる', () => {
  assert.deepEqual(show('homers').map(([, title]) => title), ['横綱', '横綱']);
  assert.deepEqual(rankTeam([...TEAM, bat('己', 5, 10, 1, 1)], 'homers').rows.map(({ title }) => title), ['横綱', '横綱', '関脇']);
  assert.match(rankingNote(TEAM, 'homers'), /甲と乙！ 3本/);
});

test('0の隊員は載らず、多くても10人まで。位は前頭六枚目まで出る', () => {
  assert.deepEqual(show('far'), [['甲', '横綱', '131'], ['乙', '大関', '118']]);
  const many = Array.from({ length: 16 }, (_, i) => bat(`兵${i}`, 5, 20, 16 - i, 16 - i));
  const { rows } = rankTeam(many, 'homers');
  assert.deepEqual([rows.length, rows[4].title, rows[9].title], [10, '前頭一', '前頭六']);
});

test('試合の前でも開け、名前の記号は、そのまま文字で出る', () => {
  for (const { id } of KINDS) {
    assert.match(renderRanking([{ id: 'hero', name: '前田', pos: '遊' }], id), /試合に出ると/);
    assert.doesNotMatch(renderRanking(TEAM, id), /undefined|NaN|Infinity/);
  }
  assert.ok(!renderRanking([bat('<b>', 5, 20, 8, 1)], 'homers').includes('<b></b>') && renderRanking([bat('<i>', 5, 20, 8, 1)], 'homers').includes('&lt;i&gt;'));
  assert.match(renderRosterTabs('ranking', true), /is-active" data-action="switch-view-tab" data-tab="ranking"/);
});
