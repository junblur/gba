// 塁の走者の並び。「1・2塁」のような言葉と、塁ごとの有無（1塁・2塁・3塁の順）を行き来する
export const RUNNER_PATTERNS = [
  'なし',
  '1塁',
  '2塁',
  '3塁',
  '1・2塁',
  '1・3塁',
  '2・3塁',
  '満塁',
];

// 四球では、押し出される走者だけが進む
export function walkRunners([first, second, third]) {
  return {
    bases: [true, second || first, third || (first && second)],
    runs: first && second && third ? 1 : 0,
  };
}

export function getRunnerList(runnersStr) {
  switch (runnersStr) {
    case '1塁': return [true, false, false];
    case '2塁': return [false, true, false];
    case '3塁': return [false, false, true];
    case '1・2塁': return [true, true, false];
    case '1・3塁': return [true, false, true];
    case '2・3塁': return [false, true, true];
    case '満塁': return [true, true, true];
    default: return [false, false, false];
  }
}

export function formatRunners(bases) {
  const [b1, b2, b3] = bases;
  if (b1 && b2 && b3) return '満塁';
  if (b2 && b3) return '2・3塁';
  if (b1 && b3) return '1・3塁';
  if (b1 && b2) return '1・2塁';
  if (b3) return '3塁';
  if (b2) return '2塁';
  if (b1) return '1塁';
  return 'なし';
}

// 塁にいる走者の名前。記録がない途中のセーブでは、走者の数だけ合わせる
export function getRunnerNames(m) {
  return getRunnerList(m.runners).map((isOn, i) => (isOn ? m.runnerNames?.[i] ?? '走者' : null));
}

export function isScoringPosition(runnersStr) {
  return runnersStr.includes('2塁') || runnersStr.includes('3塁') || runnersStr === '満塁';
}
