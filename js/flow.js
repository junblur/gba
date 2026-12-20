import {
  MATCH_INTERVAL,
  MISSIONS,
  SPECIAL_ABILITIES,
  STATUS_DEFAULT,
  STATUS_INJURED,
  STATUS_SICK,
  TOTAL_WEEKS,
  WEEKLY_RATION,
} from './config.js';

export const TOUR_WEEKS = 4;
export const RETURN_ALLOW_WEEK = 41;

function randInt(rng, min, max) {
  const r = typeof rng === 'function' ? rng() : Math.random();
  return min + Math.floor(r * (max - min + 1));
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/**
 * 数値(1〜100)をパワプロ風の G〜S ランクに変換
 */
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

export function weeksUntilMatch(week) {
  const rem = week % MATCH_INTERVAL;
  return rem === 0 ? 0 : MATCH_INTERVAL - rem;
}

export function isCurseIslandUnlocked(state) {
  const v = Array.isArray(state.visitedFronts) ? state.visitedFronts : [];
  return v.includes('north') && v.includes('west') && v.includes('south');
}

/**
 * 主人公を作成して初期チームを組む
 */
export function createHeroAndTeam(name, pos) {
  const isPitcher = pos === '投';
  const hero = isPitcher
    ? {
        id: 'hero',
        name: name || '主人公',
        pos: '投',
        isUnique: true,
        speedKmh: 136,
        control: 45,
        staminaStat: 45,
        breakingBalls: [{ name: 'スライダー', lv: 1 }, { name: 'カーブ', lv: 1 }],
        status: STATUS_DEFAULT,
        abilities: [],
      }
    : {
        id: 'hero',
        name: name || '主人公',
        pos,
        isUnique: true,
        trajectory: 2,
        meet: 42,
        power: 45,
        speed: 48,
        arm: 44,
        defense: 44,
        errorAvoid: 42,
        status: STATUS_DEFAULT,
        abilities: [],
      };

  const uniqueMates = [
    { id: 'u1', name: '森下 剛', pos: '投', isUnique: true, speedKmh: 138, control: 52, staminaStat: 50, breakingBalls: [{ name: 'フォーク', lv: 2 }], status: STATUS_DEFAULT, abilities: [] },
    { id: 'u2', name: '高峰 勇', pos: '捕', isUnique: true, trajectory: 2, meet: 48, power: 50, speed: 38, arm: 56, defense: 52, errorAvoid: 48, status: STATUS_DEFAULT, abilities: [] },
    { id: 'u3', name: '佐伯 誠', pos: '一', isUnique: true, trajectory: 3, meet: 45, power: 58, speed: 40, arm: 44, defense: 42, errorAvoid: 40, status: STATUS_DEFAULT, abilities: [] },
    { id: 'u4', name: '黒田 健', pos: '遊', isUnique: true, trajectory: 2, meet: 50, power: 40, speed: 58, arm: 50, defense: 54, errorAvoid: 50, status: STATUS_DEFAULT, abilities: [] },
    { id: 'u5', name: '神谷 蓮', pos: '外', isUnique: true, trajectory: 2, meet: 48, power: 46, speed: 55, arm: 52, defense: 46, errorAvoid: 44, status: STATUS_DEFAULT, abilities: [] },
  ];

  // 主人公と被らないようにユニーク仲間を4人まで混ぜて初期5名構成にする（試合で9名まで自動補充）
  const mates = uniqueMates.slice(0, 4);
  return [hero, ...mates];
}

/**
 * 試合前に部隊員が9名未満なら、弱めの能力の補充兵（モブ顔）で9名まで埋める
 */
export function ensureNineMembers(state) {
  state.team = Array.isArray(state.team) ? state.team : [];
  const fillPositions = ['投', '二', '三', '左', '中', '右', '捕', '一', '遊'];
  let idx = 1;
  while (state.team.length < 9) {
    const pos = fillPositions[state.team.length % fillPositions.length];
    if (pos === '投') {
      state.team.push({
        id: `mob_${Date.now()}_${idx}`,
        name: `補充兵${idx}`,
        pos: '投',
        isUnique: false,
        speedKmh: 124 + (idx % 4) * 2,
        control: 28,
        staminaStat: 30,
        breakingBalls: [{ name: 'カーブ', lv: 1 }],
        status: STATUS_DEFAULT,
        abilities: [],
      });
    } else {
      state.team.push({
        id: `mob_${Date.now()}_${idx}`,
        name: `補充兵${idx}`,
        pos,
        isUnique: false,
        trajectory: 1,
        meet: 28,
        power: 30,
        speed: 32,
        arm: 30,
        defense: 30,
        errorAvoid: 26,
        status: STATUS_DEFAULT,
        abilities: [],
      });
    }
    idx += 1;
  }
  return state;
}

export function selectFront(state, frontId) {
  state.front = frontId;
  state.tourWeeksLeft = TOUR_WEEKS;
  state.visitedFronts = Array.isArray(state.visitedFronts) ? state.visitedFronts : [];
  if (
    (frontId === 'north' || frontId === 'west' || frontId === 'south') &&
    !state.visitedFronts.includes(frontId)
  ) {
    state.visitedFronts.push(frontId);
  }
  state.screen = 'base';
  state.message =
    frontId === 'curse'
      ? '呪い島に上陸した。爆撃は来ないが油断するな！'
      : `戦線へ到着。${TOUR_WEEKS}週間の任務を生き残れ！`;
  return state;
}

export function doEarlyReturn(state) {
  state.screen = 'ending';
  state.message = `第${state.week}週で無事帰還した！（途中帰還クリア）`;
  return state;
}

/**
 * 主人公（team[0]）の能力を経験点で上げる
 */
export function upgradeHero(state, statKey, cost = 5) {
  const hero = state.team && state.team[0];
  if (!hero) return state;

  state.points = state.points ?? 0;
  if (state.points < cost) {
    state.message = '経験点が足りない！';
    return state;
  }

  if (statKey === 'speedKmh') {
    if ((hero.speedKmh ?? 136) >= 165) {
      state.message = '球速はもう限界だ！';
      return state;
    }
    state.points -= cost;
    hero.speedKmh = clamp((hero.speedKmh ?? 136) + 2, 120, 165);
    state.message = `${hero.name} の球速が ${hero.speedKmh}km/h になった！`;
    return state;
  }

  if (statKey === 'breaking') {
    hero.breakingBalls = hero.breakingBalls || [{ name: 'スライダー', lv: 1 }];
    const b = hero.breakingBalls[0];
    if (b.lv >= 7) {
      state.message = '変化球はもう最大レベルだ！';
      return state;
    }
    state.points -= cost;
    b.lv += 1;
    state.message = `${b.name} が Lv${b.lv} に上がった！`;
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
  hero[statKey] = clamp(current + 3, 1, 100);
  const labels = {
    control: '制球',
    staminaStat: 'スタミナ',
    meet: 'ミート',
    power: 'パワー',
    speed: '走力',
    arm: '肩力',
    defense: '守備力',
    errorAvoid: 'エラー回避',
  };
  state.message = `${hero.name} の${labels[statKey] || statKey}が +3 上がった！（${toRank(hero[statKey])}）`;
  return state;
}

export function doMission(state, riskId, rng = Math.random) {
  const m = MISSIONS[riskId] || MISSIONS.normal;
  const isCurse = state.front === 'curse';
  const logs = [];

  const nextFood = state.food + m.food;
  let starved = false;
  if (nextFood < 0) {
    state.food = 0;
    state.stamina = clamp(state.stamina - 10, 0, 100);
    starved = true;
  } else {
    state.food = clamp(nextFood, 0, 100);
  }

  state.stamina = clamp(state.stamina + m.stamina, 0, 100);

  const foodEarned = randInt(rng, m.foodGain[0], m.foodGain[1]);
  const ratingEarned = randInt(rng, m.ratingGain[0], m.ratingGain[1]);
  const moraleEarned = randInt(rng, m.moraleGain[0], m.moraleGain[1]);
  const basePts =
    riskId === 'danger' ? randInt(rng, 10, 18) : riskId === 'normal' ? randInt(rng, 6, 12) : randInt(rng, 4, 8);
  const ptsEarned = isCurse ? basePts + 5 : basePts;

  state.food = clamp(state.food + foodEarned, 0, 100);
  state.rating = clamp(state.rating + ratingEarned, 0, 100);
  state.morale = clamp(state.morale + moraleEarned, 0, 100);
  state.points = (state.points ?? 0) + ptsEarned;

  logs.push(isCurse ? `呪い島での任務（${m.label}）を遂行した。` : `任務（${m.label}）を遂行した。`);
  logs.push(`経験点 +${ptsEarned}／食糧 +${foodEarned}／評価 +${ratingEarned}／士気 +${moraleEarned}`);
  if (starved) logs.push('食糧不足で体力を余分に削られた…');

  let gainedAbility = null;
  let troubleMember = null;
  if (Array.isArray(state.team) && state.team.length > 0) {
    const member = state.team[randInt(rng, 0, state.team.length - 1)];

    if (rng() < m.statGainChance) {
      const up = randInt(rng, m.statGainRange[0], m.statGainRange[1]);
      if (member.pos === '投') {
        member.speedKmh = clamp((member.speedKmh || 132) + 1, 120, 165);
        logs.push(`${member.name} の球速が +1km/h 上がった！`);
      } else {
        member.power = clamp((member.power || 40) + up, 1, 100);
        logs.push(`${member.name} のパワーが +${up} 上がった！`);
      }
    }

    const rTrouble = rng();
    if (rTrouble < m.injuryChance) {
      member.status = STATUS_INJURED;
      troubleMember = { name: member.name, status: STATUS_INJURED };
      logs.push(`${member.name} が負傷した…`);
    } else if (rTrouble < m.injuryChance + m.sickChance) {
      member.status = STATUS_SICK;
      troubleMember = { name: member.name, status: STATUS_SICK };
      logs.push(`${member.name} が戦病にかかった…`);
    }

    if (rng() < m.abilityChance) {
      const isPositive = rng() < (riskId === 'danger' ? 0.55 : 0.70);
      const pool = isPositive ? SPECIAL_ABILITIES.positive : SPECIAL_ABILITIES.negative;
      const pick = pool[randInt(rng, 0, pool.length - 1)];
      member.abilities = Array.isArray(member.abilities) ? member.abilities : [];
      if (!member.abilities.some((a) => a.id === pick.id)) {
        member.abilities.push(pick);
        gainedAbility = { name: member.name, ability: pick };
        logs.push(`${member.name} が特殊能力「${pick.name}」${isPositive ? 'を取得！' : 'になった…'}`);
      }
    }
  }

  state.lastMission = {
    riskId: m.id,
    label: m.label,
    logs,
    gainedAbility,
    troubleMember,
  };

  state.week += 1;
  state.food = clamp(state.food + WEEKLY_RATION, 0, 100);
  state.tourWeeksLeft = Math.max(0, (state.tourWeeksLeft ?? TOUR_WEEKS) - 1);

  if (state.stamina <= 0) {
    state.screen = 'gameover';
    state.message = '体力が尽きてしまった…';
    return state;
  }

  if (!isCurse) {
    const bombChance = Math.max(0.06, 0.25 - (state.luck || 0) * 0.02);
    if (rng() < bombChance) {
      state.bombSafeIndex = randInt(rng, 0, 3);
      state.screen = 'bomb';
      state.message = '敵の爆撃機だ！逃げる方向を選べ！';
      return state;
    }
  }

  state.message = logs[0];
  state.screen = 'mission_result';
  return state;
}

export function resolveBomb(state, choiceIndex, rng = Math.random) {
  const hitIndex = randInt(rng, 0, 3);
  if (choiceIndex === hitIndex) {
    const dmg = 20;
    state.stamina = clamp(state.stamina - dmg, 0, 100);
    state.luck = clamp((state.luck || 3) - 1, 0, 10);
    state.lastMission = {
      riskId: 'bomb',
      label: '爆撃',
      logs: [`爆撃が直撃した！体力 -${dmg}／ツキ -1`, ...(state.lastMission?.logs || [])],
      gainedAbility: state.lastMission?.gainedAbility || null,
    };
    state.message = '直撃を受けた…大ダメージだ！';
  } else {
    state.luck = clamp((state.luck || 3) + (rng() < 0.35 ? 1 : 0), 0, 10);
    state.lastMission = {
      riskId: 'bomb',
      label: '爆撃回避',
      logs: ['間一髪で爆撃を回避した！', ...(state.lastMission?.logs || [])],
      gainedAbility: state.lastMission?.gainedAbility || null,
    };
    state.message = 'なんとか爆撃をかわした！';
  }

  if (state.stamina <= 0) {
    state.screen = 'gameover';
    state.message = '爆撃により体力が尽きた…';
    return state;
  }

  state.screen = 'mission_result';
  return state;
}

export function closeMissionResult(state, rng = Math.random) {
  if (state.week > TOTAL_WEEKS) {
    state.screen = 'ending';
    state.message = '全200週を生き抜いた！';
    return state;
  }

  if (state.week % MATCH_INTERVAL === 0) {
    ensureNineMembers(state); // 9人未満なら補充兵で埋める
    state.screen = 'match_intro';
    state.message = `第${state.week}週：方面軍司令官・御前試合だ！`;
    return state;
  }

  if ((state.tourWeeksLeft ?? 0) <= 0) {
    if (rng() < 0.15) {
      state.tourWeeksLeft = 2;
      state.screen = 'base';
      state.message = '敵の包囲で帰還が延期された！あと2週耐えろ！';
      return state;
    }
    state.stamina = clamp(state.stamina + 30, 0, 100);
    if (Array.isArray(state.team)) {
      state.team.forEach((m) => {
        if ((m.status === STATUS_INJURED || m.status === STATUS_SICK) && rng() < 0.6) {
          m.status = STATUS_DEFAULT;
        }
      });
    }
    const unlockedNow = isCurseIslandUnlocked(state);
    state.screen = 'command';
    state.message = unlockedNow
      ? '司令室に帰還！地図の右下に「呪い島」が現れた！'
      : '司令室に帰還した。体力が回復した。次の戦線を選べ！';
    return state;
  }

  state.screen = 'base';
  state.message = `残り${state.tourWeeksLeft}週。次の任務を選べ。`;
  return state;
}