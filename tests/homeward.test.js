import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { finalResult, homewardLines, homePageOf, isHomeward, isRosterPage, marchOrder, nextHomePage } from '../js/homeward.js';
import { lookOf } from '../js/player_looks.js';
import { renderEndScreen } from '../js/ui.js';

const member = (id, name, abilities = []) => ({ id, name, abilities });
const TEAM = [member('hero', '前田'), member('kuroda', '黒田'), member('hirata', '平田'), member('saeki', '佐伯', ['seikan']), member('mob_1', '補充兵1')];
const ended = (extra = {}) => ({ screen: 'ending', week: 201, team: TEAM, rating: 50, morale: 60, stamina: 50, message: '', eventFlags: { finalMatch: 'win' }, ...extra });
const atRoster = (extra) => ended({ homePage: 99, ...extra });

test('200週を終えたときだけ、帰り道になる。途中帰還と敗北は、これまでの画面のまま', () => {
  assert.equal(isHomeward(ended()), true);
  assert.equal(isHomeward(ended({ week: 60 })), false);
  assert.match(renderEndScreen(ended(), false), /hw-stage/);
  assert.match(renderEndScreen(ended({ week: 60, message: '途中帰還' }), false), /途中帰還/);
  assert.match(renderEndScreen(ended({ screen: 'gameover' }), true), /ゲームオーバー/);
});

test('「次へ」で最後まで進み、名簿で止まる', () => {
  const count = homewardLines(ended()).length;
  const last = Array.from({ length: count + 3 }).reduce((state) => ({ ...state, homePage: nextHomePage(state) }), ended());
  assert.equal(homePageOf(last), count);
  assert.equal(isRosterPage(last), true);
  assert.match(renderEndScreen(last, false), /data-action="restart"/);
});

test('いちばん多い14人でも、行進の両端の人が画面から切れない', () => {
  const team = [...Array.from({ length: 13 }, (_, i) => member(`mob_${i}`, `補充兵${i}`)), member('kuroda', '黒田')];
  const places = [...renderEndScreen(ended({ team }), false).matchAll(/--x:(\d+)%/g)].map(([, x]) => Number(x));
  assert.equal(places.length, 14);
  assert.ok(places.every((x) => x >= 13 && x <= 87));
});

test('佐伯の約束は、手紙の話を見た人にだけ出る。隊にいない人のことは書かない', () => {
  const text = (team) => homewardLines(ended({ team })).join('');
  assert.match(text(TEAM), /かならず かえる/);
  assert.doesNotMatch(text([member('hero', '前田'), member('saeki', '佐伯')]), /かならず かえる/);
  assert.doesNotMatch(text([member('hero', '前田')]), /黒田|平田|佐伯/);
});

test('全員が歩き、黒田が最後尾になる。名簿にも全員の名前が出る', () => {
  assert.equal(marchOrder(ended()).at(-1).id, 'kuroda');
  assert.equal(renderEndScreen(ended(), false).match(/hw-walker"/g).length, TEAM.length);
  const roster = renderEndScreen(atRoster(), false);
  TEAM.forEach(({ name }) => assert.ok(roster.includes(name)));
  assert.match(roster, /総員 5名　帰還 5名/);
});

test('勝ち・負け・引き分けは、名簿の1行だけで変わる。記録がない途中のセーブでは出さない', () => {
  const lines = ['win', 'lose', 'draw'].map((finalMatch) => homewardLines(ended({ eventFlags: { finalMatch } })).join());
  assert.equal(new Set(lines).size, 1);
  assert.equal(finalResult(ended({ eventFlags: { finalMatch: 'lose' } })), '敗北');
  assert.doesNotMatch(renderEndScreen(atRoster({ eventFlags: undefined }), false), /御前大試合/);
});

test('選手が付けた名前は、文字としてだけ出す', () => {
  const html = renderEndScreen(atRoster({ team: [member('hero', '<b>x</b>')] }), false);
  assert.ok(html.includes('&lt;b&gt;x&lt;/b&gt;'));
});

test('自軍のどの絵にも、後ろ姿とスタイルがある', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  ['hero', 'mob_1', 'hirata', 'kuroda', 'saeki', 'gaspar', 'washio', 'hayase', 'teim', 'touji', 'akai_1', 'akai_2', 'akai_3', 'unique_pitcher', 'unique_shortstop'].map(lookOf).forEach((look) => {
    assert.ok(existsSync(new URL(`../img/back/${look}.png`, import.meta.url)), look);
    assert.ok(css.includes(`.hw-figure.is-${look} `), look);
  });
});
