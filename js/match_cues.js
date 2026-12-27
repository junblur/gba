// 試合の、どの瞬間に、どの音を、どの大きさで鳴らすか。鳴らす部品は match_sound.js
const CATCH_MS = 72; // 空振りから、捕手が捕るまで
const SWING_LEAD_MS = 150;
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
  if (['out', 'error'].includes(kind) && !label.includes('飛')) return cue(atMs, 'weak', 0.75);
  return cue(atMs, 'hit', 0.95); // 犠飛のような、しっかり飛んだ打球も
}

// 結果が出たときの、自軍の観客の声
export function crowdOf({ kind, runs, isOwnBatting }) {
  const isHit = ['single', 'double', 'homerun'].includes(kind);
  if (isOwnBatting) {
    if (kind === 'homerun' || runs >= 2) return ['bigcheer', 0.8];
    if (runs > 0 || kind === 'double') return ['cheer', 0.75];
    return isHit || kind === 'error' ? ['cheer', 0.55] : null;
  }
  if (isHit || kind === 'error' || runs > 0) return ['groan', runs > 0 ? 0.75 : 0.5];
  return kind === 'strikeout' ? ['cheer', 0.4] : null;
}

// 1打席の音を、時刻の順に並べる。timeline は match_scene.js の createPlayTimeline、turn は勝負どころ（あれば、歓声は筆文字に合わせる）
export function cuesOf(play, timeline, turn = null, resultMs = timeline.resultMs) {
  const { contactMs } = timeline;
  const cues = timeline.calls.flatMap((call) => pitchCues(call, play.bunt));
  if (play.kind === 'walk') cues.push(cue(contactMs + 60, 'mitt', 0.7));
  else if (play.kind === 'strikeout') cues.push(cue(contactMs + 75 - SWING_LEAD_MS, 'swing', 0.6), cue(contactMs + CATCH_MS, 'mitt', 0.8));
  else cues.push(batCue(play, contactMs));
  if (play.kind === 'out' && play.field) cues.push(cue(resultMs, 'mitt', 0.3)); // 野手が捕る音は、遠いので小さく

  const crowd = crowdOf(play);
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
