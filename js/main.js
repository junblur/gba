import { INITIAL_STATE } from './config.js';
import { canRest } from './hardship.js';
import { createInitialItems, useItem } from './items.js';
import {
  createStoryPrep,
  applyMatchTactic,
  createRoyalMatchState,
  getRunnerNames,
  getOwnCatcherOnField,
  getFormsOnField,
  getOwnMemberOnField,
  advanceUntilInterventionOrEnd,
  battingStatsOf, previewPitch,
  useConfirmed, useMessenger,
} from './royal_match.js';
import { ensureBench } from './bench.js';
import { autoLineup, pickMember } from './lineup.js';
import { listenLongPress } from './long_press.js';
import { migrateState } from './migrate.js';
import { rivalFaceOnField } from './rival_faces.js';
import { rememberMatch } from './events.js';
import { replacePlaceholders, syncRoster } from './roster.js';
import { classifyPlay, HOLD_MS, showMatchEffect, showNews } from './match_effects.js';
import { startBoard } from './board_view.js';
import { bgmFor, jingleFor } from './bgm.js';
import { boardCues } from './match_cues.js';
import { createMatchSound } from './match_sound.js';
import { ambienceFor } from './ambience.js';
import { alarmOf } from './alarm.js';
import { talkSoundOf } from './talk_sound.js';
import { createInserts, preloadFinish, preloadInserts, preloadSurgery } from './insert.js';
import { createStampShow } from './ui_result.js';
import { loadSoundSwitch, saveSoundSwitch, startOnFirstTap } from './sound_switch.js';
import { hasMedal, rollMatchAwards, withMedal } from './ability_awards.js';
import { rollTalent } from './talent.js';
import { applyStrength } from './strengths.js';
import { giveMatchReward, rewardOf, rollMateGrowth } from './match_reward.js';
import { beforeRecap, hasBoard } from './recap.js';
import { renderRewardScreen } from './ui_reward.js';
import { describeChange } from './scoreboard.js';
import { startFormPreview } from './form_preview.js';
import { startDuel, startIdle } from './match_scene.js';
import { closeTurn, openTurn, showTurn, turningPointOf } from './turning_point.js';
import { FORM_CHOICES } from './player_forms.js';
import { showPitchCall, showPitchTag } from './pitch_call.js';
import {
  closeMissionResult,
  createHeroAndTeam,
  doEarlyReturn,
  doMission, doRest,
  ensureNineMembers,
  nextEventPage,
  skipTalk,
  startStory,
  chooseShelter, resolveBomb, selectFront,
  upgradeHero,
} from './flow.js';
import {
  renderBaseScreen,
  renderBombFallScreen,
  renderBombScreen,
  renderCommandScreen,
  renderEndScreen,
  renderEventScreen,
  renderHandheldControls,
  renderHeroFormScreen,
  renderMemberDetailScreen,
  renderMissionResultScreen,
  renderRosterScreen,
  renderRoyalMatchScreen,
  renderTopBar,
  renderUpgradeScreen,
} from './ui.js';
import { bestSide, BUNTS, SHIFTS } from './shift.js';
import { getControl, setControl } from './control_switch.js';
import { hideSkillWord, showSkillWord, skillWord, startAim, startSwing, startThrow } from './manual_view.js';
import { rollCourse } from './course.js';
import { isSmallBall } from './small_ball.js';
import { autoField, commitSubstitution, needsDefense, openSubstitution, pickSubstitute } from './substitution.js';
import { nextHomePage } from './homeward.js';
import { finishTalk, fitTalk, isSameTalk, showTalk } from './ui_event.js';
import { departHint, frontIndex } from './ui_map.js';
import { leaveClinic } from './clinic.js';
import { askClinic, performSurgery, renderClinicScreen } from './ui_clinic.js';
import { createDenHandler, renderDenScreen } from './ui_den.js';
import { isLineupTab, renderLineupScreen } from './ui_lineup.js';
import { renderSubstitutionScreen } from './ui_substitution.js';
import { closeVersus, keepClearedTeam, loadVersus, savedTeams, versusMatch, VERSUS_KEY } from './versus.js';
import { createEnlistment, renderEnlistScreen } from './ui_enlist.js';
import { createSmokeShow, renderSmokeScreen, SMOKE_CLOSED } from './ui_smoke.js';
import { keepBroken, rescueState, startSafely } from './rescue.js';
import { createVersusHandler, renderVersusScreen } from './ui_versus.js';

const STORAGE_KEY = 'quietfront.save.v1';

// hasMedal は、前のプレイの主人公から「生還勲章」を引き継ぐとき true
function createBlankState(hasMedal = false) {
  return {
    hasMedal,
    ...INITIAL_STATE,
    screen: 'create_hero',
    prevScreen: 'command',
    tourWeeksLeft: 4,
    points: 15,
    visitedFronts: [],
    selectedMemberIndex: 0,
    viewTab: 'team',
    items: createInitialItems(),
    activeSmoke: null,
    royalMatch: null,
    matchPrep: null,
    savedLineup: null,
    message: '名前と守備位置を決めて入隊せよ！',
    lastMission: null,
    team: [],
  };
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createBlankState();
    const migrated = migrateState(JSON.parse(raw));
    if (!migrated) return createBlankState();
    if (typeof migrated.tourWeeksLeft !== 'number') migrated.tourWeeksLeft = 4;
    if (typeof migrated.points !== 'number') migrated.points = 15;
    if (!migrated.prevScreen) migrated.prevScreen = 'base';
    if (!Array.isArray(migrated.items)) migrated.items = createInitialItems();
    if (!migrated.viewTab) migrated.viewTab = 'team';
    return syncRoster(migrated);
  } catch {
    return createBlankState();
  }
}

function saveState(state) {
  try {
    window.localStorage.setItem(state.versus ? VERSUS_KEY : STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

let state = loadVersus() ?? loadState();
let soundEnabled = loadSoundSwitch();
const matchSound = createMatchSound();
const inserts = createInserts({ sound: matchSound, render: () => render() });
const smokeShow = createSmokeShow({ sound: matchSound });
const stampShow = createStampShow({ sound: matchSound });
let ambienceName = null; // いまの場面の環境音
const enlistment = createEnlistment({ submit: enlistHero });
const MANUAL_FROM_MS = 420; // 自操作式で投げたあと、映像を始める時刻
const THROWN_KEPT = 2; // 「読まれる」かを決めるために覚えておく球の数
let formView = 'bat'; // フォームの見本に出す動き
let lastForm = ''; // フォームの画面で、最後に変えた項目
let stopPreview = () => {};
let cursorIndex = 0;
let activeDuel = null;
let activeBoard = null; // 得点ボードを出している間だけ入る
let isBoardWaiting = false; // 打席の結果のあとに、得点ボードを出す
let stopIdle = () => {};

function render() {
  const app = document.getElementById('app');
  if (!app) return;
  matchSound.setTalk(talkSoundOf(state));

  // 会話の途中は、画面を作り直さず、人物を動かす。続けて別の話が始まったときは、景色と人物が替わるので作り直す
  if (state.screen === 'event' && isSameTalk(document, state)) {
    showTalk(document, state, cursorIndex);
    return;
  }

  let body = '';
  switch (state.screen) {
    case 'create_hero':
      body = renderEnlistScreen(enlistment.draft(), hasMedal(state));
      break;
    case 'versus':
      body = renderVersusScreen(state);
      break;
    case 'command':
      body = renderCommandScreen(state, cursorIndex);
      break;
    case 'upgrade':
      body = renderUpgradeScreen(state);
      break;
    case 'bomb':
      body = renderBombScreen(state, cursorIndex);
      break;
    case 'bomb_fall':
      body = renderBombFallScreen(state);
      break;
    case 'mission_result':
      body = renderMissionResultScreen(state);
      break;
    case 'event':
      body = renderEventScreen(state);
      break;
    case 'clinic':
      body = renderClinicScreen(state, cursorIndex);
      break;
    case 'den':
      body = renderDenScreen(state, cursorIndex);
      break;
    case 'roster':
      body = renderRosterScreen(state, savedTeams().length > 0);
      break;
    case 'smoke_insert':
      body = renderSmokeScreen(state);
      break;
    case 'forms':
      body = renderHeroFormScreen(state, formView);
      break;
    case 'member_detail':
      body = renderMemberDetailScreen(state);
      break;
    case 'match_intro':
      body = renderLineupScreen(state);
      break;
    case 'royal_match':
      body = state.royalMatch?.sub ? renderSubstitutionScreen(state) : renderRoyalMatchScreen(isBoardWaiting ? { ...state, royalMatch: beforeRecap(state.royalMatch) } : state);
      break;
    case 'match_reward':
      body = renderRewardScreen(state);
      break;
    case 'gameover':
      body = renderEndScreen(state, true);
      break;
    case 'ending':
      body = renderEndScreen(state, false);
      break;
    case 'mission_select':
      body = renderBaseScreen(state, cursorIndex);
      break;
    default:
      state.screen = 'base';
      body = renderBaseScreen(state, cursorIndex);
      break;
  }

  const listTop = app.querySelector('.upgrade-panel, .mg-list')?.scrollTop ?? 0; // 能力を上げたり伝令を選んだりしても、一覧は見ていた所のままにする
  app.innerHTML = `
    <div class="handheld-shell">
      ${renderTopBar(soundEnabled)}
      <div class="handheld-screen-bezel">
        ${body}
      </div>
      ${renderHandheldControls()}
    </div>
  `;
  app.querySelector('.upgrade-panel, .mg-list')?.scrollTo(0, listTop);
  if (state.screen === 'event') showTalk(document, state, cursorIndex);
  else fitTalk(document); // 結末の景色も、会話と同じ大きさ合わせをする
  showIdleDuel();
  smokeShow.sync(state);
  stampShow.sync(app, state);
  matchSound.setMurmur(state.screen === 'royal_match');
  ambienceName = ambienceFor(state, ambienceName);
  matchSound.setAmbience(ambienceName);
  matchSound.setBgm(bgmFor(state, isBoardWaiting));
  if (!['royal_match', 'match_reward', 'versus'].includes(state.screen)) matchSound.stopJingle(); // 賞状や、対戦の結果の画面までは続ける
  matchSound.setBomb({ bomb: {}, bomb_fall: state.bomb }[state.screen] ?? null);
  if (['base', 'mission_select'].includes(state.screen)) {
    preloadInserts(document.body, state.front);
    matchSound.prepareBugle();
  }
  if (state.screen === 'clinic') {
    preloadSurgery(document.body);
    matchSound.prepareBugle();
  }
  if (state.screen === 'royal_match') preloadFinish(document.body);
  stopPreview();
  stopPreview = state.screen === 'forms' ? startFormPreview(document, state.team[0], lastForm.endsWith('Routine')) : () => {};
}

// いまの打者が打席に入った時刻。画面を描き直しても、所作は最初からやり直さない
let entry = { key: '', startMs: 0 };
function entryStartMs(match) {
  const key = [state.week, match.inningNum, match.half, match.batterIndex, match.enemyBatterIndex, getOwnMemberOnField(state, match)?.id].join('/');
  if (key !== entry.key) entry = { key, startMs: performance.now() };
  return entry.startMs;
}

function showIdleDuel() {
  stopIdle();
  stopIdle = () => {};
  if (activeDuel || manual || !document.querySelector('.rm-scene')) return;
  const match = state.royalMatch;
  if (!match) return;
  hideSkillWord(document);
  stopIdle = startIdle(document, match.half === 'top', {
    ownMemberId: getOwnMemberOnField(state, match)?.id,
    ownCatcherId: getOwnCatcherOnField(state, match)?.id,
    rivalFace: rivalFaceOnField(match),
    forms: getFormsOnField(state, match),
  }, entryStartMs(match));
}

// 指示のない打席を、得点ボードで見せてから、次の出番に進む
function presentBoard() {
  isBoardWaiting = true; // ボードのうしろの試合画面は、進める前のまま
  render();
  stopIdle();
  activeBoard = startBoard({
    screen: document.querySelector('.game-screen'),
    match: state.royalMatch,
    onScene: (scene) => {
      boardCues(scene).forEach(([name, volume]) => matchSound.play(name, volume));
      if (scene.done) matchSound.playJingle(jingleFor(state.royalMatch.score));
    },
    onDone: () => {
      activeBoard = null;
      isBoardWaiting = false;
      if (isMatchOver()) inserts.finish(state, leaveMatch); // 終わった試合の画面には戻らない
      else renderWithNews();
    },
  });
}

const isMatchOver = () => state.screen === 'royal_match' && Boolean(state.royalMatch?.done);
const leaveMatch = () => handleAction('finish-royal-match');
const renderWithNews = () => { render(); showNews(document, state.royalMatch); };

// 1球ごとに判定を出し、結果が決まった瞬間に得点・走者・結果の札を出す
// ---- 自操作式（manual_view.js） ----
let manual = null; // 球を待っている間・しるしを動かしている間の画面
const canPlayManually = (tacticId) => getControl().isManual && !isSmallBall(tacticId);

// 作戦を選んだあと、打つか投げるかの画面を始める。終わったら、腕前をつけて打席を進める
function startManual(tacticId) {
  const match = state.royalMatch;
  const own = getOwnMemberOnField(state, match);
  const ids = { ownMemberId: own?.id ?? null, ownCatcherId: getOwnCatcherOnField(state, match)?.id ?? null, rivalFace: rivalFaceOnField(match), forms: getFormsOnField(state, match, tacticId) };
  const finish = (skill) => {
    manual = null;
    handleAction('match-manual', { dataset: { tacticId }, skill });
  };
  stopIdle();
  stopIdle = () => {};
  hideSkillWord(document);
  document.querySelector('.rm-field-stage')?.classList.add('is-manual');
  if (match.half === 'top') {
    const preview = previewPitch(state, match, tacticId);
    const { batter, pitcher } = ids.forms;
    const course = rollCourse(preview.pitch.type, { isLeftBatter: batter.isLeft, isLeftPitcher: pitcher.isLeft });
    const swing = (aim) => {
      manual = startSwing({ root: document, ids, tacticId, meet: battingStatsOf(own).meet, preview, isBall: Math.random() < preview.ballRate, course, aim, onDone: finish });
    };
    if (getControl().hasAim) manual = startAim({ root: document, ids, balls: preview.balls, onPick: swing, onCancel: () => { manual = null; render(); } });
    else swing(undefined);
  } else {
    manual = startThrow({ root: document, ids, pitcher: own, thrown: match.thrown ?? [], onDone: finish, onCancel: () => { manual = null; render(); } });
  }
}

// 自操作式の映像。打つ側は当たる瞬間から、投げる側は1球だけを見せる
const manualPlay = (play, skill) => play && {
  ...play, pitches: [], word: skillWord(skill), manual: skill.touch ? { isSeen: true, gapMs: skill.gapMs, course: skill.isBall ? null : skill.course } : null,
};

function presentPlay(play) {
  const turn = turningPointOf(play);
  const showResult = () => {
    render();
    const stage = document.querySelector('.rm-field-stage');
    if (turn) showTurn(stage, play, turn);
    else showMatchEffect(stage, play);
  };
  stopIdle();
  isBoardWaiting = hasBoard(state.royalMatch);
  document.querySelector('.rm-field-stage')?.classList.add('is-playing');
  activeDuel = startDuel({
    root: document,
    play,
    fromMs: play.word ? MANUAL_FROM_MS : 0,
    holdMs: HOLD_MS[classifyPlay(play)],
    turn,
    onTurn: () => {
      openTurn(document.querySelector('.rm-field-stage'));
      matchSound.duckBgm();
      matchSound.play('heart', 0.9);
      matchSound.play('heart', 0.9, 750);
    },
    onSound: (name, volume) => matchSound.play(name, volume),
    onCall: (pitch, number) => showPitchCall(document, pitch, number, play.pitchesBefore),
    onLastPitch: () => {
      showPitchTag(document, play.lastPitch);
      if (play.word) showSkillWord(document, play.word);
    },
    onResult: showResult,
    onDone: () => {
      activeDuel = null;
      matchSound.unduckBgm();
      if (isBoardWaiting) {
        presentBoard();
        return;
      }
      closeTurn(document);
      showIdleDuel();
      showNews(document, state.royalMatch, describeChange(play, state.royalMatch));
    },
  });
}

// 試合前の画面に入ったら、調子とオーダーを用意する
function prepareMatch() {
  if (state.screen !== 'match_intro' || state.matchPrep?.week === state.week) return;
  ensureBench(ensureNineMembers(state));
  state.matchPrep = createStoryPrep(state);
  saveState(state); // 開き直しても、調子が変わらないようにする
}

// 長押しの画面は、試合前と選手交代の両方で使う
function setDetail(detailId) {
  if (state.royalMatch?.sub) state.royalMatch.sub = { ...state.royalMatch.sub, detailId };
  else if (state.matchPrep) state.matchPrep = { ...state.matchPrep, detailId };
}

// ごほうびを渡して、試合を片づける。帰還の回復や、200週を終えたときのエンディングは、任務のあとと同じにする
function finishRoyalMatch() {
  const match = state.royalMatch;
  const won = (match?.score?.team ?? 0) > (match?.score?.enemy ?? 0);
  if (match) giveMatchReward(state, match);
  state = replacePlaceholders({ ...rememberMatch(state, match?.score), royalMatch: null });
  state.week += 1;
  closeMissionResult(state);
  state.message = `${won ? '御前試合に勝利！士気が上がった！' : '御前試合を終えた。'}${state.message}`;
}

// 音の入／切。打席や得点ボードの途中でも、画面を描き直さずに切り替える
// 入隊届が受理されたら、部隊をそろえて話を始める
function enlistHero({ name, pos, hands, strength, ball }) {
  const keepsMedal = hasMedal(state);
  const recruits = createHeroAndTeam(name, pos, hands, applyStrength(rollTalent(pos), strength, ball));
  state = { ...createBlankState(keepsMedal), team: keepsMedal ? withMedal(recruits) : recruits };
  startStory(state);
  cursorIndex = 0;
  saveState(state);
  render();
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  saveSoundSwitch(soundEnabled);
  matchSound.setOn(soundEnabled);
  const bezel = document.createElement('div');
  bezel.innerHTML = renderTopBar(soundEnabled);
  document.querySelector('.handheld-top-bezel').replaceWith(bezel.firstElementChild);
}

// 賭場の画面の操作（ui_den.js）
const handleDen = createDenHandler({
  sound: matchSound, showEntrance: (onEnd) => inserts.descend(onEnd),
  getState: () => state,
  commit({ keepsCursor }) {
    if (!keepsCursor) cursorIndex = 0;
    saveState(state);
    render();
  },
});

// 対戦の画面の操作（ui_versus.js）
const handleVersus = createVersusHandler({
  getState: () => state,
  setState(next) { state = next; cursorIndex = 0; saveState(state); render(); },
  saveState, loadState,
});

function handleAction(action, target) {
  if (action === 'toggle-sound') {
    toggleSound();
    return;
  }
  if (enlistment.isStamping()) {
    enlistment.skip();
    return;
  }
  if (inserts.tap()) return;
  if (manual) return; // 自操作式の間は、manual_view.js が受け取る
  if (activeBoard) {
    activeBoard.tap();
    return;
  }
  if (activeDuel && !activeDuel.hasResult()) {
    activeDuel.skipToResult(); // 結果が出る前の操作は、結果まで進めるだけにする
    return;
  }
  activeDuel?.stop();
  activeDuel = null;
  matchSound.unduckBgm();
  if (isBoardWaiting) {
    presentBoard(); // 結果の札を見ている間に押したら、すぐ得点ボードへ進む
    return;
  }

  if (action.startsWith('den-')) {
    handleDen(action, target);
    return;
  }
  if (action.startsWith('versus-')) {
    handleVersus(action);
    return;
  }

  let playToShow = null;
  const screenBefore = state.screen;
  let sortie = null; // これから見せる出撃（選んだときの戦線と任務）
  let hasSkipped = false; // 映像なしで試合が進んだ
  switch (action) {
    case 'pad-dir': {
      enlistment.keepName(); // 描き直しても、書きかけの名前を残す
      const dir = target.dataset.dir;
      const buttons = document.querySelectorAll('.cmd-dock .tile-btn');
      if (buttons.length > 0) {
        if (dir === 'right' || dir === 'down') {
          cursorIndex = (cursorIndex + 1) % buttons.length;
        } else {
          cursorIndex = (cursorIndex - 1 + buttons.length) % buttons.length;
        }
      }
      render();
      return;
    }
    case 'pad-a': {
      if (state.matchPrep?.detailId || state.royalMatch?.sub?.detailId) {
        handleAction('lineup-detail-close', target);
        return;
      }
      const activeBtn =
        document.querySelector('.cmd-dock .tile-btn.is-cursor') ||
        document.querySelector('.cmd-dock .tile-btn');
      if (activeBtn && !activeBtn.disabled) {
        handleAction(activeBtn.dataset.action, activeBtn);
      }
      return;
    }
    case 'pad-b': {
      if (state.royalMatch?.confirm || state.royalMatch?.messenger || state.royalMatch?.isShowingAbilities) {
        Object.assign(state.royalMatch, { confirm: null, messenger: null, isShowingAbilities: false });
      } else if (state.royalMatch?.aim || state.royalMatch?.isChoosingShift || state.royalMatch?.isShowingAll) {
        Object.assign(state.royalMatch, { aim: null, isChoosingShift: false, isShowingAll: false });
      } else if (state.royalMatch?.sub) {
        if (state.royalMatch.sub.detailId) setDetail(null);
        else state.royalMatch.sub = null;
      } else if (state.screen === 'clinic' && state.clinic?.asking) {
        askClinic(state, null);
        cursorIndex = 0;
      } else if (state.screen === 'match_intro') {
        state.matchPrep = { ...state.matchPrep, selectedId: null, detailId: null };
      } else if (state.screen === 'smoke_insert') {
        Object.assign(state, SMOKE_CLOSED);
      } else if (state.screen === 'mission_select') {
        state.screen = 'base';
        cursorIndex = 0;
      } else if (state.screen === 'forms') {
        state.screen = 'member_detail';
      } else if (state.screen === 'member_detail') {
        state.screen = 'roster';
      } else if (state.screen === 'roster' || state.screen === 'upgrade') {
        state.screen = state.prevScreen || 'base';
      }
      break;
    }
    case 'pick-hand':
    case 'pick-pos':
    case 'pick-strength':
      enlistment.pick(target.dataset);
      break;
    case 'open-forms':
      state.screen = 'forms';
      lastForm = '';
      formView = state.team[0].pos === '投' ? 'pitch' : 'bat';
      break;
    case 'form-view':
      formView = target.dataset.value;
      break;
    case 'set-form': {
      const { form, value } = target.dataset;
      if (Object.hasOwn(FORM_CHOICES[form] ?? {}, value)) state.team[0][form] = value;
      lastForm = form;
      break;
    }
    case 'close-forms':
      state.screen = 'member_detail';
      break;
    case 'start-game':
      enlistment.stamp();
      return;
    case 'select-front': {
      const frontId = target.dataset.front || 'south';
      const index = frontIndex(frontId);
      if (index !== cursorIndex) { // 1回目は選ぶだけ。選んである戦線をもう一度押すと出発する
        cursorIndex = index;
        state.message = departHint(frontId);
        break;
      }
      selectFront(state, frontId);
      cursorIndex = 0;
      break;
    }
    case 'clinic-ask':
      askClinic(state, target.dataset.treatment);
      cursorIndex = 0;
      break;
    case 'clinic-operate':
      cursorIndex = 0;
      performSurgery(state, target.dataset.treatment, { save: () => saveState(state), render: () => render(), inserts, sound: matchSound });
      return;
    case 'clinic-leave':
      leaveClinic(state);
      cursorIndex = 0;
      break;
    case 'do-early-return':
      doEarlyReturn(state);
      break;
    case 'goto-upgrade':
      state.prevScreen = state.screen === 'command' ? 'command' : 'base';
      state.screen = 'upgrade';
      state.message = '上げる能力を選んでください。';
      break;
    case 'upgrade-hero': {
      const stat = target.dataset.stat;
      if (stat) upgradeHero(state, stat);
      break;
    }
    case 'goto-roster':
      state.prevScreen = state.screen === 'command' ? 'command' : 'base';
      state.screen = 'roster';
      state.itemNote = null;
      break;
    case 'open-member':
      state.selectedMemberIndex = Number(target.dataset.index ?? 0);
      state.screen = 'member_detail';
      break;
    case 'goto-roster-back':
      state.screen = 'roster';
      break;
    case 'goto-prev':
      state.screen = state.prevScreen || 'base';
      cursorIndex = 0;
      break;
    case 'manual-save': {
      const ok = saveState(state);
      state.message = ok ? '現在の進行状況をセーブしました！' : 'セーブに失敗しました…';
      break;
    }
    case 'open-missions':
      state.screen = 'mission_select';
      cursorIndex = 0;
      break;
    case 'close-missions':
      state.screen = 'base';
      cursorIndex = 0;
      break;
    case 'do-mission': {
      const risk = target.dataset.risk || 'normal';
      sortie = { front: state.front, riskId: risk }; // 任務のあとの命令で、戦線が移ることがある
      doMission(state, risk);
      cursorIndex = 0;
      break;
    }
    case 'do-rest':
      if (!canRest(state)) return;
      sortie = { front: state.front, riskId: 'rest' };
      doRest(state);
      cursorIndex = 0;
      break;
    case 'choose-shelter':
      chooseShelter(state, Number(target.dataset.choice ?? 0));
      cursorIndex = 0;
      break;
    case 'resolve-bomb': {
      const choice = Number(target.dataset.choice ?? 0);
      resolveBomb(state, choice);
      cursorIndex = 0;
      break;
    }
    case 'close-mission':
      closeMissionResult(state);
      cursorIndex = 0;
      break;
    case 'event-skip':
      finishTalk();
      skipTalk(state);
      cursorIndex = 0;
      break;
    case 'event-next':
      if (finishTalk()) return; // 文字が出ている途中なら、最後まで出すだけにする
      nextEventPage(state);
      cursorIndex = 0;
      break;
    case 'finish-match-temp':
      state.week += 1;
      state.screen = (state.tourWeeksLeft ?? 0) <= 0 ? 'command' : 'base';
      state.message = '御前試合を終えた。';
      cursorIndex = 0;
      break;
    case 'switch-view-tab': {
      state.viewTab = target.dataset.tab === 'items' ? 'items' : 'team';
      state.itemNote = null;
      cursorIndex = 0;
      break;
    }
    case 'use-item': {
      const itemId = target.dataset.itemId;
      const res = useItem(state, itemId);
      state.itemNote = res?.msg ?? null;
      cursorIndex = 0;
      break;
    }
    case 'close-smoke':
      Object.assign(state, SMOKE_CLOSED);
      cursorIndex = 0;
      break;
    case 'skip-smoke':
      smokeShow.skip();
      return;
    case 'lineup-tab':
      state.matchPrep = { ...state.matchPrep, tab: isLineupTab(target.dataset.tab) ? target.dataset.tab : 'order', selectedId: null, refusedId: null };
      break;
    case 'lineup-pick':
      state.matchPrep = pickMember(state.matchPrep, target.dataset.memberId, state.team);
      break;
    case 'lineup-detail':
      setDetail(target.dataset.memberId);
      break;
    case 'lineup-detail-close':
      setDetail(null);
      break;
    case 'lineup-auto':
      state.matchPrep = { ...state.matchPrep, lineup: autoLineup(state.team, state.matchPrep.conditions), selectedId: null, refusedId: null };
      break;
    case 'lineup-reset':
      state.matchPrep = { ...state.matchPrep, lineup: state.matchPrep.initial, selectedId: null, refusedId: null };
      break;
    case 'start-royal-match': {
      state.royalMatch = createRoyalMatchState(state, versusMatch(state), state.matchPrep, getControl());
      state.savedLineup = state.matchPrep.lineup;
      state.matchPrep = null;
      state.screen = 'royal_match';
      hasSkipped = true;
      cursorIndex = 0;
      break;
    }
    case 'match-shift-open':
      Object.assign(state.royalMatch, { isChoosingShift: !state.royalMatch.isChoosingShift, confirm: null });
      break;
    case 'match-shift':
      if (target.dataset.shift in SHIFTS) state.royalMatch.ownShift = target.dataset.shift;
      break;
    case 'match-aim':
      state.royalMatch.aim = { ...state.royalMatch.aim, side: target.dataset.side };
      break;
    case 'match-aim-cancel':
      state.royalMatch.aim = null;
      break;
    case 'match-aim-commit': {
      const { tacticId, side } = state.royalMatch.aim;
      applyMatchTactic(state, state.royalMatch, tacticId, side);
      playToShow = state.royalMatch.instructedPlay;
      cursorIndex = 0;
      break;
    }
    case 'match-all-open': case 'match-all-close':
      Object.assign(state.royalMatch, { isShowingAll: action === 'match-all-open', confirm: null });
      cursorIndex = 0;
      break;
    case 'match-tactic': {
      const { tacticId } = target.dataset;
      if (state.royalMatch) state.royalMatch.isShowingAll = false;
      if (state.royalMatch?.half === 'top' && tacticId in BUNTS) {
        // バントは、転がす方向を選んでから進める
        state.royalMatch.aim = { tacticId, side: bestSide(state.royalMatch.enemyShift, tacticId, getRunnerNames(state.royalMatch)) };
      } else if (state.royalMatch && canPlayManually(tacticId)) {
        startManual(tacticId);
        return;
      } else if (state.royalMatch) {
        applyMatchTactic(state, state.royalMatch, tacticId);
        playToShow = state.royalMatch.instructedPlay;
      }
      cursorIndex = 0;
      break;
    }
    case 'match-manual': {
      const { dataset: { tacticId }, skill } = target;
      if (!skill || !state.royalMatch) return;
      if ('ball' in skill) state.royalMatch.thrown = [...(state.royalMatch.thrown ?? []), skill.ball].slice(-THROWN_KEPT);
      applyMatchTactic(state, state.royalMatch, tacticId, null, skill);
      playToShow = manualPlay(state.royalMatch.instructedPlay, skill);
      cursorIndex = 0;
      break;
    }
    case 'match-control':
      setControl({ isManual: target.dataset.manual === 'true' });
      break;
    case 'match-pace':
      setControl({ isPeakOnly: target.dataset.peak === 'true' });
      state.royalMatch.isPeakOnly = getControl().isPeakOnly;
      break;
    case 'match-rush':
      Object.assign(state.royalMatch, { confirm: 'rush', aim: null, isChoosingShift: false });
      cursorIndex = 0;
      break;
    case 'match-aimmode':
      setControl({ hasAim: !getControl().hasAim });
      break;
    case 'match-ring':
      setControl({ hasRing: !getControl().hasRing });
      break;
    case 'match-denrei': case 'mg-pick': case 'mg-close': case 'mg-send':
      useMessenger(state, state.royalMatch, action, target.dataset.memberId);
      break;
    case 'ab-open': case 'ab-close':
      state.royalMatch.isShowingAbilities = action === 'ab-open';
      break;
    case 'match-unique':
      // すぐには使わず、「使う／やめる」を確かめる
      Object.assign(state.royalMatch, { confirm: 'unique', aim: null, isChoosingShift: false });
      break;
    case 'match-confirm-cancel': case 'match-confirm-use':
      hasSkipped = action === 'match-confirm-use' && state.royalMatch.confirm === 'rush';
      useConfirmed(state, state.royalMatch, action === 'match-confirm-use');
      cursorIndex = 0;
      break;
    case 'match-sub':
      if (state.royalMatch) openSubstitution(state, Object.assign(state.royalMatch, { aim: null, confirm: null }));
      break;
    case 'sub-tab':
      openSubstitution(state, state.royalMatch, target.dataset.tab);
      break;
    case 'sub-pick':
      pickSubstitute(state.royalMatch, target.dataset.memberId, state.team);
      break;
    case 'sub-auto':
      autoField(state, state.royalMatch);
      break;
    case 'sub-close':
      state.royalMatch.sub = null;
      break;
    case 'sub-commit': {
      const wasWaiting = needsDefense(state.royalMatch);
      // 守備位置が決まったら、止めていた試合を進める
      if (commitSubstitution(state, state.royalMatch) && wasWaiting) {
        advanceUntilInterventionOrEnd(state, state.royalMatch);
        hasSkipped = true;
      }
      break;
    }
    case 'finish-royal-match':
      if (!state.royalMatch?.done) return;
      if (state.versus) return void handleVersus('versus-finish');
      cursorIndex = 0;
      state.royalMatch.awards ??= rollMatchAwards(state, state.royalMatch); // 開き直しても変わらないよう、1回だけ決めて残す
      state.royalMatch.matePitches ??= rollMateGrowth(state, state.royalMatch);
      if (rewardOf(state.royalMatch)) state.screen = 'match_reward';
      else finishRoyalMatch();
      break;
    case 'match-reward-take':
      if (state.screen !== 'match_reward') return;
      cursorIndex = 0;
      finishRoyalMatch();
      break;
    case 'home-next':
      state.homePage = nextHomePage(state);
      cursorIndex = 0;
      break;
    case 'restart':
      keepClearedTeam(state); // 残さずにやり直しても、クリアした部隊はあとで対戦に使える
      state = createBlankState(hasMedal(state));
      cursorIndex = 0;
      break;
    default:
      return;
  }

  prepareMatch();
  saveState(state);
  const alarm = alarmOf(screenBefore, state);
  if (sortie || alarm) inserts.show({ sortie, alarm });
  else if (playToShow) presentPlay(playToShow);
  else if ((hasSkipped || isMatchOver()) && hasBoard(state.royalMatch)) presentBoard();
  else renderWithNews();
}

listenLongPress(document, '.od-row', (row) => handleAction('lineup-detail', row));

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn || btn.disabled) return;
  handleAction(btn.dataset.action, btn);
});

if (soundEnabled) startOnFirstTap(document, () => matchSound.setOn(true));

document.addEventListener('visibilitychange', () => matchSound.setVisible(!document.hidden));

window.addEventListener('resize', () => {
  fitTalk(document);
  showIdleDuel();
});

startSafely({
  start() {
    prepareMatch();
    if (isMatchOver()) leaveMatch(); // 試合が終わったところで閉じていたら、ごほうびから始める
    else render();
  },
  repair() {
    keepBroken(state.versus ? VERSUS_KEY : STORAGE_KEY);
    if (state.versus) {
      closeVersus();
      state = loadState();
    } else state = rescueState(state);
    saveState(state);
  },
  isFresh: import.meta.url.includes('?b='),
});
