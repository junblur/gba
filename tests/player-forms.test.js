import assert from 'node:assert/strict';
import test from 'node:test';
import { CONTACT_MS, METHODS, STANCES, stanceForm, swingForm, SWINGS } from '../js/batting_form.js';
import { UNIQUE_MEMBERS } from '../js/characters.js';
import { idlePose, playPose } from '../js/duel_motion.js';
import { composeDuel } from '../js/duel_view.js';
import { movesOf } from '../js/field_positions.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { ARMS, RELEASE_MS, throwForm } from '../js/pitching_form.js';
import { battingLabel, FORM_NOTES, formEffects, formOf, formsFor, handLabel, isLeftBatter } from '../js/player_forms.js';
import { rivalTeam } from '../js/rivals.js';
import { applyMatchTactic, createRoyalMatchState, getFormsOnField, ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { shiftName } from '../js/shift.js';
import { TEAM_NAMES } from '../js/team_colors.js';
import { renderEnlistScreen } from '../js/ui_enlist.js';
import { renderHeroFormScreen, renderMemberDetailScreen, renderRoyalMatchScreen } from '../js/ui.js';

test('自軍も相手も、利き手とフォームは決めた種類だけ。左投げに、捕手・二塁・三塁・遊撃はいない', () => {
  const rivals = ROYAL_MATCH_SCHEDULE.flatMap(({ enemyTeam }) => rivalTeam(enemyTeam).players);
  for (const player of [...UNIQUE_MEMBERS, ...rivals]) {
    const form = formOf(player);
    assert.ok(ARMS[form.pitchArm] && STANCES[form.stance] && METHODS[form.method] && ['R', 'L'].includes(form.throws) && ['R', 'L', 'S'].includes(form.bats), player.name);
    if (form.throws === 'L') assert.ok(['投', '一', '外'].includes(player.pos), player.name);
  }
  assert.ok(rivals.filter((player) => formOf(player).bats !== 'R').length > 15);
});

test('早瀬は、相手のときも自軍に来てからも、同じフォーム', () => {
  assert.deepEqual(formOf(UNIQUE_MEMBERS.find(({ id }) => id === 'hayase')), formOf({ name: '早瀬' }));
});

test('主人公は、入隊で選んだ利き手と、あとで選んだフォームになる', () => {
  const [hero] = createHeroAndTeam('前田', '投', { throws: 'L', bats: 'S' });
  assert.equal(handLabel(hero), '左投両打');
  Object.assign(hero, { pitchArm: 'under', stance: 'open', method: 'flamingo' });
  assert.deepEqual([formOf(hero).pitchArm, battingLabel(hero)], ['under', '開き・一本足']);
  assert.equal(handLabel(createHeroAndTeam('前田', '遊')[0]), '右投右打'); // 前のセーブ
});

test('投げ方を変えても、肩力の数字はそのまま', () => {
  const [hero] = createHeroAndTeam('前田', '投');
  assert.equal(formOf({ ...hero, arm: 80 }).pitchArm, 'three');
  assert.equal(formOf({ ...hero, arm: 80, pitchArm: 'side' }).pitchArm, 'side');
});

test('両打は、投手の逆の打席に立つ', () => {
  const both = { id: 'hero', bats: 'S' };
  assert.equal(isLeftBatter(both, { id: 'hero', throws: 'R' }), true);
  assert.equal(isLeftBatter(both, { id: 'hero', throws: 'L' }), false);
});

test('得意・不得意が、球種・コース・左右で働く', () => {
  const base = { batter: { id: 'hero' }, pitcher: { id: 'hero' }, pitch: { type: null, kmh: 130 } };
  const effect = (change) => formEffects({ ...base, ...change });
  const slow = { type: 'カーブ', kmh: 105 };
  const fast = { type: null, kmh: 148 };
  const batter = (form) => ({ batter: { id: 'hero', ...form } });
  assert.ok(effect(batter({ method: 'flamingo' })).homer > 1.1);
  assert.ok(effect({ ...batter({ method: 'flamingo' }), pitch: slow }).k > effect(batter({ method: 'flamingo' })).k);
  assert.ok(effect({ ...batter({ method: 'kannushi' }), pitch: fast }).k > effect(batter({ method: 'kannushi' })).k);
  assert.ok(effect({ ...batter({ stance: 'closed' }), course: 'inside' }).hit < effect({ ...batter({ stance: 'closed' }), course: 'outside' }).hit);
  assert.ok(effect({ ...batter({ stance: 'open' }), course: 'outside' }).hit < effect({ ...batter({ stance: 'open' }), course: 'inside' }).hit);
  assert.ok(effect(batter({ bats: 'L' })).hit > effect({}).hit);
  assert.ok(effect({ pitcher: { id: 'hero', pitchArm: 'under' } }).dp > 1);
  for (const key of ['pitchArm', 'stance', 'method']) assert.ok(Object.values(FORM_NOTES[key]).every(Boolean));
});

test('腕の高さの順に、球を放す位置が低くなる。どの投げ方でも、放すときは手首を立てる', () => {
  const releases = ['over', 'three', 'side', 'under'].map((arm) => throwForm(RELEASE_MS, arm));
  releases.slice(1).forEach((form, i) => assert.ok(form.throwY > releases[i].throwY + 10));
  assert.ok(releases.every(({ wrist }) => Math.abs(wrist) <= 25));
  assert.ok(releases[0].lean < 0 && releases[3].lean > 0.2); // 体の傾きで角度を作る
});

test('引いた手は捕手側（頭のうしろ）にあり、当たるときは体の前に出る', () => {
  for (const stance of Object.keys(STANCES)) for (const method of Object.keys(METHODS)) for (const swing of Object.keys(SWINGS)) {
    const style = { stance, method, swing };
    assert.ok(swingForm(CONTACT_MS - 200, style).handZ < 0, `${stance} ${method}`);
    assert.ok(swingForm(CONTACT_MS, style).handZ > 0);
  }
  assert.ok(stanceForm(0, { method: 'kannushi' }).handZ > 0); // 神主打法は、体の前に構える
});

test('振り子打法は、前の足をうしろの足より奥へ引き、ふつうの幅で踏み込む。すり足打法は、つま先を地面につけたまま、かかとを上げる', () => {
  const range = (method) => {
    const steps = Array.from({ length: 100 }, (_, i) => swingForm(CONTACT_MS - 700 + i * 7, { method }).frontY);
    return Math.max(...steps) - Math.min(...steps);
  };
  const pulled = swingForm(CONTACT_MS - 330, { method: 'pendulum' });
  assert.ok(pulled.frontY < pulled.backY - 4 && pulled.frontZ < 0);
  for (let ms = CONTACT_MS - 700; ms <= CONTACT_MS; ms += 10) { // 頭と上体は動かない
    const { headX, headY, lean } = swingForm(ms, { method: 'pendulum' });
    assert.ok(Math.abs(headX) <= 3 && headY >= 0 && headY <= 4 && lean >= -0.01, `${ms}`);
    if (ms < CONTACT_MS - 140) assert.ok(lean < 0.02, `${ms}`);
  }
  assert.equal(swingForm(CONTACT_MS, { method: 'pendulum' }).frontY, swingForm(CONTACT_MS).frontY);
  assert.ok(range('slide') < 8);
  assert.ok(swingForm(CONTACT_MS - 330, { method: 'slide' }).frontTilt > 0.5);
  assert.equal(swingForm(CONTACT_MS, { method: 'slide' }).frontTilt, 0);
});

test('どの組み合わせでも、左右どちらでも、絵を描ける', () => {
  for (const isLeft of [true, false]) for (const arm of Object.keys(ARMS)) for (const method of Object.keys(METHODS)) for (const isOwnBatting of [true, false]) {
    const forms = { batter: { method, stance: 'open', swing: 'power', isLeft }, pitcher: { arm, isLeft } };
    composeDuel(idlePose(isOwnBatting, 300, forms), 290, TEAM_NAMES[0]);
    for (let ms = 0; ms <= 2600; ms += 260) composeDuel(playPose({ isOwnBatting, kind: 'single', runs: 0, forms }, ms), 290, TEAM_NAMES[1]);
  }
});

test('左打ちには、引っ張りの布陣が右へ寄る', () => {
  assert.equal(shiftName('pull', true), '右翼集中の陣');
  assert.equal(shiftName('pull', false), '左翼集中の陣');
  assert.ok(movesOf('pull', true).二[0] > movesOf('pull', false).遊[0] + 30);
  assert.deepEqual(movesOf('deep', true), movesOf('deep', false));
});

test('画面: 利き手を選べ、フォームを変えられ、試合に相手の構えが出る', () => {
  assert.equal(renderEnlistScreen().match(/data-action="pick-hand"/g).length, 5);
  const state = ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, selectedMemberIndex: 0, team: createHeroAndTeam('前田', '投') });
  assert.match(renderMemberDetailScreen(state), /data-action="open-forms"/);
  assert.doesNotMatch(renderMemberDetailScreen({ ...state, selectedMemberIndex: 2 }), /data-action="open-forms"/);
  assert.equal(renderHeroFormScreen(state, 'pitch', 'pitchArm').match(/data-action="set-form" data-form="pitchArm"/g).length, 4);
  assert.equal(renderHeroFormScreen(state, 'bat', 'stance').match(/data-action="set-form" data-form="stance"/g).length, 5);
  assert.equal(renderHeroFormScreen(state, 'bat', 'pitchArm').match(/data-action="form-tab"/g).length, 7, '打つほうに無い欄なら、いちばん左を開く');
  const match = createRoyalMatchState(state);
  state.royalMatch = match;
  Object.assign(match, { half: 'bottom', needsIntervention: true, enemyBatterIndex: 0, tactics: [{ id: 'inside', name: '内角攻め', lv: 3 }] });
  assert.match(renderRoyalMatchScreen(state), /左打ち・振り子/);
  assert.equal(getFormsOnField(state, match).batter.isLeft, true);
  applyMatchTactic(state, match, 'inside');
  assert.ok(match.instructedPlay.forms.pitcher.arm);
  assert.equal(formsFor({ id: 'hero' }, null, 'swing').batter.swing, 'power');
});
