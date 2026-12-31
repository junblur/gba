// クリアした部隊の保存と、ほかの人の部隊との対戦。物語のセーブとは別の場所に保存し、物語の進み具合には触らない。
// 画面は ui_versus.js、合言葉は team_code.js、相手チームの形は guest_team.js
import { INITIAL_STATE } from './config.js';
import { helperCode, HELPER_NAME } from './helper_team.js';
import { createGuestTeam } from './guest_team.js';
import { createMatchPrep, lineupTeam, rollTeamConditions } from './lineup.js';
import { rivalTeam, setGuestTeam } from './rivals.js';
import { ROYAL_MATCH_SCHEDULE } from './royal_match.js';
import { decodeTeam, encodeTeam } from './team_code.js';
import { lineupPower } from './team_power.js';
import { rollWeather } from './weather.js';

export const STORY_KEY = 'quietfront.save.v1'; // 物語のセーブ。対戦からは、読むだけ
export const TEAMS_KEY = 'quietfront.teams.v1'; // 残した部隊の合言葉。新しい順
export const VERSUS_KEY = 'quietfront.versus.v1'; // 対戦の途中
export const RUN_KEY = 'quietfront.run.v1'; // 勝ち抜き戦の途中。対戦を出ても残す
const MATCH_WEEK = 200;
const MATCH_TITLE = '交流試合';
const PRACTICE_TITLE = '練習試合';
const GUIDE = '相手を選べ。「試合へ」で、オーダーを決めろ。';
const NO_TEAM = 'この部隊は、試合に出せない。';

function readTeams(storage) {
  try {
    const codes = JSON.parse(storage.getItem(TEAMS_KEY) ?? '[]');
    return Array.isArray(codes) ? codes.filter((code) => decodeTeam(code).ok) : [];
  } catch {
    return [];
  }
}

export const savedTeams = (storage = window.localStorage) => readTeams(storage);

// 物語の途中の部隊。9人そろっていなければ null
function storyCode(storage) {
  try {
    const { team, savedLineup } = JSON.parse(storage.getItem(STORY_KEY) ?? '{}');
    const code = team?.length >= 9 ? encodeTeam({ team, savedLineup }) : null;
    return code && decodeTeam(code).ok ? code : null;
  } catch {
    return null;
  }
}

// 選べる自分の部隊。物語の部隊・残した部隊・助っ人部隊の順
export function ownTeams(storage = window.localStorage) {
  const story = storyCode(storage);
  const saved = savedTeams(storage).filter((code) => code !== story);
  return [...(story ? [{ kind: 'story', code: story }] : []), ...saved.map((code) => ({ kind: 'saved', code })), { kind: 'helper', code: null }];
}
export const OWN_NOTES = { story: '物語の途中の部隊', saved: '残した部隊', helper: '相手に合わせた強さ' };

// 部隊を残す。同じ部隊は、先頭に出し直すだけにする。保存できなければ false
function keepTeam(code, storage) {
  try {
    storage.setItem(TEAMS_KEY, JSON.stringify([code, ...readTeams(storage).filter((other) => other !== code)]));
    return true;
  } catch {
    return false;
  }
}

const isCleared = ({ screen, team }) => screen === 'ending' && team?.length > 0;

// 結末の画面にいる部隊を残す。ほかの画面では何もしない
export function keepClearedTeam(state, storage = window.localStorage) {
  if (!isCleared(state)) return true;
  return keepTeam(encodeTeam(state), storage);
}

function withOwn(state, code, message, ownKind = state.versus.ownKind) {
  const own = decodeTeam(code);
  if (!own.ok) return { ...state, versus: { ...state.versus, ownCode: null, message: message ?? NO_TEAM }, team: [], savedLineup: null };
  return { ...state, team: own.team, savedLineup: own.lineup, versus: { ...state.versus, ownCode: own.code, ownKind, message: message ?? GUIDE } };
}
// 助っ人部隊なら、相手に合わせて作り直す
const useTeam = (state, { kind, code }, message) => withOwn(state, kind === 'helper' ? helperCode(state.versus.rivalWeek) : code, message, kind);

function readRun(storage) {
  try {
    const run = JSON.parse(storage.getItem(RUN_KEY) ?? 'null');
    return Array.isArray(run?.picks) ? run : null;
  } catch {
    return null;
  }
}

// 対戦の画面を開く
// isFromTitle なら、「戻る」で表紙へ戻る
export function openVersus(state, storage = window.localStorage, isFromTitle = false) {
  const isKept = keepClearedTeam(state, storage);
  const blank = {
    ...INITIAL_STATE, screen: 'versus', week: MATCH_WEEK, morale: 50, items: [], eventFlags: {}, team: [], royalMatch: null, matchPrep: null,
    versus: { ownCode: null, rivalCode: null, rivalWeek: null, ownKind: 'helper', isFromTitle, draft: '', message: '', run: readRun(storage) },
  };
  if (!isKept) return withOwn(blank, encodeTeam(state), '部隊を保存できなかった。合言葉をコピーして残しておけ。', 'saved');
  const teams = ownTeams(storage);
  return useTeam(blank, isCleared(state) ? teams.find(({ kind }) => kind === 'saved') ?? teams[0] : teams[0], GUIDE);
}

const say = (state, message, more = {}) => ({ ...state, versus: { ...state.versus, ...more, message } });

function setRival(state, draft) {
  const rival = decodeTeam(draft);
  if (!rival.ok) return say(state, rival.message, { draft });
  return withRival(state, { rivalCode: rival.code, rivalWeek: null }, rival.name);
}

function withRival(state, rival, name) {
  const text = `${name}が相手だ。「試合へ」で、オーダーを決めろ。`;
  const next = say(state, text, { draft: '', ...rival });
  return next.versus.ownKind === 'helper' ? useTeam(next, { kind: 'helper' }, text) : next;
}

// 物語の6つの相手から選ぶ
function setFoe(state, week) {
  const foe = ROYAL_MATCH_SCHEDULE.find((match) => match.week === Number(week));
  return foe ? withRival(state, { rivalCode: null, rivalWeek: foe.week }, foe.enemyTeam) : state;
}

function setOwn(state, draft, storage) {
  const own = decodeTeam(draft);
  if (!own.ok) return say(state, own.message, { draft });
  const isKept = keepTeam(own.code, storage);
  return withOwn(say(state, '', { draft: '' }), own.code, isKept ? `${own.name}を、自分の部隊に加えた。` : `${own.name}で戦う。保存はできなかった。`, 'saved');
}

function nextOwn(state, storage) {
  const teams = ownTeams(storage);
  const { ownKind, ownCode } = state.versus;
  const at = teams.findIndex(({ kind, code }) => kind === ownKind && (kind === 'helper' || code === ownCode));
  return useTeam(state, teams[(at + 1) % teams.length], GUIDE);
}

// 試合前の準備。両チームの全員の調子を決める
function prepare(state, random) {
  if (state.team.length === 0) return say(state, NO_TEAM);
  if (state.versus.rivalWeek) return preparePractice(state, random);
  const rival = decodeTeam(state.versus.rivalCode);
  if (!rival.ok) return say(state, GUIDE);
  const fresh = withOwn(state, state.versus.ownCode);
  const guest = createGuestTeam(rival);
  setGuestTeam(guest);
  const enemyConditions = rollTeamConditions(guest.nine, undefined, random);
  const match = {
    week: MATCH_WEEK, title: MATCH_TITLE, enemyTeam: guest.name, enemyPower: guest.power, isGuest: true,
    shownPower: lineupPower(rival.team, rival.lineup, enemyConditions),
  };
  return { ...fresh, screen: 'match_intro', versus: { ...fresh.versus, match }, matchPrep: { ...createMatchPrep(fresh, random), enemyConditions } };
}

// 物語の相手との練習試合。強さ・球場・天気・采配は物語と同じで、勝っても負けても物語には響かない
function preparePractice(state, random) {
  const foe = ROYAL_MATCH_SCHEDULE.find(({ week }) => week === state.versus.rivalWeek);
  const fresh = withOwn(state, state.versus.ownCode);
  setGuestTeam(null);
  const prep = { ...createMatchPrep(fresh, random), weather: rollWeather(foe.enemyTeam, random), enemyConditions: rollTeamConditions(rivalTeam(foe.enemyTeam).players, undefined, random) };
  return { ...fresh, screen: 'match_intro', versus: { ...fresh.versus, match: { ...foe, title: PRACTICE_TITLE, isPractice: true } }, matchPrep: prep };
}

// 試合に渡す相手と、自軍の戦力。物語の試合では null
export const versusMatch = ({ versus, team, matchPrep }) => (versus?.match
  ? { ...versus.match, ownPower: lineupPower(team, matchPrep.lineup) } : null);

function finish(state) {
  const { score, enemyTeam } = state.royalMatch;
  const result = score.team > score.enemy ? 'で勝った！' : score.team < score.enemy ? 'で敗れた……。' : 'で引き分けた。';
  const text = `${enemyTeam}に ${score.team}対${score.enemy} ${result}`;
  return say({ ...withOwn(state, state.versus.ownCode), screen: 'versus', royalMatch: null, matchPrep: null }, text, { match: null });
}

const back = (state) => say({ ...state, screen: 'versus', matchPrep: null }, GUIDE, { match: null });

// 対戦の操作。新しい state を返す
export function versusAction(state, action, { draft = state.versus?.draft ?? '', week = null, storage = window.localStorage, random = Math.random } = {}) {
  const now = state.versus ? { ...state, versus: { ...state.versus, draft } } : state;
  switch (action) {
    case 'versus-rival': return setRival(now, draft);
    case 'versus-foe': return setFoe(now, week);
    case 'versus-own': return setOwn(now, draft, storage);
    case 'versus-next-own': return nextOwn(now, storage);
    case 'versus-prepare': return prepare(now, random);
    case 'versus-back': return back(now);
    case 'versus-finish': return finish(now);
    default: return now;
  }
}

export const sayVersus = (state, { message, draft = state.versus?.draft }) => (state.versus ? say(state, message, { draft }) : state);

// 対戦の途中から開き直したとき。試合の相手も用意し直す。途中でなければ null
export function loadVersus(storage = window.localStorage) {
  try {
    const state = JSON.parse(storage.getItem(VERSUS_KEY) ?? 'null');
    if (!state?.versus) return null;
    if (state.versus.rivalWeek || state.versus.match?.isGauntlet) return state; // 勝ち抜き戦（gauntlet.js）の相手は、いつもの部隊
    const rival = decodeTeam(state.versus.rivalCode);
    if (rival.ok) setGuestTeam(createGuestTeam(rival));
    if (state.versus.match && !rival.ok) return null;
    return state;
  } catch {
    return null;
  }
}

// run は、続きを残しておく勝ち抜き戦
export function closeVersus(storage = window.localStorage, run = null) {
  try {
    if (run && run.phase !== 'over') storage.setItem(RUN_KEY, JSON.stringify(run));
    else storage.removeItem(RUN_KEY);
  } catch { /* 保存できなければ、続きは残らない */ }
  setGuestTeam(null);
  storage.removeItem(VERSUS_KEY);
}
