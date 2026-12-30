// 回の進み方と、試合の終わり方。half は「表・裏」ではなく、自軍が攻めているか（top）・守っているか（bottom）を表す。
// 自軍が後攻の試合（isHome）では、守り（表）→ 攻め（裏）の順に進む。表か裏かの言葉は、必ず halfWord で決める
const LAST_INNING = 9;
const LONGEST = 12;

export const firstHalf = (isHome) => (isHome ? 'bottom' : 'top');
const isSecondHalf = ({ half, isHome }) => half !== firstHalf(isHome);
export const halfWord = (scene) => (isSecondHalf(scene) ? '裏' : '表');
export const inningText = (m) => `${m.inningNum}回${halfWord(m)}`;
export const orderWord = ({ isHome }) => (isHome ? '後攻' : '先攻');
// 得点板に並べる順
export const sidesOf = ({ isHome }) => (isHome ? ['enemy', 'team'] : ['team', 'enemy']);

const finish = (m, text) => {
  m.done = true;
  m.resultText = `${text} ${m.score.team} - ${m.score.enemy}`;
  m.logs.push(`試合終了：${m.resultText}`);
};

// 後攻の側が、9回から勝っていて、もう攻める必要がないか（サヨナラ。または、9回表が終わったとき）。終わらせたら true
export function endIfSettled(m) {
  const [first, second] = sidesOf(m);
  const isWalkOff = isSecondHalf(m);
  if (m.inningNum < LAST_INNING || m.score[second] <= m.score[first] || !(isWalkOff || m.outs >= 3)) return false;
  if (second === 'team') finish(m, isWalkOff ? 'サヨナラ勝ち！' : '勝利！');
  else finish(m, isWalkOff ? '無念の幕切れ…' : '敗戦…');
  return true;
}

// 3つアウトになったあと、攻守か回を進める
export function advanceHalf(m) {
  const wasSecond = isSecondHalf(m);
  Object.assign(m, { outs: 0, ownShift: 'normal', runners: 'なし', runnerNames: [null, null, null] });
  if (wasSecond) {
    const { team, enemy } = m.score;
    if (m.inningNum >= LAST_INNING && team !== enemy) return finish(m, team > enemy ? '勝利！' : '敗戦…');
    if (m.inningNum >= LONGEST) return finish(m, '引き分け（延長12回）');
    if (m.inningNum >= LAST_INNING) {
      m.denreiAtk += 1;
      m.denreiDef += 1;
      m.logs.push('延長突入！攻撃・守備伝令が各+1された。');
    }
    m.inningNum += 1;
  }
  m.half = m.half === 'top' ? 'bottom' : 'top';
  m.inning = inningText(m);
}
