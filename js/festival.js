// 試合のお祭り。7回の攻撃前の帽子投げ・場外弾の照明弾・球審の溜めを、いつ見せるかを決める。見た目だけで、強さには影響しない。絵は festival_view.js
const SEVENTH = 7;
const FLARE_METERS = 130; // これより飛んだ味方の本塁打で、照明弾が上がる
const JUDGE = { max: 3, looked: 0.4, balls: 2 }; // 球審が溜める回数（1試合）・三振のうち見逃しにする割合・そのために要る悪球の数

// 7回の味方の攻撃で、最初に打席に立つ所か。1試合に1回だけ。先頭打者とは限らない（指示のいらない打席は、得点ボードで進むため）
export const isSeventhScene = (match) => !match.done && !match.hasSeventh && match.half === 'top' && match.inningNum === SEVENTH;
export const seventhTitle = ({ outs, runners }) => (outs === 0 && (runners ?? 'なし') === 'なし' ? '七回の攻撃、始マル！' : '七回だ！ 総立チノ応援！');

// 会心の一撃（grand_view.js）は、専用の場面があるので出さない
export const isFlareHit = ({ kind, isOwnBatting, isPerfect, meters = 0 }) => kind === 'homerun' && Boolean(isOwnBatting) && !isPerfect && meters >= FLARE_METERS;

export const createJudgeCounts = () => ({ inning: 0, shown: 0 });
// きわどい最後の1球。3ボール2ストライクからの四球と、三振の一部（見逃しの絵に変える）。{ counts, judge: 'strikeout' | 'walk' | null }
export function pickJudge(play, before) {
  const counts = play.inningNum < before.inning ? createJudgeCounts() : { ...before }; // 試合が替わったら、数え直す
  counts.inning = play.inningNum;
  const pitches = play.pitches ?? [];
  const balls = pitches.filter(({ call }) => call === 'ball').length;
  const isPlain = !play.bunt && !play.manual && !play.dropped && !play.isPass && !play.isHitByPitch && !play.label;
  const roll = ((play.pitchesBefore ?? 0) * 0.618 + play.inningNum * 0.377) % 1;
  const isFull = play.kind === 'walk' && pitches.length - balls >= 2;
  const isLooked = play.kind === 'strikeout' && balls >= JUDGE.balls && roll < JUDGE.looked;
  if (!isPlain || counts.shown >= JUDGE.max || !(isFull || isLooked)) return { counts, judge: null };
  counts.shown += 1;
  return { counts, judge: play.kind };
}
