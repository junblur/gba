// 怪異ルートの4段目の進み方。終戦の夜 → 夜の鬼哭島 → 幕の向こう → 最後の勝負 → 生還か、異界還リ
// 会話は kaii_end_scenes.js、夜の島の画面は ui_night.js、結末のページは homeward.js
import { grow, openEvent } from './events.js';
import { homePageOf, homePages, nextHomePage } from './homeward.js';
import { BEYOND, ENDINGS, endingOf, FUTAE, LAST_NIGHT, nightOf, RETURN, SENSE_LIMIT, senseOf, VANISH, withKaii, YEARS_LATER } from './kaii.js';
import { TO_ISLAND } from './kaii_end_scenes.js';

export const NIGHT_MESSAGE = '霧の鬼哭島。<em>風が、止んでいる</em>。';
const LAST_TALES = [LAST_NIGHT, BEYOND, RETURN, VANISH, YEARS_LATER];
const GROWN_STATS = ['meet', 'power', 'speed', 'arm', 'defense', 'errorAvoid', 'control', 'staminaStat'];
const STAT_UP = 5;
const SPEED_UP = 2; // 球速（km/h）

export const isLastTale = (id) => LAST_TALES.includes(id);

const setKaii = (state, changes) => Object.assign(state, withKaii(state, changes));

export function openEnding(state) {
  return Object.assign(state, { screen: 'ending', message: '全200週を生き抜いた！' });
}

// 夜の島の、見る所を替える。時間は進まない
export function lookAtNight(state, night) {
  return Object.assign(setKaii(state, { night }), { screen: 'base', message: NIGHT_MESSAGE });
}

// 島では、棚の出し入れだけができる。派遣ではないが、棚が「島にいる」とわかるように、残りの週を1にする
const landAtNight = (state) => lookAtNight(Object.assign(state, { front: 'curse', tourWeeksLeft: 1 }), 'base');

export const leaveIsland = (state) => openEnding(setKaii(state, { night: null }));

// 幕をくぐる。札は、棚に置いていても、懐に入れていく
export const goBeyond = (state) => openEvent(setKaii(state, { night: null, isPlaced: false }), BEYOND);

// 最後の勝負の結果。勝っても、「気配」が強すぎると帰れない
export function settleBattle(state, hasWon) {
  if (nightOf(state) !== 'battle') return state;
  setKaii(state, { night: null, hasWon });
  return openEvent(state, hasWon && senseOf(state) < SENSE_LIMIT ? RETURN : VANISH);
}

// 生還のごほうび。主人公が持っている能力値だけが上がる
function growHero(state) {
  const statsOf = (hero) => ({
    ...Object.fromEntries(GROWN_STATS.filter((key) => typeof hero[key] === 'number').map((key) => [key, STAT_UP])),
    ...(typeof hero.speedKmh === 'number' && { speedKmh: SPEED_UP }),
  });
  state.team = state.team.map((member) => (member.id === 'hero' ? grow(member, { stats: statsOf(member), ability: FUTAE }) : member));
}

function openKaiiEnding(state, ending) {
  if (ending === ENDINGS.back) growHero(state);
  return openEnding(Object.assign(setKaii(state, { ending }), { homePage: 0 }));
}

// 4段目の会話が終わったあと。answer は、終戦の夜に選んだ答え
export function closeLastTale(state, id, answer) {
  if (id === LAST_NIGHT) return answer === TO_ISLAND ? landAtNight(state) : openEnding(state);
  if (id === BEYOND) return lookAtNight(state, 'battle');
  if (id === RETURN) return openKaiiEnding(state, ENDINGS.back);
  if (id === VANISH) return openKaiiEnding(state, ENDINGS.lost);
  return Object.assign(openEnding(state), { homePage: homePages(state).length }); // 数十年後のあとは、名簿へ
}

// 結末のページをめくる。異界還リの帰り道のあとだけ、名簿の前に「数十年後」を見せる
export function turnHomePage(state) {
  const page = homePageOf(state);
  const isLastLine = page === homePages(state).length - 1;
  if (isLastLine && endingOf(state) === ENDINGS.lost && !state.eventCounts?.[YEARS_LATER]) return openEvent(state, YEARS_LATER);
  return Object.assign(state, { homePage: nextHomePage(state) });
}
