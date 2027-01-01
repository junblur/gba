import { canRest } from './hardship.js';
import { createTacticPlay } from './home_order.js';
import { withoutMatchGear } from './gear.js';
import { useBagItem } from './ration_use.js';
import {
  createStoryPrep,
  createRoyalMatchState,
  getRunnerNames,
  advanceUntilInterventionOrEnd,
  endFoeDouble, endFoeHome, endRundown,
  useConfirmed,
  useMessenger,
  getOwnMemberOnField,
} from './royal_match.js';
import { ensureBench } from './bench.js';
import { autoLineup, pickMember } from './lineup.js';
import { listenLongPress } from './long_press.js';
import { chooseInTalk, eventPage, rememberMatch } from './events.js';
import { replacePlaceholders } from './roster.js';
import { showNews } from './match_effects.js';
import { bgmFor } from './bgm.js';
import { openHandbook } from './handbook.js';
import { createMatchSound } from './match_sound.js';
import { ambienceFor } from './ambience.js';
import { alarmOf } from './alarm.js';
import { talkSoundOf } from './talk_sound.js';
import { createInserts } from './insert.js';
import { preloadFor } from './preloads.js';
import { takePassage } from './voyage.js';
import { createStampShow } from './ui_result.js';
import { loadSoundSwitch, saveSoundSwitch, startOnFirstTap } from './sound_switch.js';
import { keptHonors, withHonors } from './ability_awards.js';
import { rollTalent } from './talent.js';
import { applyStrength } from './strengths.js';
import { obeyOrder, seenShift } from './tactic_quirks.js';
import { keyPlayOf } from './key_play.js';
import { giveMatchReward, rewardOf } from './match_reward.js';
import { beforeRecap, hasBoard } from './recap.js';
import { createReportShow, renderReportScreen } from './ui_report.js';
import { renderRewardScreen } from './ui_reward.js';
import { settleMatch } from './match_settle.js';
import { renderFeatScreen } from './ui_feats.js';
import { renderCitationScreen } from './ui_medal.js';
import { startFormPreview } from './form_preview.js';
import { changeForm, FORM_CHOICES } from './player_forms.js';
import { firstTab } from './ui_forms.js';
import {
  closeCitation,
  closeMissionResult,
  createHeroAndTeam,
  doEarlyReturn,
  doMission, doRest,
  ensureNineMembers, isCurseIslandShown,
  nextEventPage, skipTalk, startStory,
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
import { autoField, commitSubstitution, needsDefense, openSubstitution, pickSubstitute } from './substitution.js';
import { turnHomePage } from './kaii_end.js';
import { finishTalk, fitTalk, isSameTalk, showTalk } from './ui_event.js';
import { departHint, frontIndex } from './ui_map.js';
import { leaveClinic } from './clinic.js';
import { askClinic, performSurgery, renderClinicScreen } from './ui_clinic.js';
import { isPicking } from './den_cleanse.js';
import { createDenHandler, renderDenScreen } from './ui_den.js';
import { createExchangeDesk } from './ui_exchange.js';
import { createShelfDesk } from './ui_shelf.js';
import { createNightDesk } from './ui_night.js';
import { createLizardDesk } from './ui_lizard.js';
import { createCommandDesk } from './command_dock.js';
import { createPyoShow } from './pyo_show.js';
import { isLineupTab, renderLineupScreen } from './ui_lineup.js';
import { createBowlDesk } from './ui_bowl.js';
import { renderSubstitutionScreen } from './ui_substitution.js';
import { showOwnTeamAs } from './team_colors.js';
import { closeVersus, keepClearedTeam, loadVersus, savedTeams, versusMatch, VERSUS_KEY } from './versus.js';
import { readyFoe } from './gauntlet_foe.js';
import { inherit, loadMerit } from './merit.js';
import { createEnlistment, renderEnlistScreen } from './ui_enlist.js';
import { createGauntletDesk, renderGauntletScreen } from './ui_gauntlet.js';
import { createSmokeShow, renderSmokeScreen, SMOKE_CLOSED } from './ui_smoke.js';
import { keepBroken, rescueState, startSafely } from './rescue.js';
import { createVersusHandler, renderVersusScreen } from './ui_versus.js';
import { createTitleDesk } from './ui_title.js';
import { createMatchStage, manualPlay } from './match_stage.js';
import { createBlankState, loadState, saveState, STORAGE_KEY } from './save_store.js';

let state = loadVersus() ?? loadState();
let soundEnabled = loadSoundSwitch();
const matchSound = createMatchSound();
const inserts = createInserts({ sound: matchSound, render: () => render() });
const smokeShow = createSmokeShow({ sound: matchSound });
const stampShow = createStampShow({ sound: matchSound });
const pyoShow = createPyoShow();
const reportShow = createReportShow({ sound: matchSound });
const stage = createMatchStage({
  sound: matchSound, getState: () => state, render: () => render(), act: (action, target) => handleAction(action, target),
  onBoardDone() {
    if (isMatchOver()) inserts.finish(state, leaveMatch); // 終わった試合の画面には戻らない
    else renderWithNews();
  },
});
const tacticPlay = createTacticPlay({ getState: () => state, ask: stage.askRunner, onAnswer: (isGoing) => handleAction('match-home', { isGoing }) });
let ambienceName = null; // いまの場面の環境音
const enlistment = createEnlistment({ submit: enlistHero });
const THROWN_KEPT = 2; // 「読まれる」かを決めるために覚えておく球の数
let formView = 'bat'; // フォームの見本に出す動き
let formTab = 'stance'; // 開いている欄
let lastForm = ''; // フォームの画面で、最後に変えた項目
let stopPreview = () => {};
let cursorIndex = 0;

function playAmbience() {
  ambienceName = ambienceFor(state, ambienceName);
  matchSound.setAmbience(ambienceName);
}

const shellOf = (body) => `<div class="handheld-shell">${renderTopBar(soundEnabled)}<div class="handheld-screen-bezel">${body}</div>${renderHandheldControls()}</div>`;

function render() {
  const app = document.getElementById('app');
  if (!app) return;
  showOwnTeamAs(state.versus?.match?.isGauntlet ? '選抜隊' : null);
  if (titleDesk.isOpen()) { // 表紙
    app.innerHTML = shellOf(titleDesk.render());
    matchSound.setBgm(null);
    matchSound.setAmbience(null);
    return;
  }
  matchSound.setTalk(talkSoundOf(state));

  // 会話の途中は、画面を作り直さず、人物を動かす。続けて別の話が始まったときは、景色と人物が替わるので作り直す
  if (state.screen === 'event' && isSameTalk(document, state)) {
    showTalk(document, state, cursorIndex);
    playAmbience(); // 話の途中で景色が替わったら、音も替える
    return;
  }

  let body = '';
  switch (state.screen) {
    case 'create_hero':
      body = renderEnlistScreen(enlistment.draft(), keptHonors(state), loadMerit().points);
      break;
    case 'versus':
      body = renderVersusScreen(state);
      break;
    case 'command':
      body = renderCommandScreen(state, cursorIndex);
      break;
    case 'exchange': body = exchangeDesk.render(state); break;
    case 'shelf': body = shelfDesk.render(state); break;
    case 'lizard': body = lizardDesk.render(state); break;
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
      body = renderHeroFormScreen(state, formView, formTab);
      break;
    case 'member_detail':
      body = renderMemberDetailScreen(state);
      break;
    case 'gauntlet':
      body = renderGauntletScreen(state);
      break;
    case 'match_intro':
      body = renderLineupScreen(state);
      break;
    case 'royal_match':
      body = state.royalMatch?.sub ? renderSubstitutionScreen(state) : renderRoyalMatchScreen(stage.isBoardWaiting() ? { ...state, royalMatch: beforeRecap(state.royalMatch) } : state);
      break;
    case 'match_report':
      body = renderReportScreen(state);
      break;
    case 'match_feats':
      body = renderFeatScreen(state);
      break;
    case 'match_reward':
      body = renderRewardScreen(state);
      break;
    case 'medal':
      body = renderCitationScreen(state);
      break;
    case 'gameover':
      body = renderEndScreen(state, true);
      break;
    case 'ending':
      body = renderEndScreen(state, false);
      break;
    default:
      if (state.screen !== 'mission_select') state.screen = 'base';
      body = renderBaseScreen(state, cursorIndex);
      break;
  }

  const listTop = app.querySelector('.upgrade-panel, .mg-list')?.scrollTop ?? 0; // 能力を上げたり伝令を選んだりしても、一覧は見ていた所のままにする
  app.innerHTML = shellOf(body);
  app.querySelector('.upgrade-panel, .mg-list')?.scrollTo(0, listTop);
  if (state.screen === 'event') showTalk(document, state, cursorIndex);
  else fitTalk(document); // 結末の景色も、会話と同じ大きさ合わせをする
  stage.showIdle();
  smokeShow.sync(state);
  stampShow.sync(app, state);
  reportShow.sync(app, state);
  pyoShow.sync(app, state);
  lizardDesk.sync(state);
  bowlDesk.sync(app, state);
  matchSound.setMurmur(state.screen === 'royal_match');
  playAmbience();
  matchSound.setBgm(bgmFor(state, stage.isBoardWaiting()));
  if (!['royal_match', 'match_report', 'match_feats', 'match_reward', 'versus'].includes(state.screen)) matchSound.stopJingle(); // 賞状や、対戦の結果の画面までは続ける
  matchSound.setBomb({ bomb: {}, bomb_fall: state.bomb }[state.screen] ?? null);
  preloadFor(state, matchSound);
  stopPreview();
  const drilled = state.screen === 'forms' ? state.team[0] : state.screen === 'create_hero' ? enlistment.drilled() : null; // 入隊届の2枚目でも、動きを見せる
  stopPreview = drilled ? startFormPreview(document, drilled, (state.screen === 'forms' ? lastForm : enlistment.draft().tab).endsWith('Routine')) : () => {};
}

const isMatchOver = () => state.screen === 'royal_match' && Boolean(state.royalMatch?.done);
const leaveMatch = () => handleAction('finish-royal-match');
const showMatch = () => (hasBoard(state.royalMatch) ? stage.showBoard() : renderWithNews());
const renderWithNews = () => { render(); showNews(document, state.royalMatch); };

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

// 戦況報告のあと。記録があれば感状、次にごほうび。ごほうびのない試合なら、そのまま片づける
function openReward() {
  if (state.royalMatch.feats?.length && state.screen !== 'match_feats') return void (state.screen = 'match_feats');
  if (rewardOf(state.royalMatch)) state.screen = 'match_reward';
  else finishRoyalMatch();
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
function enlistHero({ name, pos, hands, strength, ball, plan, forms }) {
  const honors = keptHonors(state);
  const recruits = createHeroAndTeam(name, pos, hands, applyStrength(rollTalent(pos), strength, ball));
  state = { ...createBlankState(honors), team: withHonors(recruits, honors) };
  Object.assign(state.team.find(({ id }) => id === 'hero'), forms);
  state = inherit(state, plan); // 勝ち抜き戦でためた武勲（merit.js）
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

// 交換所の画面の操作（ui_exchange.js）
const exchangeDesk = createExchangeDesk({
  sound: matchSound, getState: () => state,
  commit() { saveState(state); render(); },
  leave() { state.screen = 'command'; commandDesk.close('exchange-enter'); },
});

// 鬼哭島の棚の画面の操作（ui_shelf.js）
const shelfDesk = createShelfDesk({ getState: () => state, commit() { if (state.screen === 'event') cursorIndex = 0; saveState(state); render(); } });
// 闇競蜥蜴の画面の操作（ui_lizard.js）
const lizardDesk = createLizardDesk({ sound: matchSound, getState: () => state, commit() { cursorIndex = 0; saveState(state); render(); } });
// 夜の鬼哭島の操作（ui_night.js）
const nightDesk = createNightDesk({ getState: () => state, commit() { cursorIndex = 0; saveState(state); render(); } });
// 四人の丼勝負の画面の操作（ui_bowl.js）
const bowlDesk = createBowlDesk({ sound: matchSound, getState: () => state, commit() { cursorIndex = 0; saveState(state); render(); } });
// 司令本部の「保」の操作（command_dock.js）
const commandDesk = createCommandDesk({
  getState: () => state, setCursor(index) { cursorIndex = index; }, save: () => saveState(state), render: () => render(), openTitle: () => titleDesk.open(),
});

// 対戦の画面の操作（ui_versus.js）
const handleVersus = createVersusHandler({
  getState: () => state,
  setState(next) { state = next; cursorIndex = 0; saveState(state); render(); },
  saveState, loadState, openTitle: () => titleDesk.open(),
});

const gauntletDesk = createGauntletDesk({ getState: () => state, setState(next) { state = next; cursorIndex = 0; saveState(state); render(); } });

// 表紙（ui_title.js）。物語か対戦を選んだら、そこから始める
const titleDesk = createTitleDesk({ setState(next) { state = next; cursorIndex = 0; readyFoe(state); saveState(state); begin(); }, loadState, render: () => render() });

function handleAction(action, target) {
  if (action === 'toggle-sound') {
    toggleSound();
    return;
  }
  if (action === 'open-handbook') {
    // 球を待つ間や、映像の途中では開かない
    if (!document.querySelector('.hb-layer, .is-manual, .is-playing, .lr-track, .handheld-screen-bezel [data-action="skip-insert"]')) openHandbook(document, '.handheld-screen-bezel', state, target.dataset.chapter);
    return;
  }
  if (titleDesk.handle(action)) return;
  if (enlistment.isStamping()) {
    enlistment.skip();
    return;
  }
  if (inserts.tap()) return;
  if (stage.tap(action)) return;

  if (exchangeDesk.handle(action, target) || shelfDesk.handle(action, target) || lizardDesk.handle(action, target) || bowlDesk.handle(action, target) || nightDesk.handle(action) || commandDesk.handle(action)) return;
  if (action.startsWith('den-')) {
    handleDen(action, target);
    return;
  }
  if (gauntletDesk.handle(action, target)) return;
  if (action === 'versus-back' && state.versus?.match?.isGauntlet) return void gauntletDesk.back();
  if (action.startsWith('versus-')) {
    handleVersus(action, target);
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
      if (state.screen === 'den' && isPicking(state) && ['up', 'down'].includes(dir)) {
        handleDen('den-tool-turn', target);
        return;
      }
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
    case 'pick-legacy':
      enlistment.pickLegacy(target.dataset);
      break;
    case 'pick-hand': case 'pick-pos': case 'pick-strength':
      enlistment.pick(target.dataset);
      break;
    case 'open-forms':
      state.screen = 'forms';
      lastForm = '';
      formView = state.team[0].pos === '投' ? 'pitch' : 'bat';
      formTab = firstTab(formView);
      break;
    case 'form-tab':
      if (state.screen === 'create_hero') enlistment.openTab(target.dataset.form);
      else formTab = lastForm = target.dataset.form;
      break;
    case 'open-drill': case 'close-drill':
      enlistment.turnPage(action === 'open-drill');
      break;
    case 'random-forms':
      enlistment.shuffle();
      break;
    case 'form-view':
      formView = target.dataset.value;
      formTab = lastForm = firstTab(formView);
      break;
    case 'set-form': {
      const { form, value } = target.dataset;
      if (!Object.hasOwn(FORM_CHOICES[form] ?? {}, value)) break;
      if (state.screen === 'create_hero') enlistment.setForm(form, value);
      else Object.assign(state.team[0], changeForm(form, value));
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
      const index = frontIndex(frontId, isCurseIslandShown(state));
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
      state.bagAsk = null;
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
    case 'event-choose':
      chooseInTalk(state, Number(target.dataset.choice));
      cursorIndex = 0;
      break;
    case 'event-next':
      if (finishTalk() || eventPage(state).choices) return; // 文字が出ている途中なら、最後まで出すだけにする。選ぶページでは、選ぶまで進めない
      nextEventPage(state);
      if (state.screen === 'shelf') shelfDesk.showNinth();
      cursorIndex = 0;
      break;
    case 'finish-match-temp':
      state.week += 1;
      state.screen = (state.tourWeeksLeft ?? 0) <= 0 ? 'command' : 'base';
      state.message = '御前試合を終えた。';
      cursorIndex = 0;
      break;
    case 'switch-view-tab':
      Object.assign(state, { viewTab: target.dataset.tab, itemNote: null, bagAsk: null });
      cursorIndex = 0;
      break;
    case 'rank-kind':
      state.rankKind = target.dataset.kind;
      break;
    case 'bag-kind':
      Object.assign(state, { bagKind: target.dataset.kind, itemNote: null, bagAsk: null });
      cursorIndex = 0;
      break;
    case 'use-item': {
      const itemId = target.dataset.itemId;
      const res = useBagItem(state, itemId, Math.random, target.dataset.choice);
      state.bagAsk = res?.isAsking ? itemId : null;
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
      if (!state.versus) Object.assign(state, { gear: withoutMatchGear(state.gear), smokeMoods: [] });
      Object.assign(state, { savedLineup: state.matchPrep.lineup, matchPrep: null, screen: 'royal_match' });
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
    case 'match-sit':
      state.royalMatch.sit = target.dataset.sit || null;
      break;
    case 'match-aim-cancel':
      state.royalMatch.aim = null;
      break;
    case 'match-aim-commit': {
      const { tacticId, side } = state.royalMatch.aim;
      playToShow = tacticPlay.start({ tacticId, side });
      if (tacticPlay.isAsking()) return;
      cursorIndex = 0;
      break;
    }
    case 'match-all-open': case 'match-all-close':
      Object.assign(state.royalMatch, { isShowingAll: action === 'match-all-open', confirm: null });
      cursorIndex = 0;
      break;
    case 'match-tactic': {
      stage.playCard(target);
      const { tacticId, notice, boldId } = obeyOrder(state.royalMatch, state.royalMatch && getOwnMemberOnField(state, state.royalMatch), target.dataset.tacticId);
      if (state.royalMatch) Object.assign(state.royalMatch, { isShowingAll: false, boldId });
      if (state.royalMatch?.half === 'top' && tacticId in BUNTS) {
        // バントは、転がす方向を選んでから進める
        state.royalMatch.aim = { tacticId, side: bestSide(seenShift(state.royalMatch), tacticId, getRunnerNames(state.royalMatch)) };
      } else if (state.royalMatch && stage.canPlayManually(tacticId)) {
        stage.startManual(tacticId, notice);
        return;
      } else if (state.royalMatch) {
        if (notice) state.royalMatch.logs.push(notice.text);
        playToShow = tacticPlay.start({ tacticId, dress: (play) => play && { ...play, notice } });
        if (tacticPlay.isAsking()) return;
      }
      cursorIndex = 0;
      break;
    }
    case 'match-home': // 本塁へ走るかの答え
      if (!tacticPlay.isAsking()) return;
      playToShow = tacticPlay.answer(target.isGoing);
      cursorIndex = 0;
      break;
    case 'match-manual': {
      const { dataset: { tacticId }, skill } = target;
      if (!skill || !state.royalMatch) return;
      if ('ball' in skill) state.royalMatch.thrown = [...(state.royalMatch.thrown ?? []), skill.ball].slice(-THROWN_KEPT);
      if ('spot' in skill) state.royalMatch.spots = [...(state.royalMatch.spots ?? []), skill.spot].slice(-THROWN_KEPT);
      playToShow = tacticPlay.start({ tacticId, skill, dress: (play) => manualPlay(play, skill) });
      if (tacticPlay.isAsking()) return;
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
    case 'match-planmode':
      setControl({ hasPlan: !getControl().hasPlan });
      break;
    case 'match-divemode':
      setControl({ hasDive: !getControl().hasDive });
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
    case 'match-unique': case 'match-huddle': case 'match-pass': case 'match-pickoff': case 'match-hidden': case 'match-double': case 'match-homesteal':
      // すぐには使わず、「使う／やめる」を確かめる
      Object.assign(state.royalMatch, { confirm: action.slice(6), aim: null, isChoosingShift: false });
      break;
    case 'match-confirm-cancel': case 'match-confirm-use':
      hasSkipped = action === 'match-confirm-use' && state.royalMatch.confirm === 'rush';
      useConfirmed(state, state.royalMatch, action === 'match-confirm-use');
      cursorIndex = 0;
      break;
    case 'rundown-end': // 挟殺の決着
      if (!state.royalMatch?.rundown) return;
      endRundown(state, state.royalMatch, target.end);
      cursorIndex = 0;
      break;
    case 'foe-double-end': // 敵の重盗の決着
      if (!state.royalMatch?.foeDouble) return;
      endFoeDouble(state, state.royalMatch, target.end);
      cursorIndex = 0;
      break;
    case 'foe-home-end': // 敵の本盗への答え
      if (!state.royalMatch?.foeHome) return;
      endFoeHome(state, state.royalMatch, target.end);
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
      if (state.versus?.match?.isGauntlet) return void gauntletDesk.finish();
      if (state.versus) return void handleVersus('versus-finish');
      cursorIndex = 0;
      settleMatch(state);
      if (keyPlayOf(state.royalMatch)) state.screen = 'match_report';
      else openReward();
      break;
    case 'report-replay':
      return reportShow.replay();
    case 'report-box': // 新聞と戦闘詳報を、入れ替える
      if (state.screen === 'match_report') state.royalMatch.isBoxOpen = !state.royalMatch.isBoxOpen;
      cursorIndex = 0;
      break;
    case 'report-next': case 'feat-next':
      if (!['match_report', 'match_feats'].includes(state.screen)) return;
      cursorIndex = 0;
      openReward();
      break;
    case 'match-reward-take':
      if (state.screen !== 'match_reward') return;
      cursorIndex = 0;
      finishRoyalMatch();
      break;
    case 'medal-take':
      if (state.screen !== 'medal') return;
      closeCitation(state);
      cursorIndex = 0;
      break;
    case 'home-next':
      turnHomePage(state);
      cursorIndex = 0;
      break;
    case 'restart':
      keepClearedTeam(state); // 残さずにやり直しても、クリアした部隊はあとで対戦に使える
      state = createBlankState(keptHonors(state));
      cursorIndex = 0;
      break;
    default:
      return;
  }

  prepareMatch();
  const passage = takePassage(state);
  saveState(state);
  const alarm = alarmOf(screenBefore, state);
  if (passage) inserts.sail(passage);
  else if (sortie || alarm) inserts.show({ sortie, alarm });
  else if (playToShow) stage.showPlay(playToShow);
  else if (action === 'start-royal-match') {
    matchSound.setBgm(null); // 試合前の曲は、ここで止める
    inserts.faceoff(state.royalMatch, showMatch);
  } else if (hasSkipped || isMatchOver()) showMatch();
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
  stage.showIdle();
});

const begin = () => startSafely({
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
render();
