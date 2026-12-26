import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { renderAbilityIcon } from '../js/ui_ability.js';
import { renderMemberDetailScreen } from '../js/ui.js';
import { renderRewardScreen } from '../js/ui_reward.js';

const ICON_SIZE = 24;
const ids = Object.keys(ABILITY_DEFS);
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const iconsIn = (html) => [...html.matchAll(/class="ability-icon" style="--ability:(\d+)"/g)].map(([, index]) => ids[index]);

test('能力の絵は、ABILITY_DEFS と同じ順で全部の分があり、枠の色がレア度と合う', () => {
  const source = read('tools/art/ability_icons.py').toString();
  const drawn = [...source.slice(source.indexOf('ICONS = {')).matchAll(/^ {4}'(\w+)': \('(\w+)'/gm)].map(([, id, rank]) => [id, rank]);
  assert.deepEqual(drawn, ids.map((id) => [id, ABILITY_DEFS[id].rank ?? 'weak']));
  const png = read('img/abilities.png');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [ICON_SIZE * ids.length, ICON_SIZE]);
});

test('賞状の殊勲と敢闘の行に、もらった能力の絵が出る', () => {
  const awards = [{ title: '殊勲', memberId: 'hero', name: '前田', abilityId: 'taihou' }, { title: '敢闘', memberId: 'x', name: '平田', abilityId: 'yashuu' }];
  const royalMatch = { title: '親善試合', enemyTeam: '第二遊撃隊', score: { team: 3, enemy: 2 }, awards };
  assert.deepEqual(iconsIn(renderRewardScreen({ points: 0, royalMatch })), ['taihou', 'yashuu']);
});

test('隊員の詳しい画面で、持っている能力ごとに絵が出る', () => {
  const member = { id: 'hero', name: '前田', pos: '遊', abilities: [ABILITY_DEFS.kunshou, ABILITY_DEFS.moody] };
  assert.deepEqual(iconsIn(renderMemberDetailScreen({ week: 5, team: [member], selectedMemberIndex: 0 })), ['kunshou', 'moody']);
});

test('知らない能力は、絵なしで出す', () => {
  assert.equal(renderAbilityIcon({ id: 'unknown', name: '不明' }), '');
  assert.equal(renderAbilityIcon({ name: '不明' }), '');
});
