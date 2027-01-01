// 試合の画面の動き。構えて待つ姿、打席の映像、得点ボード、自操作式（manual_view.js）を、1つずつ順に見せる
import { calcAbilityBonus } from './abilities.js';
import { castOf, CHEER_CUES, CHEER_WORDS, cheerOf, showCheer } from './cheer.js';
import { CLIMAX_CUES, CLIMAX_MS, climaxLine, isClimax, showClimax } from './climax.js';
import { clutchOf, showClutch } from './clutch_routines.js';
import { startBoard } from './board_view.js';
import { jingleFor } from './bgm.js';
import { getControl } from './control_switch.js';
import { rollCourse } from './course.js';
import { throwsLeft, withHands } from './fielder_hands.js';
import { memberAt } from './fielding_skill.js';
import { diveWide, isClosePlay } from './manual_rules.js';
import { hideSkillWord, OUTFOXED, showSkillWord, skillWord, startAim, startDive, startSwing, startThrow } from './manual_view.js';
import { boardCues } from './match_cues.js';
import { classifyPlay, HOLD_MS, NEWS_GAP_MS, showChange, showMatchEffect, showNews } from './match_effects.js';
import { showWalkIn, takeWalkIn, WALK_IN_CUES, walkInMs } from './mound_walk.js';
import { rollWait } from './pitch_plan.js';
import { homeStealCues, showHomeSteal } from './home_steal_view.js';
import { heldForms } from './player_forms.js';
import { lookOf } from './player_looks.js';
import { enemyBatterOf, enemyPitcherOf, nineOf } from './rivals.js';
import { createPlayTimeline, looksOf, startDuel, startIdle } from './match_scene.js';
import { showFlyCall, showPitchCall, showPitchTag } from './pitch_call.js';
import { hasBoard } from './recap.js';
import { rivalFaceOf, rivalFaceOnField } from './rival_faces.js';
import { BAT_WORDS, BLUNDER_WORDS, createComicCounts, pickComic } from './comic.js';
import { isDusty } from './weather.js';
import { BENCH_CUES, BENCH_TITLE } from './bench_view.js';
import { heatOf, isBenchJoy } from './heat.js';
import { fatedLine, fatedOf } from './fated.js';
import { FATED_WORD } from './turn_words.js';
import { answerProtest, protestOf } from './protest.js';
import { PROTEST_ASK_CUES, PROTEST_CUES, showProtest } from './protest_view.js';
import { BRAWL_CUES, BRAWL_TITLE } from './brawl_view.js';
import { createFineCounts, createSaveCounts, FINE_WORDS, pickFine, pickSave, SAVE_TITLE, SAVE_WORDS } from './fine.js';
import { fineWordMs, isSave, QUIRK_WORD_MS } from './fine_view.js';
import { createJudgeCounts, isFlareHit, isSeventhScene, pickJudge, seventhTitle } from './festival.js';
import { FLARE_CUES, FLARE_TITLE, JUDGE_WORD_MS, judgeWord, SEVENTH_CUES, SEVENTH_MS } from './festival_view.js';
import { closeComicWord, showBlunderWord, showComicWord, SORRY_CUES, SORRY_TITLES } from './comic_view.js';
import { battingStatsOf, getFormsOnField, getOwnCatcherOnField, getMatchTeam, getOwnMemberOnField, previewPitch, previewPlay } from './royal_match.js';
import { describeChange } from './scoreboard.js';
import { HUDDLE_GAIN, huddleLine } from './huddle.js';
import { HUDDLE_CUES, huddleCast, showHuddle } from './huddle_view.js';
import { PASS } from './pass_play.js';
import { plateKey } from './loose_ball.js';
import { LOOSE_CUES, showLoose } from './loose_view.js';
import { askHome, closeHomeWord, showHomeWord } from './home_play.js';
import { closeThrow, ENTRANCE_CUES, entranceSkill, showThrow, showTrump, TRUMP_MS } from './skill_show.js';
import { isSmallBall } from './small_ball.js';
import { isFresh } from './pickoff.js';
import { pickoffCues, showPickoff } from './pickoff_view.js';
import { doubleCues, showDouble } from './double_view.js';
import { clearFar, showFar } from './homer_far.js';
import { closeGrandWord, showGrandWord } from './grand_view.js';
import { hiddenCues, showHidden } from './hidden_view.js';
import { foeRates } from './foe_double.js';
import { showFoeDouble } from './foe_double_view.js';
import { BULLPEN_CUES, showBullpen } from './bullpen_view.js';
import { foeHomeRates, playFoeHome } from './foe_home.js';
import { showFoeHome } from './foe_home_view.js';
import { showRundown } from './rundown_view.js';
import { getRunnerList } from './runners.js';
import { RISE_CUES, showRise } from './ash_rise_view.js';
import { endWord, takeSilence, takeWatchNews, watchOf } from './record_watch.js';
import { showSilence, SILENCE_CUES } from './record_watch_view.js';
import { isEndGood, newsWord, showWatchWord } from './ui_record_watch.js';
import { isSitGood, sitWord } from './sit_on.js';
import { showSteal, stealCues } from './steal_view.js';
import { OWN_TEAM_COLOR, teamStyle } from './team_colors.js';
import { closeTurn, openTurn, showTurn, turningPointOf } from './turning_point.js';

const MANUAL_FROM_MS = 420; // 自操作式で投げたあと、映像を始める時刻

// 自操作式の映像。打つ側は当たる瞬間から、投げる側は1球だけを見せる
export const manualPlay = (play, skill) => play && {
  ...play, pitches: [], word: skillWord(skill), isOutfoxed: skillWord(skill) === OUTFOXED, isDiveSeen: Boolean(skill.dive), manual: skill.touch ? { isSeen: true, gapMs: skill.gapMs, course: skill.isBall ? null : skill.course } : 'course' in skill ? { course: skill.course } : null,
};

const AT_NAMES = { 左: '左翼', 中: '中堅', 右: '右翼' };

// act は画面の操作（main.js の handleAction）、onBoardDone は得点ボードが終わったときにすること
const SIT_STAY_MS = 1500; // 「読ミ通リ！」が出ている長さ
const SETTLED_TOP = 66; // 「雪辱！」の高さ。回と点の札の下
export function createMatchStage({ sound, getState, render, act, onBoardDone }) {
  let activeDuel = null;
  let activeBoard = null; // 得点ボードを出している間だけ入る
  let isBoardWaiting = false; // 打席の結果のあとに、得点ボードを出す
  let stopIdle = () => {};
  let manual = null; // 球を待っている間・しるしを動かしている間の画面

  // いまの打者が打席に入った時刻。画面を描き直しても、所作は最初からやり直さない
  let entry = { key: '', startMs: 0, isClimax: false, walkIn: null, skill: null };
  let climax = null; // にらみ合いを見せている間だけ入る
  let chasing = null; // 挟殺を見せている間だけ入る
  let foeCast = null; // 敵の本盗の場面に出る人。攻守が替わる前に、選んだときの絵を取っておく
  let walkIn = null; // 投手がマウンドへ向かうのを見せている間だけ入る
  function entryStartMs(match) {
    const key = [getState().week, match.inningNum, match.half, match.batterIndex, match.enemyBatterIndex, getOwnMemberOnField(getState(), match)?.id].join('/');
    if (key !== entry.key) {
      const isTop = isClimax(match);
      if (isTop) match.climaxKey = key; // 1試合に1回だけ
      const found = takeWalkIn(match, match.half === 'bottom' ? getOwnMemberOnField(getState(), match)?.id : null);
      const walk = isTop ? null : found;
      const skill = isTop ? null : entranceSkill(match, getOwnMemberOnField(getState(), match), walk);
      const isSeventh = !isTop && !walk && !skill && isSeventhScene(match); // 7回の帽子投げ
      if (isSeventh) match.hasSeventh = true;
      const fated = !isTop && !walk && !skill && !isSeventh ? fatedOf(match, ...facing(match)) : null; // 因縁の対決
      const introMs = isSeventh ? SEVENTH_MS : isTop || fated ? CLIMAX_MS : walk ? walkInMs(skill) : skill ? TRUMP_MS : 0;
      entry = { key, startMs: performance.now() + introMs, isClimax: isTop, walkIn: walk, skill, introMs, isSeventh, fated }; // にらみ合いや登板が終わってから、打席に向かう
    }
    return entry.startMs;
  }

  // いま向かい合う、[打者, 投手]
  function facing(match) {
    const own = getOwnMemberOnField(getState(), match);
    return match.half === 'top' ? [own, enemyPitcherOf(match)] : [enemyBatterOf(match), own];
  }

  // 天王山と、因縁の対決。打者と投手がにらみ合う。画面を描き直しても、続きから見せる
  function showStare(match, isNew) {
    const own = getOwnMemberOnField(getState(), match);
    const foe = match.half === 'top' ? enemyPitcherOf(match) : enemyBatterOf(match);
    const people = [{ name: own.name, look: lookOf(own.id), color: OWN_TEAM_COLOR }, { name: foe.name, look: null, rivalFace: rivalFaceOf(match, foe), color: teamStyle(match.enemyTeam).main }];
    const [batter, pitcher] = match.half === 'top' ? people : [...people].reverse();
    if (isNew) {
      sound.duckBgm();
      CLIMAX_CUES.forEach(([name, volume, ms]) => sound.play(name, volume, ms));
    }
    climax = showClimax(document.querySelector('.rm-field-stage'), { batter, pitcher, ...(entry.fated ? { line: fatedLine(entry.fated), word: FATED_WORD, title: '因縁ノ対決' } : { line: climaxLine(match) }), enemyTeam: match.enemyTeam }, CLIMAX_MS - (entry.startMs - performance.now()), () => {
      sound.unduckBgm();
      entry.startMs = Math.min(entry.startMs, performance.now()); // 途中で押したら、すぐ打席に向かう
      showIdle();
    });
  }

  // 7回の攻撃。客席が帽子を投げ上げ、ラッパが鳴る
  function showSeventh(match, isNew) {
    const team = getMatchTeam(getState(), match);
    const own = getOwnMemberOnField(getState(), match);
    const player = team.find(({ id }) => id !== own?.id) ?? own; // ラッパを吹く人。打席に立つ人のほかから
    if (isNew) {
      playCues(SEVENTH_CUES);
      sound.playBugle('safe');
    }
    walkIn = showCheer(document.querySelector('.rm-field-stage'), { kind: 'seventh', title: seventhTitle(match), fromMs: SEVENTH_MS - (entry.startMs - performance.now()), main: lookOf(player?.id), enemyTeam: match.enemyTeam }, () => {
      walkIn = null;
      sound.stopBugle();
      entry.startMs = Math.min(entry.startMs, performance.now()); // 途中で押したら、すぐ打席に向かう
      showIdle();
    });
  }

  // 登板。投手がマウンドへ向かう
  function showMoundWalk(match, isNew) {
    const own = getOwnMemberOnField(getState(), match);
    if (isNew && entry.skill) playCues(ENTRANCE_CUES[entry.skill]);
    if (isNew) WALK_IN_CUES.forEach(([name, volume, ms]) => sound.play(name, volume, ms));
    walkIn = showWalkIn(document.querySelector('.rm-field-stage'), { kind: entry.walkIn, name: own.name, look: lookOf(own.id), enemyTeam: match.enemyTeam, skill: entry.skill }, entry.introMs - (entry.startMs - performance.now()), () => {
      walkIn = null;
      entry.startMs = Math.min(entry.startMs, performance.now()); // 途中で押したら、すぐ構える
      showIdle();
    });
  }

  // 切リ札。代打が打席に向かう
  const playCues = (cues) => cues.forEach(([name, volume, ms]) => sound.play(name, volume, ms));
  function showTrumpCard(match, isNew) {
    const own = getOwnMemberOnField(getState(), match);
    if (isNew) playCues(ENTRANCE_CUES.trump);
    const ids = looksOf({ ownMemberId: own.id, rivalFace: rivalFaceOnField(match) });
    walkIn = showTrump(document.querySelector('.rm-field-stage'), { name: own.name, forms: getFormsOnField(getState(), match), ids, enemyTeam: match.enemyTeam }, entry.introMs - (entry.startMs - performance.now()), () => {
      walkIn = null;
      entry.startMs = Math.min(entry.startMs, performance.now());
      showIdle();
    });
  }

  // 円陣。組んだすぐあとに1回だけ見せてから、打席に戻る
  function showTeamHuddle(match) {
    match.isHuddleNew = false;
    const team = getMatchTeam(getState(), match);
    sound.duckBgm();
    playCues(HUDDLE_CUES);
    walkIn = showHuddle(document.querySelector('.rm-field-stage'), { ...huddleCast(team, getOwnMemberOnField(getState(), match)?.id), enemyTeam: match.enemyTeam, gain: HUDDLE_GAIN, line: huddleLine(match) }, () => {
      walkIn = null;
      sound.unduckBgm();
      showIdle();
    });
  }

  // 暴投と捕逸。いまの打席の前に起きたときだけ見せる
  function showLooseBall(match, loose) {
    const { ownMemberId, ownCatcherId, rivalFace } = { ownMemberId: getOwnMemberOnField(getState(), match)?.id, ownCatcherId: getOwnCatcherOnField(getState(), match)?.id ?? null, rivalFace: rivalFaceOnField(match) };
    playCues(LOOSE_CUES[loose.style] ?? []);
    walkIn = showLoose(document.querySelector('.rm-field-stage'), { ...loose, isOwnBatting: match.half === 'top', forms: getFormsOnField(getState(), match), ids: looksOf({ ownMemberId, ownCatcherId, rivalFace }), enemyTeam: match.enemyTeam }, () => {
      walkIn = null;
      showIdle();
    });
  }

  const fieldersOf = (match, isOwnBatting) => (isOwnBatting ? nineOf(match) : getMatchTeam(getState(), match)); // 守っている9人

  // 大写しに出る人の絵。味方は look、敵は顔（rivalFace）
  const artOf = (match, isOwnBatting) => (member, isBatting) => (isBatting === isOwnBatting
    ? { look: lookOf(getMatchTeam(getState(), match).find(({ name }) => name === member?.name)?.id) }
    : { look: null, rivalFace: rivalFaceOf(match, nineOf(match).find(({ name }) => name === member?.name) ?? enemyBatterOf(match)) });

  // 奪塁。打席の映像がないので、次の画面に進む前に1回だけ見せる
  function showStealPlay(match, onEnd) {
    const { steal } = match;
    match.steal = null;
    const lookAt = (name) => lookOf(getMatchTeam(getState(), match).find((member) => member.name === name)?.id);
    const faceAt = (isIt) => rivalFaceOf(match, nineOf(match).find(isIt) ?? enemyBatterOf(match));
    const { isOwnBatting, runner, catcher, cover } = steal;
    const cast = isOwnBatting
      ? { runnerLook: lookAt(runner), catcherFace: faceAt(({ pos }) => pos === '捕'), coverFace: faceAt(({ pos }) => pos === cover) }
      : { runnerFace: faceAt(({ name }) => name === runner), catcherLook: lookAt(catcher), coverLook: lookOf(memberAt(getMatchTeam(getState(), match), cover)?.id) };
    const isCoverLeft = throwsLeft(memberAt(fieldersOf(match, isOwnBatting), cover));
    if (steal.partner) Object.assign(cast, isOwnBatting ? { partnerLook: lookAt(steal.partner) } : { partnerFace: faceAt(({ name }) => name === steal.partner) });
    playCues(stealCues(steal));
    walkIn = showSteal(document.querySelector('.rm-field-stage'), { ...steal, ...cast, isCoverLeft, enemyTeam: match.enemyTeam }, () => {
      walkIn = null;
      onEnd();
    });
  }

  // 判定への抗議。「抗議スル」か「コラエル」を選ぶと、結果の場面を見せて、効き目の紙を出す
  function askProtest(match, reason, onEnd) {
    stopIdle();
    stopIdle = () => {};
    const { leader, looks } = huddleCast(getMatchTeam(getState(), match), getOwnMemberOnField(getState(), match)?.id);
    playCues(PROTEST_ASK_CUES);
    const scene = showProtest(document.querySelector('.rm-field-stage'), { ...reason, look: lookOf(leader.id), mates: looks.slice(1), enemyTeam: match.enemyTeam }, {
      onPick: (isProtesting) => {
        manual = null;
        walkIn = scene; // ここからは、押せば飛ばせる
        const id = answerProtest(match, isProtesting);
        playCues(PROTEST_CUES[id]);
        return id;
      },
      onEnd: () => {
        walkIn = null;
        onEnd();
      },
    });
    manual = { isWaiting: true, answer: scene.pick };
  }

  // 牽制。指示したものは必ず、ほかは、いまの打席の前に起きたときだけ見せる
  function showPickoffPlay(match) {
    const { pickoff } = match;
    match.pickoff = null;
    const lookAt = (name) => lookOf(getMatchTeam(getState(), match).find((member) => member.name === name)?.id);
    const foeAt = (isIt) => nineOf(match).find(isIt) ?? enemyBatterOf(match);
    const { isOwnBatting, runner, pitcher, cover } = pickoff;
    const foe = enemyPitcherOf(match);
    const cast = isOwnBatting
      ? { runnerLook: lookAt(runner), pitcherFace: rivalFaceOf(match, foe), pitcherArt: foe.look, coverFace: rivalFaceOf(match, foeAt(({ pos }) => pos === cover)) }
      : { runnerFace: rivalFaceOf(match, foeAt(({ name }) => name === runner)), pitcherLook: lookAt(pitcher), coverLook: lookOf(memberAt(getMatchTeam(getState(), match), cover)?.id) };
    const isCoverLeft = throwsLeft(memberAt(fieldersOf(match, isOwnBatting), cover));
    playCues(pickoffCues(pickoff));
    walkIn = showPickoff(document.querySelector('.rm-field-stage'), { ...pickoff, ...cast, isCoverLeft, enemyTeam: match.enemyTeam }, () => {
      walkIn = null;
      showIdle();
    });
  }

  // 一・三塁の重盗。指示したときに1回だけ見せる
  function showDoublePlay(match) {
    const { double } = match;
    match.double = null;
    const art = artOf(match, true);
    const cover = memberAt(nineOf(match), double.cover);
    playCues(doubleCues(double));
    walkIn = showDouble(document.querySelector('.rm-field-stage'), {
      ...double, firstLook: art({ name: double.first }, true).look, thirdLook: art({ name: double.third }, true).look, catcherFace: art(memberAt(nineOf(match), '捕'), false).rivalFace, coverFace: art(cover, false).rivalFace, isCoverLeft: throwsLeft(cover), enemyTeam: match.enemyTeam,
    }, () => {
      walkIn = null;
      showIdle();
    });
  }

  // 肩慣ラシ。控え投手に準備を命じたときに、1回だけ見せる
  function showWarmPlay(match) {
    const { id, name } = match.warmScene;
    match.warmScene = null;
    playCues(BULLPEN_CUES);
    walkIn = showBullpen(document.querySelector('.rm-field-stage'), { name, look: lookOf(id), isLeft: throwsLeft(getState().team.find((member) => member.id === id)), enemyTeam: match.enemyTeam }, () => {
      walkIn = null;
      showIdle();
    });
  }

  // 疲れ切った敵の投手が、立ち上がる
  function showRisePlay(match, next = showIdle) {
    const { riseScene: { name } } = match; match.riseScene = null;
    playCues(RISE_CUES);
    walkIn = showRise(document.querySelector('.rm-field-stage'), { name, rivalFace: rivalFaceOf(match, enemyPitcherOf(match)), enemyTeam: match.enemyTeam }, () => {
      walkIn = null; document.querySelector('.bp-bar.is-waiting')?.classList.remove('is-waiting');
      next();
    });
  }
  // 大記録が二ノ段に入ったとき、ベンチが静まりかえる
  function showBenchSilence(match, { name }) {
    const team = getMatchTeam(getState(), match);
    playCues(SILENCE_CUES);
    walkIn = showSilence(document.querySelector('.rm-field-stage'), { name, look: lookOf(team.find((one) => one.name === name)?.id), mates: team.filter((one) => one.name !== name).slice(0, 3).map(({ id }) => lookOf(id)) }, () => {
      walkIn = null;
      showIdle();
    });
  }
  // 段が進んだときの知らせ。三ノ段では、打者ごとに残りの人数を出す
  function showWatchNews(match) {
    const watch = watchOf(match, getOwnMemberOnField(getState(), match)?.name);
    if (!takeWatchNews(match, watch)) return;
    showWatchWord(document, newsWord(watch), `stage${watch.stage}`);
    Array.from({ length: watch.stage }, (_, i) => sound.play('heart', 0.5 + watch.stage * 0.15, i * 750));
  }

  // 本盗。指示したときに1回だけ見せる
  function showHomeStealPlay(match) {
    const { homeSteal } = match;
    match.homeSteal = null;
    const art = artOf(match, true);
    const cast = homeSteal.isFoe ? foeCast : {
      thirdLook: art({ name: homeSteal.name }, true).look, batterLook: lookOf(getOwnMemberOnField(getState(), match)?.id), pitcher: getFormsOnField(getState(), match).pitcher, catcherFace: art(memberAt(nineOf(match), '捕'), false).rivalFace,
    };
    foeCast = null;
    if (!cast) return void showIdle(); // 場面を見せる前に閉じた、敵の本盗
    playCues(homeStealCues(homeSteal));
    walkIn = showHomeSteal(document.querySelector('.rm-field-stage'), {
      ...homeSteal, ...cast, enemyTeam: match.enemyTeam,
    }, () => {
      walkIn = null;
      showIdle();
    });
  }

  // 隠し球。指示したときに1回だけ見せる
  function showHiddenPlay(match) {
    const { hidden } = match;
    match.hidden = null;
    const art = artOf(match, false);
    const nine = fieldersOf(match, false);
    const [cover, pitcher] = [memberAt(nine, hidden.cover), nine.find(({ name }) => name === hidden.pitcher)];
    playCues(hiddenCues(hidden));
    walkIn = showHidden(document.querySelector('.rm-field-stage'), {
      ...hidden, runnerFace: art({ name: hidden.runner }, true).rivalFace, coverLook: art(cover, false).look, pitcherLook: art(pitcher, false).look, isCoverLeft: throwsLeft(cover), isLeft: throwsLeft(pitcher), enemyTeam: match.enemyTeam,
    }, () => {
      walkIn = null;
      showIdle();
    });
  }

  // 挟殺。手を選ぶあいだは、ほかの操作を受けない。決着したら act で試合に入れる
  function showRundownPlay(match) {
    const { rundown } = match;
    const art = artOf(match, rundown.isOwnBatting);
    const nine = fieldersOf(match, rundown.isOwnBatting);
    const fielder = (at) => ({ ...art(memberAt(nine, at), false), isLeft: throwsLeft(memberAt(nine, at)) });
    const cast = { chaser: fielder(rundown.chaser), receiver: fielder(rundown.receiver), runner: art({ name: rundown.runner }, true) };
    for (const one of Object.values(cast)) one.look ??= undefined; // 敵は、相手の絵で描く
    chasing = showRundown(document.querySelector('.rm-field-stage'), { ...rundown, rundown, cast, enemyTeam: match.enemyTeam }, { outs: match.outs, hasThird: Boolean(getRunnerList(match.runners)[2]) }, {
      onSound: (name, volume) => sound.play(name, volume),
      onEnd: (end) => {
        chasing = null;
        act('rundown-end', { end });
      },
    });
  }

  // 敵の重盗。選ぶあいだは、ほかの操作を受けない。決着したら act で試合に入れる
  function showFoePlay(match) {
    const { foeDouble: foe } = match;
    const art = artOf(match, false);
    const nine = fieldersOf(match, false);
    const cover = memberAt(nine, foe.cover);
    const scene = {
      firstFace: art({ name: foe.first }, true).rivalFace, thirdFace: art({ name: foe.third }, true).rivalFace, catcherLook: art(memberAt(nine, '捕'), false).look, coverLook: art(cover, false).look, isCoverLeft: throwsLeft(cover), enemyTeam: match.enemyTeam,
    };
    chasing = showFoeDouble(document.querySelector('.rm-field-stage'), scene, { foe, rates: foeRates(match, nine), outs: match.outs }, {
      onSound: (name, volume) => sound.play(name, volume),
      onEnd: (end) => {
        chasing = null;
        act('foe-double-end', { end });
      },
    });
  }

  // 敵の本盗。選ぶあいだは、ほかの操作を受けない。選んだら act で試合に入れ、場面は次の showIdle で見せる
  function showFoeHomePlay(match) {
    const { foeHome: foe } = match;
    const art = artOf(match, false);
    const nine = fieldersOf(match, false);
    const pitcher = getOwnMemberOnField(getState(), match);
    const runnerFace = art({ name: foe.name }, true).rivalFace;
    chasing = showFoeHome(document.querySelector('.rm-field-stage'), { rivalFace: runnerFace, enemyTeam: match.enemyTeam }, foe, {
      onSound: (name, volume) => sound.play(name, volume),
      onEnd: (choice) => {
        chasing = null;
        foeCast = {
          thirdLook: null, runnerFace, batterFace: rivalFaceOf(match, enemyBatterOf(match)), catcherLook: art(memberAt(nine, '捕'), false).look,
          pitcher: { ...getFormsOnField(getState(), match).pitcher, look: lookOf(pitcher?.id) },
        };
        act('foe-home-end', { end: playFoeHome(foe, choice, foeHomeRates(match, nine, pitcher)) });
      },
    });
  }

  const standing = ({ batter: { entrance: _walked, ...batter }, ...forms }) => ({ ...forms, batter }); // もう打席まで歩いてきたので、くり返さない

  function showIdle() {
    stopIdle();
    stopIdle = () => {};
    climax?.close();
    climax = null;
    walkIn?.close();
    walkIn = null;
    chasing?.close();
    chasing = null;
    if (activeDuel || cheer || manual || !document.querySelector('.rm-scene')) return;
    const match = getState().royalMatch;
    if (!match) return;
    hideSkillWord(document);
    clearFar(document);
    if (match.isHuddleNew) return void showTeamHuddle(match);
    if (match.steal) {
      const reason = protestOf(match, { steal: match.steal });
      return void showStealPlay(match, reason ? () => askProtest(match, reason, () => { showIdle(); showNews(document, match); }) : showIdle);
    }
    if (match.pickoff && !isFresh(match)) match.pickoff = null;
    if (match.pickoff) return void showPickoffPlay(match);
    if (match.warmScene) return void showWarmPlay(match);
    if (match.riseScene && !match.done && !isBoardWaiting) return void showRisePlay(match);
    const silence = match.done ? null : takeSilence(match);
    if (silence) return void showBenchSilence(match, silence);
    if (match.double) return void showDoublePlay(match);
    if (match.homeSteal) return void showHomeStealPlay(match);
    if (match.hidden) return void showHiddenPlay(match);
    if (match.rundown && !match.done) return void showRundownPlay(match);
    if (match.foeDouble && !match.done) return void showFoePlay(match);
    if (match.foeHome && !match.done) return void showFoeHomePlay(match);
    const { loose } = match;
    match.loose = null;
    if (loose && !match.done && loose.key === plateKey(match)) return void showLooseBall(match, loose);
    const lastKey = entry.key;
    const startMs = entryStartMs(match);
    const isNew = entry.key !== lastKey;
    stopIdle = startIdle(document, match.half === 'top', {
      ownMemberId: getOwnMemberOnField(getState(), match)?.id,
      ownCatcherId: getOwnCatcherOnField(getState(), match)?.id,
      rivalFace: rivalFaceOnField(match),
      heat: (heat = heatOf(match)),
      forms: (getControl().isManual ? heldForms : (one) => one)(entry.skill === 'trump' ? standing(getFormsOnField(getState(), match)) : getFormsOnField(getState(), match)),
    }, startMs);
    if (entry.walkIn && startMs > performance.now()) {
      showMoundWalk(match, isNew);
      return;
    }
    if (entry.isSeventh && startMs > performance.now()) {
      showSeventh(match, isNew);
      return;
    }
    if (entry.skill === 'trump' && startMs > performance.now()) {
      showTrumpCard(match, isNew);
      return;
    }
    if (entry.fated && startMs > performance.now()) {
      showStare(match, isNew);
      return;
    }
    if (!match.done) showWatchNews(match);
    const clutch = clutchOf(match);
    if (!clutch || entry.skill === 'trump') return;
    if (entry.isClimax && startMs > performance.now()) {
      showStare(match, isNew);
    } else if (isNew) [0, 750].forEach((ms) => sound.play('heart', 0.7, ms));
    showClutch(document.querySelector('.rm-scene'), clutch, performance.now() - startMs, getFormsOnField(getState(), match).batter);
  }

  // 指示のない打席を、得点ボードで見せてから、次の出番に進む
  function showBoard() {
    isBoardWaiting = true; // ボードのうしろの試合画面は、進める前のまま
    render();
    stopIdle();
    if (getState().royalMatch.steal) return void showStealPlay(getState().royalMatch, showBoard);
    if (getState().royalMatch.riseScene && getState().royalMatch.recap.isRiseFirst) return void showRisePlay(getState().royalMatch, showBoard);
    activeBoard = startBoard({
      screen: document.querySelector('.game-screen'),
      match: getState().royalMatch,
      onScene: (scene) => {
        boardCues(scene).forEach(([name, volume]) => sound.play(name, volume));
        if (scene.done) sound.playJingle(jingleFor(getState().royalMatch.score));
      },
      onDone: () => {
        activeBoard = null;
        isBoardWaiting = false;
        onBoardDone();
      },
    });
  }

  // ---- 自操作式（manual_view.js） ----
  const canPlayManually = (tacticId) => getControl().isManual && !isSmallBall(tacticId) && tacticId !== PASS.id;

  // 作戦を選んだあと、打つか投げるかの画面を始める。終わったら、腕前をつけて打席を進める
  // notice は「命令違反」の紙。読み終わるまで、始めるのを待つ
  function startManual(tacticId, notice = null) {
    if (notice) {
      stopIdle();
      stopIdle = () => {};
      manual = { isWaiting: true };
      showChange(document.querySelector('.rm-scene'), notice);
      setTimeout(() => { manual = null; startManual(tacticId); }, NEWS_GAP_MS);
      return;
    }
    const match = getState().royalMatch;
    const own = getOwnMemberOnField(getState(), match);
    const ids = { ownMemberId: own?.id ?? null, ownCatcherId: getOwnCatcherOnField(getState(), match)?.id ?? null, rivalFace: rivalFaceOnField(match), heat, forms: heldForms(standing(getFormsOnField(getState(), match, tacticId))) }; // 好機でも、もう打席に着いている
    const finish = (skill) => {
      manual = null;
      act('match-manual', { dataset: { tacticId }, skill });
    };
    stopIdle();
    stopIdle = () => {};
    hideSkillWord(document);
    document.querySelector('.rm-field-stage')?.classList.add('is-manual');
    if (match.half === 'top') {
      const preview = previewPitch(getState(), match, tacticId);
      const { batter, pitcher } = ids.forms;
      const course = rollCourse(preview.pitch.type, { isLeftBatter: batter.isLeft, isLeftPitcher: pitcher.isLeft });
      const swing = (aim) => {
        manual = startSwing({ root: document, ids, tacticId, meet: battingStatsOf(own).meet, preview, isBall: Math.random() < preview.ballRate, course, aim, onDone: finish });
      };
      if (getControl().hasAim) manual = startAim({ root: document, ids, balls: preview.balls, onPick: swing, onCancel: () => { manual = null; render(); } });
      else swing(undefined);
    } else {
      const plan = getControl().hasPlan ? { ...waitOf(match, ids.forms.batter.stance), spots: match.spots ?? [] } : null;
      manual = startThrow({ root: document, ids, pitcher: own, thrown: match.thrown ?? [], plan, onDone: (skill) => tryDive({ match, tacticId, ids, skill, finish }), onCancel: () => { manual = null; render(); } });
    }
  }

  // 打者の待ち。同じ打席のあいだは、作戦に戻ってやり直しても変えない
  let waiting = { key: '', plan: null };
  function waitOf(match, stance) {
    const key = [getState().week, match.inningNum, match.enemyBatterIndex].join('/');
    if (key !== waiting.key) waiting = { key, plan: rollWait({ tendency: enemyBatterOf(match).tendency, stance }) };
    return waiting.plan;
  }

  // 投げたあと、打席の結果を先に見て、きわどい安打なら、飛びつく画面をはさむ。そうでなければ、そのまま進む
  function tryDive({ match, tacticId, ids, skill, finish }) {
    const seeded = { ...skill, seed: Math.floor(Math.random() * 2 ** 31), isDiving: getControl().hasDive };
    const play = seeded.isDiving ? previewPlay(getState(), match, tacticId, seeded) : null;
    if (!isClosePlay(play, Math.random())) {
      finish(seeded);
      return;
    }
    const caught = { ...withHands(play, getMatchTeam(getState(), match)), pitches: [], isHeld: true, kind: 'out', label: '好捕', runs: 0, field: { ...play.field, after: play.field.before, outs: 1, dive: { result: 'catch', from: play.kind } }, manual: 'course' in skill ? { course: skill.course } : null };
    const at = createPlayTimeline(caught).plan.dives[0].name;
    const fielder = memberAt(getMatchTeam(getState(), match), at);
    manual = startDive({
      root: document, ids, play: caught, fromMs: MANUAL_FROM_MS, holdMs: HOLD_MS[classifyPlay(play)], wide: diveWide(fielder?.defense, calcAbilityBonus(fielder, 'defense').dive), who: `${AT_NAMES[at] ?? at}の${fielder?.name ?? '隊員'}`, defense: fielder?.defense ?? 40, cast: { look: lookOf(fielder?.id), isLeft: throwsLeft(fielder) },
      onSound: (name, volume) => sound.play(name, volume), onDone: (dive) => finish({ ...seeded, dive, diver: fielder?.name }),
    });
  }

  // 結果の札のあと、喜ぶ場面があれば見せてから、次へ進む
  let cheer = null; // 見せている間だけ入る
  let nextCheer = null; // これから見せるもの
  let heat = null; // いまの打席の、汗と炎（heat.js）
  let saves = createSaveCounts(); // この試合で見せた、くせに負けない好守備の数
  let fines = createFineCounts(); // この試合で見せた、好守備の数
  let judges = createJudgeCounts(); // この試合で、球審が溜めた回数
  let comics = createComicCounts(); // この試合で見せた、笑いの場面の数
  function startCheer() {
    const { play, kind, place, isOver, onEnd, title = null, cast = null } = nextCheer;
    nextCheer = null;
    const team = getMatchTeam(getState(), getState().royalMatch);
    const name = team.find(({ id }) => id === play.ownMemberId)?.name ?? '';
    closeTurn(document);
    clearFar(document);
    (CHEER_CUES[kind] ?? SORRY_CUES[kind] ?? (kind === 'brawl' ? BRAWL_CUES : kind === 'flare' ? FLARE_CUES : BENCH_CUES)).forEach(([cueName, volume, ms]) => sound.play(cueName, volume, ms));
    cheer = showCheer(document.querySelector('.rm-field-stage'), { kind, place, isOver, title: title ?? `${name}${isOver && kind === 'hero' ? 'の一打で、サヨナラ勝ち！' : CHEER_WORDS[kind]}`, enemyTeam: getState().royalMatch.enemyTeam, ...(cast ?? castOf(play, team)) }, () => {
      cheer = null;
      onEnd();
    });
  }

  // 笑いの場面（comic.js）の材料を、打席の記録に足す
  function addComic(play, { bat, blunder }, match) {
    if (bat) play.isBatBroken = true;
    if (!blunder) return;
    const [nine, art] = [fieldersOf(match, play.isOwnBatting), artOf(match, play.isOwnBatting)];
    const [who, mate] = [blunder.at, blunder.mate].map((at) => at && memberAt(nine, blunder.kind === 'wild' && at === blunder.at ? '一' : at));
    const personOf = (member) => member && { ...art(member, false), isLeft: throwsLeft(member) };
    play.blunder = { ...blunder, who: personOf(who), mate: personOf(mate), names: blunder.kind === 'wild' ? [play.error.name] : [who, mate].filter(Boolean).map(({ name }) => name) };
  }
  // 好守備（fine.js）の材料を、打席の記録に足す
  function addFine(play, match) {
    const [nine, art] = [fieldersOf(match, play.isOwnBatting), artOf(match, play.isOwnBatting)];
    const memberOf = (at) => (at === '投' && !play.isOwnBatting ? getMatchTeam(getState(), match).find(({ id }) => id === play.ownMemberId) : memberAt(nine, at)); // 投手は、いま投げている人
    const defenseOf = (at) => memberOf(at)?.defense;
    const saved = pickSave(play, saves, defenseOf, isDusty(match.weather));
    saves = saved.counts;
    const picked = saved.fine ? { ...saved, counts: fines } : pickFine(play, fines, defenseOf);
    fines = picked.counts;
    if (!picked.fine) return;
    const { by, mate } = picked.fine;
    const personOf = (at) => at && { ...art(memberOf(at), false), isLeft: throwsLeft(memberOf(at)) };
    play.fine = { ...picked.fine, who: personOf(by), mate: personOf(mate), runner: play.cast?.runner ?? null, name: memberOf(by)?.name ?? '野手' };
    play.field = { ...play.field, fine: picked.fine };
  }
  const sorryCast = (match, play) => {
    const own = { look: lookOf(play.ownMemberId), isLeft: Boolean(play.forms?.[play.isOwnBatting ? 'batter' : 'pitcher']?.isLeft) };
    const foe = { look: null, art: enemyPitcherOf(match)?.look, isLeft: Boolean(play.forms?.[play.isOwnBatting ? 'pitcher' : 'batter']?.isLeft), rivalFace: rivalFaceOf(match, play.isOwnBatting ? enemyPitcherOf(match) : nineOf(match).find(({ name }) => name === play.batterName) ?? enemyBatterOf(match)) };
    const catcher = artOf(match, play.isOwnBatting)(memberAt(fieldersOf(match, play.isOwnBatting), '捕'), false);
    const mates = getMatchTeam(getState(), match).filter(({ id }) => id !== play.ownMemberId).slice(0, 3).map(({ id }) => lookOf(id)); // 乱闘に飛び出す3人ずつ
    const faces = nineOf(match).filter(({ name, pos }) => name !== play.batterName && pos !== '投').slice(0, 3).map((member) => rivalFaceOf(match, member));
    return { ...(play.isOwnBatting ? { main: foe, foe: own } : { main: own, foe }), catcher, isOwnBatting: play.isOwnBatting, mates, faces };
  };

  // 好守備の文字。くせとの勝負では、安打のときと同じ文字を出してから、「取ッタ！」に替える
  // 山張りの答え合わせ。打つ瞬間に出す
  function showSitWord(sit) {
    showComicWord(document, sitWord(sit), 0, SIT_STAY_MS, SETTLED_TOP);
    document.querySelector('.cm-word:last-of-type')?.classList.add(isSitGood(sit) ? 'is-sit' : 'is-sit-bad');
    sound.play(isSitGood(sit) ? 'don' : 'donlow', 0.7);
  }
  function showFineWord({ kind, name }) {
    if (!isSave(kind)) return void showComicWord(document, [FINE_WORDS[kind][0], `${name}${FINE_WORDS[kind][1]}`], fineWordMs(kind));
    showComicWord(document, [BLUNDER_WORDS[kind][0], `${name}${BLUNDER_WORDS[kind][1]}`], QUIRK_WORD_MS, fineWordMs(kind));
    showComicWord(document, [SAVE_TITLE, `${name}${SAVE_WORDS[kind]}`], fineWordMs(kind));
  }

  function showPlay(record) {
    const match = getState().royalMatch;
    const play = withHands(record, fieldersOf(match, record.isOwnBatting), artOf(match, record.isOwnBatting));
    if (record.isPerfect) play.grand = { pitcherFace: rivalFaceOf(match, enemyPitcherOf(match)), isPitcherLeft: play.forms?.pitcher?.isLeft };
    play.heat = heat; // 打席に立ったときの熱さのまま
    const turn = turningPointOf(play);
    const comic = pickComic(play, comics);
    comics = comic.counts;
    if (!turn) addComic(play, comic, match);
    play.isHeadHit = comic.sorry === 'brawl';
    if (!turn && !play.blunder && !play.manual && !play.isDiveSeen && !play.isHomeChosen) addFine(play, match);
    const judged = turn || play.blunder || comic.sorry ? null : pickJudge(play, judges);
    if (judged) judges = judged.counts;
    if (judged?.judge) play.judge = judged.judge;
    const showResult = () => {
      render();
      const stage = document.querySelector('.rm-field-stage');
      if (turn) showTurn(stage, play, turn);
      else showMatchEffect(stage, play);
      if (play.isHeadHit) showComicWord(document, ['コツン！', `${play.batterName}の、頭に当たった！`], 0, null, SETTLED_TOP);
      else if (play.fated && !turn) showComicWord(document, play.fated, 0, null, SETTLED_TOP); // 因縁の決着
      if (play.ended) {
        closeComicWord(document);
        showWatchWord(document, endWord(play.ended), isEndGood(play.ended) ? 'good' : 'end');
        sound.play(isEndGood(play.ended) ? 'bigcheer' : 'cheer', 0.7, isEndGood(play.ended) ? 200 : 1100); // 途切れた投手には、拍手をおくる
      }
      showFar(stage, play);
    };
    const goOn = () => {
      const reason = protestOf(getState().royalMatch, { play });
      if (reason) {
        closeTurn(document);
        askProtest(getState().royalMatch, reason, goOn);
        return;
      }
      if (isBoardWaiting) {
        showBoard();
        return;
      }
      closeTurn(document);
      showIdle();
      showNews(document, getState().royalMatch, describeChange(play, getState().royalMatch));
    };
    const found = cheerOf(play, turn);
    const joy = found ?? (comic.sorry ? { kind: comic.sorry, place: 'mound', title: SORRY_TITLES[comic.sorry] ?? BRAWL_TITLE, cast: sorryCast(match, play) } : null);
    const scenes = [
      isFlareHit(play) ? { kind: 'flare', place: 'mound', title: FLARE_TITLE } : null, // 場外弾の照明弾が、いちばん先
      joy,
      play.ended && isEndGood(play.ended) ? { kind: 'bench', place: 'mound', title: endWord(play.ended)[1] } : isBenchJoy(play, turn) ? { kind: 'bench', place: 'mound', title: BENCH_TITLE } : null,
    ].filter(Boolean);
    if (scenes.length > 2) scenes.splice(1, 1); // 長くなりすぎないよう、2つまで
    nextCheer = scenes.reduceRight((after, scene) => ({ ...scene, play, onEnd: after ? () => { nextCheer = after; startCheer(); } : goOn }), null);
    stopIdle();
    isBoardWaiting = hasBoard(getState().royalMatch);
    document.querySelector('.rm-field-stage')?.classList.add('is-playing');
    if (play.notice) showChange(document.querySelector('.rm-scene'), play.notice);
    activeDuel = startDuel({
      root: document,
      play,
      fromMs: play.word ? MANUAL_FROM_MS : 0,
      holdMs: HOLD_MS[classifyPlay(play)],
      turn,
      onTurn: () => {
        openTurn(document.querySelector('.rm-field-stage'));
        sound.duckBgm();
        sound.play('heart', 0.9);
        sound.play('heart', 0.9, 750);
      },
      onSound: (name, volume) => sound.play(name, volume),
      onThrow: (isOn) => (isOn ? showThrow(document, play.cutter.name) : closeThrow(document)),
      onBreak: (isOn) => (isOn ? showComicWord(document, BAT_WORDS) : closeComicWord(document)),
      onClash: (isOn) => (play.fine ? (isOn ? showFineWord(play.fine) : closeComicWord(document)) : play.judge ? (isOn ? showComicWord(document, judgeWord(play.judge, play.batterName), JUDGE_WORD_MS) : closeComicWord(document)) : play.blunder ? (isOn ? showBlunderWord(document, play.blunder) : closeComicWord(document)) : play.grand ? (isOn ? showGrandWord(document, play.batterName) : closeGrandWord(document)) : play.wall || !play.home ? null : isOn ? showHomeWord(document, play.home, play.home.isSafe === play.isOwnBatting) : closeHomeWord(document)),
      onFlyCall: () => showFlyCall(document),
      onCall: (pitch, number) => showPitchCall(document, pitch, number, play.pitchesBefore),
      onLastPitch: () => {
        showPitchTag(document, play.lastPitch);
        if (play.word) showSkillWord(document, play.word);
        else if (play.sit) showSitWord(play.sit);
      },
      onResult: showResult,
      onDone: () => {
        activeDuel = null;
        sound.unduckBgm();
        closeComicWord(document);
        if (nextCheer) startCheer();
        else goOn();
      },
    });
  }

  // 三塁を回るところまで見せて止め、本塁へ走るかをきく。onPick には、突入なら true を渡す
  function askRunner(play, onPick) {
    stopIdle();
    stopIdle = () => {};
    manual = { isWaiting: true };
    document.querySelector('.rm-field-stage')?.classList.add('is-playing');
    startDuel({
      root: document, play: { ...withHands(play, fieldersOf(getState().royalMatch, play.isOwnBatting)), home: null, field: { ...play.field, home: null } }, fromMs: play.word ? MANUAL_FROM_MS : 0, holdMs: HOLD_MS[classifyPlay(play)],
      onSound: (name, volume) => sound.play(name, volume),
      onCall: (pitch, number) => showPitchCall(document, pitch, number, play.pitchesBefore),
      onLastPitch: () => showPitchTag(document, play.lastPitch),
      stopMs: ({ homeAskMs }) => homeAskMs,
      onStop: () => {
        sound.duckBgm();
        sound.play('heart', 0.9);
        manual.answer = askHome(document, play.home, (isGoing) => {
          manual = null;
          sound.unduckBgm();
          onPick(isGoing);
        });
      },
      onResult: () => {}, onDone: () => {},
    });
  }

  // 画面を押したとき。映像やボードを先へ進めるのに使ったら true
  function tap(action = null) {
    if (manual?.answer) { // 本塁へ走るかは、下のA・Bボタンでも答えられる
      if (action === 'pad-a' || action === 'pad-b') manual.answer(action === 'pad-a');
      return true;
    }
    if (chasing) { // 挟殺の手は、下のA・Bボタンでも選べる
      if (action === 'pad-a' || action === 'pad-b') chasing.pick(action === 'pad-a' ? 0 : 1);
      chasing?.finish();
      return true;
    }
    if (climax) { // にらみ合いの間は、どこを押しても、先へ進めるだけにする
      climax.finish();
      return true;
    }
    if (walkIn) {
      walkIn.finish();
      return true;
    }
    if (manual) return true; // 自操作式の間は、manual_view.js が受け取る
    if (activeBoard) {
      activeBoard.tap();
      return true;
    }
    if (activeDuel && !activeDuel.hasResult()) {
      activeDuel.skipToResult(); // 結果が出る前の操作は、結果まで進めるだけにする
      return true;
    }
    if (cheer) {
      cheer.finish();
      return true;
    }
    activeDuel?.stop();
    activeDuel = null;
    sound.unduckBgm();
    if (nextCheer) {
      startCheer();
      return true;
    }
    if (!isBoardWaiting) return false;
    showBoard(); // 結果の札を見ている間に押したら、すぐ得点ボードへ進む
    return true;
  }

  // 選んだ札が金色なら、決めの音を鳴らす
  const playCard = (card) => card.classList?.contains('is-gold') && sound.play('goldcard', 0.6);

  return { askRunner, canPlayManually, isBoardWaiting: () => isBoardWaiting, playCard, showBoard, showIdle, showPlay, startManual, tap };
}
