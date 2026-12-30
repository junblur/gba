import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { abilitiesForCard, activeNow, groupsOf, ownAbilities, rivalAbilities, stripOf } from '../js/ability_show.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { battingBonus, pitchingBonus } from '../js/match_abilities.js';
import { fatigueOf } from '../js/pitcher_stamina.js';
import { enemyBatting, enemyPitching, nineOf } from '../js/rivals.js';
import { createRoyalMatchState, getMatchTeam, getOwnMemberOnField, sceneOf } from '../js/royal_match.js';
import { renderRoyalMatchScreen } from '../js/ui.js';
import { renderAbilityStrip } from '../js/ui_ability_show.js';

const TOP = { half: 'top', inning: '5回表' };
const BOTTOM = { half: 'bottom', inning: '5回裏' };
// 打席や守りの計算（battingBonus・pitchingBonus）とは別の所で効く条件
const ELSEWHERE = ['steal', 'fatigue', 'stamina', 'team_stamina', 'fielding', 'high_ball', 'extra_cards', 'disobey', 'narrow_view', 'one_six', 'code_leak', 'false_report', 'fastball', 'breaking_ball', 'pinch_run', 'runner_dash', 'bench', 'home_throw', 'aim', 'wet'];

// 弱点のない部隊で試合を始め、能力を消してから、選んだ場面にする
function matchAt(over = {}, week = 104) {
  const state = ensureNineMembers({
    week, front: 'south', luck: 5, stamina: 80, morale: 50, food: 50, items: [], eventFlags: {}, eventCounts: {},
    team: createHeroAndTeam('前田', '遊', {}),
  });
  const plain = { ...state, team: state.team.map((member) => ({ ...member, abilities: [] })) };
  const match = createRoyalMatchState(plain, null);
  const royalMatch = { ...match, inningNum: 5, runners: 'なし', outs: 0, score: { team: 0, enemy: 0 }, conditions: {}, enemyConditions: {}, ...over };
  return { ...plain, screen: 'royal_match', royalMatch };
}

const give = (state, name, ids) => ({
  ...state, team: state.team.map((member) => (member.name === name ? { ...member, abilities: ids.map((id) => ABILITY_DEFS[id]) } : member)),
});
const fieldName = (state) => getOwnMemberOnField(state, state.royalMatch).name;
const catcherName = (state) => getMatchTeam(state, state.royalMatch).slice(0, 9).find(({ pos }) => pos === '捕').name;
// 能力を持たせて調べる人（操作している人・捕手・登板中の投手）
const ownersIn = (state) => [...new Set([fieldName(state), catcherName(state), state.royalMatch.activePitcherName])];
const abilitiesIn = (state) => ownAbilities(state, state.royalMatch);
const isActive = ({ state }) => state === 'now' || state === 'always';

// 試合の計算（royal_match.js）が、打撃と守りで実際に使う数字
const USED = { top: ['meet', 'power', 'walkDrawn', 'swingMiss', 'rollOver', 'drain'], bottom: ['control', 'enemyMeet', 'enemyPower', 'defense', 'walkGiven', 'strikeout', 'doublePlay', 'runGuard', 'pickoff'] };

const SCENES = [1, 2, 3, 6, 7, 9, 10].flatMap((inningNum) => ['なし', '1塁', '3塁', '満塁'].flatMap((runners) => [0, 2].flatMap((outs) => [-1, 0, 3].map(
  (lead) => ({ inningNum, runners, outs, score: { team: 5, enemy: 5 - lead } }),
))));

function bonusOf(state) {
  const m = state.royalMatch;
  const team = getMatchTeam(state, m);
  const own = getOwnMemberOnField(state, m);
  const scene = sceneOf(m, null, state);
  if (m.half === 'bottom') return pitchingBonus({ team, pitcher: own, scene });
  return battingBonus({ team, batter: own, pitcher: team.find(({ name }) => name === m.activePitcherName), scene });
}

test('どの能力も、試合の計算で数字が動く場面と、「効いている」と出る場面が同じ', () => {
  const wrong = [];
  for (const half of [TOP, BOTTOM]) {
    for (const over of SCENES) {
      const plain = matchAt({ ...half, ...over });
      const sum = ({ bonus }) => JSON.stringify(USED[half.half].map((key) => bonus[key] ?? 0));
      const before = sum(bonusOf(plain));
      for (const ownerName of ownersIn(plain)) {
        for (const [id, { trigger }] of Object.entries(ABILITY_DEFS)) {
          if (ELSEWHERE.includes(trigger)) continue;
          const state = give(plain, ownerName, [id]);
          const isShown = abilitiesIn(state).some(isActive);
          if (isShown !== (sum(bonusOf(state)) !== before)) wrong.push(`${half.half} ${id} ${JSON.stringify(over)} 表示=${isShown}`);
        }
      }
    }
  }
  assert.deepEqual(wrong.slice(0, 5), []);
});

test('試合で効く能力は、どれも、どこかの場面で一覧に出る（新しい条件の書き忘れを見つける）', () => {
  const states = [
    ...SCENES.map((over) => matchAt({ ...TOP, ...over })),
    ...SCENES.map((over) => matchAt({ ...BOTTOM, ...over, stamina: { team: 0, enemy: 0 } })),
    // 本塁打の直後・3点リード・横手投げの投手（氷室）・変わった打法の打者・調子の良い相手・前の打者が出塁
    matchAt({ ...BOTTOM, lastKinds: { enemy: 'homerun' }, score: { team: 5, enemy: 2 } }),
    matchAt({ ...TOP, lastKinds: { team: 'walk' } }, 156),
    ...Array.from({ length: 9 }, (_, enemyBatterIndex) => matchAt({ ...BOTTOM, enemyBatterIndex })),
    ...[TOP, BOTTOM].map((half) => { const state = matchAt(half); return { ...state, royalMatch: { ...state.royalMatch, enemyConditions: Object.fromEntries(nineOf(state.royalMatch).map(({ name }) => [name, 1])) } }; }),
  ];
  // 代打・その試合で安打を打った打者・救援・2塁の走者・外野手・控え
  const top = matchAt(TOP);
  const own = getOwnMemberOnField(top, top.royalMatch);
  states.push(
    matchAt({ ...TOP, pinch: { [own.id]: '代打' }, track: { turn: '4top', hits: { [`team/${own.name}`]: 1 } } }),
    matchAt({ ...BOTTOM, starter: '先に投げた人', runners: '1塁' }),
    matchAt({ ...TOP, weather: { sky: 'rain', from: 8, speed: 8, facing: 0 } }), matchAt({ ...BOTTOM, weather: { sky: 'rain', from: 8, speed: 8, facing: 0 } }), // 雨と追い風
    matchAt({ ...TOP, runners: '2塁', runnerNames: [null, own.name, null], batterIndex: 1 }),
  );
  const elsewhere = (id) => {
    const away = getMatchTeam(top, top.royalMatch).slice(0, 9).find(({ pos }) => pos === '外');
    const seen = (over, member) => abilitiesIn(give(matchAt(over), member.name, [id])).some((entry) => entry.state !== 'off');
    return seen(BOTTOM, away) || seen({ ...TOP, bench: [away.id] }, away) || seen({ ...TOP, runners: '2塁', runnerNames: [null, away.name, null] }, away)
      || seen({ ...TOP, runners: '1塁', runnerNames: [away.name, null, null], pinch: { [away.id]: '代走' } }, away);
  };
  const isEverShown = (id) => states.some((state) => ownersIn(state).some(
    (name) => abilitiesIn(give(state, name, [id])).some((entry) => entry.state !== 'off'),
  ));
  const running = (id) => {
    const state = matchAt({ ...TOP, runners: '1塁', runnerNames: ['平田', null, null] });
    return abilitiesIn(give(state, '平田', [id])).some((entry) => entry.state === 'card');
  };
  const missing = Object.entries(ABILITY_DEFS)
    .filter(([, { bonus }]) => Object.keys(bonus ?? {}).length > 0)
    .filter(([id]) => !isEverShown(id) && !running(id) && !elsewhere(id)).map(([id]) => id);
  assert.deepEqual(missing, []);
});

test('相手の「いま効いている」は、相手の計算が出す札と同じ', () => {
  for (const week of [16, 40, 76, 104, 156, 200]) {
    for (const over of SCENES) {
      for (const [half, labelsOf] of [[TOP, enemyPitching], [BOTTOM, enemyBatting]]) {
        const { royalMatch: m } = matchAt({ ...half, ...over }, week);
        const shown = activeNow(rivalAbilities(m)).map(({ ability }) => ability.name).sort();
        const tired = half === TOP ? fatigueOf(enemyPitching(m, sceneOf(m)).pitcher, m.stamina.enemy).labels : [];
        assert.deepEqual(shown, [...labelsOf(m, sceneOf(m)).labels, ...tired].sort(), `${week}週 ${JSON.stringify(over)}`);
      }
    }
  }
});

test('カードしだいの能力は、合うカードにだけ印が付き、手札になければ「いまは効かない」に入る', () => {
  const state = matchAt(TOP);
  const entries = abilitiesIn(give(state, fieldName(state), ['taihou']));
  assert.deepEqual(['swing', 'pull', 'contact'].map((id) => abilitiesForCard(entries, id).length), [1, 1, 0]);
  assert.deepEqual(groupsOf(entries, [], [{ id: 'swing' }]).map(({ title }) => title), ['カードを選ぶと効く']);
  assert.deepEqual(groupsOf(entries, [], [{ id: 'contact' }]).map(({ title }) => title), ['いまは効かない']);
});

test('帯の絵は3つまでで、弱点が効いていれば必ず見せ、残りは数で出す', () => {
  const state = matchAt({ ...TOP, inningNum: 8, runners: '2塁', score: { team: 0, enemy: 1 } });
  const entries = abilitiesIn(give(state, fieldName(state), ['kessenya', 'yashuu', 'haisui', 'kouki_weak_e', 'ikkitousen']));
  const { shown, more } = stripOf(entries);
  assert.equal(shown.length, 3);
  assert.ok(shown.some(({ ability }) => ability.type === 'red'));
  assert.equal(more, 2);
  assert.match(renderAbilityStrip(entries, []), /他2/);
});

test('一服で弱点を抑えている間は、弱点を「効いている」に入れない', () => {
  const state = matchAt({ ...TOP, runners: '2塁', activeBuffs: [{ target: 'team', effect: { suppressRed: true }, duration: 3 }] });
  const [entry] = abilitiesIn(give(state, fieldName(state), ['kouki_weak_e']));
  assert.equal(entry.state, 'off');
});

test('帯を押すと一覧になり、だれも能力を持たなければ帯は出ない', () => {
  const state = matchAt({ ...TOP, tactics: [{ id: 'swing', name: '強振多用', level: 3, desc: '' }] });
  assert.match(renderRoyalMatchScreen(give(state, fieldName(state), ['ikkitousen'])), /data-action="ab-open"/);
  const opened = { ...state, royalMatch: { ...state.royalMatch, isShowingAbilities: true } };
  assert.match(renderRoyalMatchScreen(opened), /いまの特殊能力[\s\S]*data-action="ab-close"/);
  assert.equal(renderAbilityStrip([], []), '');
});
