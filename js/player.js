import { STATUS_DEFAULT } from './config.js';

export const ALL_BREAKING_BALLS = [
  { key: 'slider', name: 'スライダー' },
  { key: 'curve', name: 'カーブ' },
  { key: 'fork', name: 'フォーク' },
  { key: 'shoot', name: 'シュート' },
  { key: 'sinker', name: 'シンカー' },
  { key: 'changeup', name: 'チェンジアップ' },
];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function toRank(val) {
  if (val >= 90) return 'S';
  if (val >= 80) return 'A';
  if (val >= 70) return 'B';
  if (val >= 60) return 'C';
  if (val >= 50) return 'D';
  if (val >= 40) return 'E';
  if (val >= 30) return 'F';
  return 'G';
}

export function getUpgradeCost(hero, statKey) {
  if (!hero) return 999;
  if (statKey === 'speedKmh') {
    const v = hero.speedKmh ?? 136;
    if (v >= 155) return 60;
    if (v >= 148) return 40;
    if (v >= 142) return 28;
    return 18;
  }
  if (statKey === 'trajectory') {
    return 25 + (hero.trajectory ?? 2) * 15;
  }
  if (statKey.startsWith('break:')) {
    const bName = statKey.slice(6);
    const found = (hero.breakingBalls || []).find((b) => b.name === bName);
    const lv = found ? found.lv : 0;
    return lv === 0 ? 35 : 25 + lv * 15;
  }
  const v = hero[statKey] ?? 40;
  if (v >= 85) return 45;
  if (v >= 70) return 30;
  if (v >= 55) return 20;
  return 14;
}

export function createHeroAndTeam(name, pos) {
  const isPitcher = pos === '投';
  const hero = isPitcher
    ? {
        id: 'hero', name: name || '前田', pos: '投', isUnique: true,
        speedKmh: 134, control: 42, staminaStat: 42,
        breakingBalls: [{ name: 'スライダー', lv: 1 }],
        status: STATUS_DEFAULT, abilities: [],
      }
    : {
        id: 'hero', name: name || '前田', pos, isUnique: true,
        trajectory: 2, meet: 40, power: 42, speed: 44, arm: 42, defense: 42, errorAvoid: 40,
        status: STATUS_DEFAULT, abilities: [],
      };

  const uniqueMates = [
    { id: 'u1', name: '森下 剛', pos: '投', isUnique: true, speedKmh: 136, control: 48, staminaStat: 48, breakingBalls: [{ name: 'フォーク', lv: 2 }], status: STATUS_DEFAULT, abilities: [] },
    { id: 'u2', name: '高峰 勇', pos: '捕', isUnique: true, trajectory: 2, meet: 45, power: 46, speed: 36, arm: 54, defense: 50, errorAvoid: 46, status: STATUS_DEFAULT, abilities: [] },
    { id: 'u3', name: '佐伯 誠', pos: '一', isUnique: true, trajectory: 3, meet: 42, power: 54, speed: 38, arm: 42, defense: 40, errorAvoid: 38, status: STATUS_DEFAULT, abilities: [] },
    { id: 'u4', name: '黒田 健', pos: '遊', isUnique: true, trajectory: 2, meet: 48, power: 38, speed: 55, arm: 48, defense: 52, errorAvoid: 48, status: STATUS_DEFAULT, abilities: [] },
  ];

  return [hero, ...uniqueMates];
}

export function ensureNineMembers(state) {
  state.team = Array.isArray(state.team) ? state.team : [];
  const fillPositions = ['投', '二', '三', '左', '中', '右', '捕', '一', '遊'];
  let idx = 1;
  while (state.team.length < 9) {
    const pos = fillPositions[state.team.length % fillPositions.length];
    if (pos === '投') {
      state.team.push({
        id: `mob_${Date.now()}_${idx}`, name: `補充兵${idx}`, pos: '投', isUnique: false,
        speedKmh: 124 + (idx % 4) * 2, control: 28, staminaStat: 30,
        breakingBalls: [{ name: 'カーブ', lv: 1 }], status: STATUS_DEFAULT, abilities: [],
      });
    } else {
      state.team.push({
        id: `mob_${Date.now()}_${idx}`, name: `補充兵${idx}`, pos, isUnique: false,
        trajectory: 1, meet: 28, power: 30, speed: 32, arm: 30, defense: 30, errorAvoid: 26,
        status: STATUS_DEFAULT, abilities: [],
      });
    }
    idx += 1;
  }
  return state;
}

export function upgradeHero(state, statKey) {
  const hero = state.team && state.team[0];
  if (!hero) return state;

  const cost = getUpgradeCost(hero, statKey);
  state.points = state.points ?? 0;
  if (state.points < cost) {
    state.message = `経験点が足りない！（必要：${cost}pt）`;
    return state;
  }

  if (statKey === 'speedKmh') {
    if ((hero.speedKmh ?? 134) >= 165) {
      state.message = '球速はもう限界だ！';
      return state;
    }
    state.points -= cost;
    hero.speedKmh = clamp((hero.speedKmh ?? 134) + 1, 120, 165);
    state.message = `${hero.name} の球速が ${hero.speedKmh}km/h になった！`;
    return state;
  }

  if (statKey.startsWith('break:')) {
    const bName = statKey.slice(6);
    hero.breakingBalls = Array.isArray(hero.breakingBalls) ? hero.breakingBalls : [];
    const found = hero.breakingBalls.find((b) => b.name === bName);
    if (found) {
      if (found.lv >= 7) {
        state.message = `${bName} はもう最大レベルだ！`;
        return state;
      }
      state.points -= cost;
      found.lv += 1;
      state.message = `${bName} が Lv${found.lv} に上がった！`;
    } else {
      state.points -= cost;
      hero.breakingBalls.push({ name: bName, lv: 1 });
      state.message = `新変化球「${bName}」を覚えた！`;
    }
    return state;
  }

  if (statKey === 'trajectory') {
    if ((hero.trajectory ?? 2) >= 4) {
      state.message = '弾道はもう最大（4）だ！';
      return state;
    }
    state.points -= cost;
    hero.trajectory = (hero.trajectory ?? 2) + 1;
    state.message = `弾道が ${hero.trajectory} に上がった！`;
    return state;
  }

  const current = hero[statKey] ?? 40;
  if (current >= 100) {
    state.message = 'これ以上は上げられない！';
    return state;
  }

  state.points -= cost;
  hero[statKey] = clamp(current + 2, 1, 100);
  const labels = {
    control: '制球', staminaStat: 'スタミナ', meet: 'ミート', power: 'パワー',
    speed: '走力', arm: '肩力', defense: '守備力', errorAvoid: 'エラー回避',
  };
  state.message = `${hero.name} の${labels[statKey] || statKey}が +2 上がった！（${toRank(hero[statKey])}）`;
  return state;
}
