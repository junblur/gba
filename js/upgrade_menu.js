// 能力を上げる画面に並べる項目。ふだんは本職の能力だけで、軍医の孤島の手術で二刀流になると、打つ力と投げる力の両方が並ぶ。
// rank は段階の札にして見せる値、disp はそのまま見せる文
import { ALL_BREAKING_BALLS } from './flow.js';
import { isTwoWay } from './lineup.js';
import { pitchName } from './pitch_types.js';

const MAX_STAT = 100;
const MAX_SPEED_KMH = 165;
const MAX_TRAJECTORY = 4;
const MAX_BREAK_LEVEL = 7;

const rankItem = (hero, key, label, fallback) => {
  const value = hero[key] ?? fallback;
  return { key, label, rank: value, btn: '+2', max: value >= MAX_STAT };
};

function breakItem(hero, { name }) {
  const lv = (hero.breakingBalls ?? []).find((ball) => ball.name === name)?.lv ?? 0;
  return {
    key: `break:${name}`,
    label: `${pitchName(name)}（${name}）`,
    disp: lv > 0 ? `Lv${lv}` : '未習得',
    btn: lv > 0 ? '+1Lv' : '習得',
    max: lv >= MAX_BREAK_LEVEL,
  };
}

function pitchingItems(hero) {
  const speedKmh = hero.speedKmh ?? 134;
  return [
    { key: 'speedKmh', label: '球速', disp: `${speedKmh}km/h`, btn: '+1km/h', max: speedKmh >= MAX_SPEED_KMH },
    rankItem(hero, 'control', '制球', 42),
    rankItem(hero, 'staminaStat', '持久力', 42),
    ...ALL_BREAKING_BALLS.map((ball) => breakItem(hero, ball)),
  ];
}

function battingItems(hero) {
  const trajectory = hero.trajectory ?? 2;
  return [
    { key: 'trajectory', label: '弾道', disp: `${trajectory}`, btn: '+1', max: trajectory >= MAX_TRAJECTORY },
    rankItem(hero, 'meet', '巧打', 40),
    rankItem(hero, 'power', '長打力', 42),
    rankItem(hero, 'speed', '走力', 44),
    rankItem(hero, 'arm', '肩力', 42),
    rankItem(hero, 'defense', '守備力', 42),
    rankItem(hero, 'errorAvoid', 'エラー回避', 40),
  ];
}

// 見出しごとの項目。本職を先に並べる。見出し（title）は、二刀流のときだけ付ける
export function upgradeGroupsOf(hero) {
  const pitching = { title: '投げる力', items: pitchingItems(hero) };
  const batting = { title: '打つ力・守る力', items: battingItems(hero) };
  const [own, other] = hero.pos === '投' ? [pitching, batting] : [batting, pitching];
  return isTwoWay(hero) ? [own, other] : [{ items: own.items }];
}
