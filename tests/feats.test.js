import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { announceFeats, FEATS, featMorale, featsOf } from '../js/feats.js';
import { giveMatchReward } from '../js/match_reward.js';
import { settleMatch } from '../js/match_settle.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { renderFeatScreen } from '../js/ui_feats.js';
import { renderRecordBox } from '../js/ui_record.js';
import { renderRewardScreen } from '../js/ui_reward.js';

const bat = (over) => ({ atBats: 4, hits: 0, doubles: 0, triples: 0, homers: 0, runs: 0, walks: 0, slams: 0, ...over });
const ace = (over) => ({ outs: 27, strikeouts: 5, walks: 1, hits: 4, errors: 0, lost: 1, earned: 1, ...over });
const WIN = { team: 2, enemy: 0 };
const ids = ({ batting = {}, pitching = {}, score = WIN, ...over }) => featsOf({ box: { batting, pitching }, score, ...over }).map(({ id }) => id);

test('投手の記録は、1人で投げ切って勝ったときだけで、いちばん値うちの高い1つになる', () => {
  const one = (over, more = {}) => ids({ pitching: { 乙: ace(over), ...more } });
  assert.deepEqual([one({ lost: 0 }), one({ lost: 0, hits: 0 }), one({ lost: 0, hits: 0, walks: 0 }), one({ lost: 0, hits: 0, walks: 0, errors: 1 }), one({})], [['shutout'], ['noHit'], ['perfect'], ['noHit'], []]);
  assert.deepEqual(one({ lost: 0, outs: 24 }, { 丙: ace({ lost: 0, outs: 3 }) }), []);
  assert.deepEqual(ids({ pitching: { 乙: ace({ lost: 0 }) }, score: { team: 0, enemy: 0 } }), []);
  assert.deepEqual(one({ strikeouts: 10 }), ['strikeouts10']);
});

test('打者の記録', () => {
  const one = (over) => ids({ batting: { 甲: bat(over) } });
  assert.deepEqual([one({ hits: 2 }), one({ hits: 3 }), one({ hits: 5 })], [[], ['hits3'], ['hits5']]);
  assert.deepEqual(one({ hits: 4, doubles: 1, triples: 1, homers: 1 }), ['cycle', 'hits3']);
  assert.deepEqual(one({ hits: 3, doubles: 1, triples: 1, homers: 1 }), ['hits3']); // 単打がない
  assert.deepEqual([one({ hits: 2, homers: 2 }), one({ hits: 3, homers: 3 })], [['homers2'], ['homers3', 'hits3']]);
  assert.deepEqual(one({ hits: 1, homers: 1, slams: 1, runs: 5 }), ['slam', 'runs5']);
  assert.deepEqual(ids({ sayonaraBy: '甲' }), ['sayonara']);
  assert.deepEqual(featsOf({ score: WIN }), []); // 前のセーブ
});

test('増える士気には、上限がある', () => {
  assert.equal(featMorale([{ id: 'hits3' }]), 3);
  assert.equal(featMorale(Object.keys(FEATS).map((id) => ({ id }))), 15);
  assert.equal(featMorale(), 0);
});

test('途中で達成した記録は、1回だけ紙で知らせる。完封は、終わるまで知らせない', () => {
  const m = { box: { batting: { 甲: bat({ hits: 3 }) }, pitching: { 乙: ace({ lost: 0 }) } }, score: WIN };
  announceFeats(m);
  announceFeats(m);
  assert.deepEqual(m.notices.map(({ title }) => title), ['猛打賞']);
});

const campaign = () => ensureNineMembers({ week: 40, morale: 40, points: 0, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
test('本当の試合で達成すると、感状・賞状・隊員の画面に出て、士気と回数が増える', () => {
  let seen = 0;
  for (let i = 0; i < 120 && seen < 8; i++) {
    const state = campaign();
    const m = createRoyalMatchState(state);
    state.royalMatch = m;
    for (let turn = 0; turn < 400 && !m.done; turn++) applyMatchTactic(state, m, m.tactics[turn % 4]?.id ?? 'auto_def');
    settleMatch(state);
    if (!m.feats.length) continue;
    seen += 1;
    const html = `${renderFeatScreen(state)}${renderRewardScreen(state)}`;
    assert.match(html, new RegExp(FEATS[m.feats[0].id].name));
    assert.doesNotMatch(html, /undefined|NaN|\[object/);
    const [{ id, name }] = m.feats;
    giveMatchReward(state, m);
    const member = state.team.find((one) => one.name === name);
    assert.ok(member.feats[id] === 1 && renderRecordBox(member).includes(FEATS[id].name));
  }
  assert.ok(seen >= 4, `${seen}`);
});
