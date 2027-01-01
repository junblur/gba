// 試合の、どの瞬間に、どの音を、どの大きさで鳴らすか。鳴らす部品は match_sound.js
import { homeCues } from './home_play.js';
import { blunderCues, BREAK_CUES } from './comic_view.js';
import { judgeShowCues } from './festival_view.js';
import { fineCues } from './fine_view.js';
import { grandCues } from './grand_view.js';
import { doubleCues } from './dp_view.js';
import { FOUL, INFIELD_FLY, TRIPLE } from './out_play.js';
import { BROKEN_LABEL } from './shift.js';
import { wallCues } from './wall_view.js';
import { THROW_CUES } from './skill_show.js';

const CATCH_MS = 72; // 空振りから、捕手が捕るまで
const SWING_LEAD_MS = 150;
const DASH_MS = 300; // 飛びつく音は、捕る前から
const STRIKEOUT_DRUM_MS = 120; // 球審（plate_gear.js）が、こぶしを出し始めるとき
const SLAM_MS = 170; // 筆文字が出てから、画面にたたきつけられるまで（style.css の tp-slam）

const cue = (atMs, name, volume) => ({ atMs, name, volume });

// 決着しなかった1球
function pitchCues({ pitch: { call }, atMs }, bunt) {
  if (call === 'foul') return [cue(atMs - 60, bunt ? 'bunt' : 'foul', bunt ? 0.4 : 0.55)];
  const caught = cue(atMs, 'mitt', 0.7);
  return call === 'swinging' ? [cue(atMs - SWING_LEAD_MS, 'swing', 0.6), caught] : [caught];
}

function batCue({ kind, bunt, error, label = '' }, atMs) {
  if (bunt) return cue(atMs, 'bunt', 0.45);
  if (kind === 'homerun') return cue(atMs, 'homer', 1);
  if (error?.kind === 'drop') return cue(atMs, 'hit', 0.8); // 外野への大きなフライ
  if (['out', 'error'].includes(kind) && (!label.includes('飛') || [FOUL, INFIELD_FLY].includes(label))) return cue(atMs, 'weak', 0.75);
  return cue(atMs, 'hit', 0.95); // 犠飛のような、しっかり飛んだ打球も
}

// 結果が出たときの、自軍の観客の声
export function crowdOf({ kind, runs, isOwnBatting, cutter, home, dropped, label }) {
  if (label === TRIPLE) return isOwnBatting ? ['groan', 0.8] : ['bigcheer', 0.9];
  if (dropped) return isOwnBatting ? ['cheer', 0.6] : ['groan', 0.55];
  if (home?.isShown) return null; // 歓声は、本塁の勝負の中で上がる
  const isHit = ['single', 'double', 'triple', 'homerun'].includes(kind);
  if (isOwnBatting) {
    if (kind === 'homerun' || runs >= 2) return ['bigcheer', 0.8];
    if (runs > 0 || ['double', 'triple'].includes(kind)) return ['cheer', 0.75];
    return isHit || kind === 'error' ? ['cheer', 0.55] : null;
  }
  if (cutter) return ['bigcheer', 0.8];
  if (isHit || kind === 'error' || runs > 0) return ['groan', runs > 0 ? 0.75 : 0.5];
  return kind === 'strikeout' ? ['cheer', 0.4] : null;
}

// 審判の判定と、好捕の音。勝負どころでは、筆文字の太鼓にゆずる
function judgeCues({ kind, isOwnBatting, field, dropped, cast }, { contactMs, plan, fieldMs, atOf = (ms) => fieldMs + ms, diveMs }) {
  if (dropped) return [cue(contactMs + 220, 'dash', 0.7)];
  if (kind === 'strikeout') return [cue(contactMs + STRIKEOUT_DRUM_MS, 'strikeout', isOwnBatting ? 0.5 : 0.8)]; // 味方の三振は、控えめに
  const isGreatCatch = !isOwnBatting && field?.dive?.result === 'catch' && diveMs != null;
  const outs = (plan?.pivot && cast ? [] : plan?.marks ?? []).filter(({ isOut }) => isOut).map(({ atMs }) => cue(atOf(atMs), 'outcall', isOwnBatting ? 0.4 : 0.6));
  return isGreatCatch ? [cue(diveMs - DASH_MS, 'dash', 0.7), cue(diveMs, 'greatcatch', 0.75)] : outs;
}

// 1打席の音を、時刻の順に並べる。timeline は match_scene.js の createPlayTimeline、turn は勝負どころ（あれば、歓声は筆文字に合わせる）
export function cuesOf(play, timeline, turn = null, resultMs = timeline.resultMs) {
  const { contactMs } = timeline;
  const cues = timeline.calls.flatMap((call) => pitchCues(call, play.bunt));
  if (play.isHitByPitch) cues.push(cue(contactMs, play.isHeadHit ? 'bunt' : 'donlow', play.isHeadHit ? 1 : 0.6), cue(contactMs + 120, 'murmur', 0.5));
  else if (play.kind === 'walk') cues.push(cue(contactMs + 60, 'mitt', 0.7));
  else if (play.kind === 'strikeout') cues.push(...(play.judge ? [] : [cue(contactMs + 75 - SWING_LEAD_MS, 'swing', 0.6)]), cue(contactMs + CATCH_MS, play.dropped?.kind === 'wild' ? 'bunt' : 'mitt', play.dropped ? 0.5 : 0.8));
  else cues.push(batCue(play, contactMs));
  if (play.kind === 'out' && play.field) cues.push(cue(resultMs, 'mitt', 0.3)); // 野手が捕る音は、遠いので小さく

  if (play.isOutfoxed && ['out', 'strikeout'].includes(play.kind)) cues.push(cue(contactMs, 'outfox', 0.6));
  if (timeline.throwAtMs != null) cues.push(...THROW_CUES.map(([name, volume, ms]) => cue(timeline.throwAtMs + ms, name, volume)));
  if (timeline.plan?.cut) cues.push(cue(timeline.atOf(timeline.plan.cut.endMs), 'mitt', 1), cue(timeline.atOf(timeline.plan.cut.endMs) + 20, 'don', 0.8));
  if (play.isBatBroken) cues.push(...BREAK_CUES.map(([name, volume, ms]) => cue(contactMs + ms, name, volume)));
  if (timeline.clashAtMs != null) cues.push(...(play.fine ? fineCues(play.fine.kind, play.isOwnBatting) : play.judge ? judgeShowCues((play.judge === 'walk') === play.isOwnBatting) : play.grand ? grandCues : play.blunder ? blunderCues(play.blunder.kind, play.isOwnBatting) : play.wall ? wallCues(play.wall, play.isOwnBatting) : timeline.plan.pivot ? doubleCues(play.label === BROKEN_LABEL, play.isOwnBatting, timeline.plan.pivot.isHome) : homeCues(play.home.isSafe === play.isOwnBatting, play.home.isSafe)).map(([name, volume, ms]) => cue(timeline.clashAtMs + ms, name, volume)));
  if (!turn && !play.judge) cues.push(...judgeCues(play, timeline));

  const crowd = play.judge ? null : crowdOf(play); // 球審の溜めでは、叫んだときに、もうわいている
  if (turn) {
    const isGood = turn.tone === 'good';
    cues.push(cue(resultMs + SLAM_MS, isGood ? 'don' : 'donlow', 0.95), cue(resultMs + SLAM_MS + 160, isGood ? 'bigcheer' : 'groan', 0.75));
  } else if (crowd) cues.push(cue(resultMs, ...crowd));
  return cues.sort((a, b) => a.atMs - b.atMs);
}

// 得点ボードの1場面の音
export function boardCues({ kind, scoredSide, done }) {
  const crowd = scoredSide === 'team' ? ['bigcheer', 0.6] : scoredSide === 'enemy' ? ['groan', 0.6] : null;
  if (done) return [['don', 0.6], ...(crowd ? [crowd] : [])];
  if (kind === 'run') return [['flip', 0.8], ...(crowd ? [crowd] : [])];
  return kind === 'play' ? [['flip', 0.3]] : [['flip', 0.55]];
}
