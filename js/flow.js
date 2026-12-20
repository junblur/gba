import {
  ACTIONS,
  MATCH_INTERVAL,
  MISSIONS,
  SPECIAL_ABILITIES,
  STATUS_DEFAULT,
  STATUS_INJURED,
  STATUS_SICK,
  TOTAL_WEEKS,
  WEEKLY_RATION,
} from './config.js';

function randInt(rng, min, max) {
  const r = typeof rng === 'function' ? rng() : Math.random();
  return min + Math.floor(r * (max - min + 1));
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/**
 * 次の定期試合まであと何週か返す
 */
export function weeksUntilMatch(week) {
  const rem = week % MATCH_INTERVAL;
  return rem === 0 ? 0 : MATCH_INTERVAL - rem;
}

/**
 * 食糧を消費し、足りない場合は0にして体力を追加で10減らす（飢え）
 */
function applyFood(state, delta) {
  const next = state.food + delta;
  if (next < 0) {
    state.food = 0;
    state.stamina = clamp(state.stamina - 10, 0, 100);
    return true; // 飢え発生
  }
  state.food = clamp(next, 0, 100);
  return false;
}

/**
 * 週を1つ進め、10週目（MATCH_INTERVALの倍数）なら定期試合へ遷移させる
 */
function advanceWeek(state, nextScreen = 'base') {
  state.week += 1;
  state.food = clamp(state.food + WEEKLY_RATION, 0, 100);

  if (state.week > TOTAL_WEEKS) {
    state.screen = 'ending';
    state.message = '全200週を生き抜いた！';
    return state;
  }

  // 第10週・20週・30週…で強制的に定期試合イベントへ
  if (state.week % MATCH_INTERVAL === 0) {
    state.screen = 'match_intro';
    state.message = `第${state.week}週：将軍視察試合が始まります！`;
    return state;
  }

  state.screen = nextScreen;
  return state;
}

/**
 * 休養コマンド（食糧消費で体力回復・1週進む）
 */
export function doRest(state) {
  const cfg = ACTIONS.rest;
  const starved = applyFood(state, cfg.food);
  state.stamina = clamp(state.stamina + cfg.stamina, 0, 100);
  state.morale = clamp(state.morale + cfg.morale, 0, 100);

  // 休養すると負傷・戦病が回復する可能性（仮）
  if (Array.isArray(state.team)) {
    state.team.forEach((m) => {
      if (m.status === STATUS_INJURED || m.status === STATUS_SICK) {
        m.status = STATUS_DEFAULT;
      }
    });
  }

  state.message = starved
    ? '食糧不足で十分な休養がとれなかった…（体力低下）'
    : '休養をとり、部隊の体力が回復した。';
  return advanceWeek(state, 'base');
}

/**
 * 陣地整備コマンド（士気・将軍評価UP・1週進む）
 */
export function doMaintain(state) {
  const cfg = ACTIONS.maintain;
  const starved = applyFood(state, cfg.food);
  state.stamina = clamp(state.stamina + cfg.stamina, 0, 100);
  state.morale = clamp(state.morale + cfg.morale, 0, 100);
  state.rating = clamp(state.rating + cfg.rating, 0, 100);

  state.message = starved
    ? '空腹のまま陣地を整えた。（体力低下）'
    : `陣地を整備した。士気 +${cfg.morale}／評価 +${cfg.rating}`;
  return advanceWeek(state, 'base');
}

/**
 * 出撃（任務）を実行する。
 * ※ 試合画面には遷移せず、任務結果（lastMission）を作って1週進める。
 */
export function doMission(state, riskId, rng = Math.random) {
  const m = MISSIONS[riskId] || MISSIONS.normal;
  const logs = [];

  const starved = applyFood(state, m.food);
  state.stamina = clamp(state.stamina + m.stamina, 0, 100);

  const foodEarned = randInt(rng, m.foodGain[0], m.foodGain[1]);
  const ratingEarned = randInt(rng, m.ratingGain[0], m.ratingGain[1]);
  const moraleEarned = randInt(rng, m.moraleGain[0], m.moraleGain[1]);

  state.food = clamp(state.food + foodEarned, 0, 100);
  state.rating = clamp(state.rating + ratingEarned, 0, 100);
  state.morale = clamp(state.morale + moraleEarned, 0, 100);

  logs.push(`任務（${m.label}）から帰還。`);
  logs.push(`食糧 +${foodEarned}／評価 +${ratingEarned}／士気 +${moraleEarned}`);
  if (starved) logs.push('道中で食糧が尽き、体力を余分に消耗した。');

  // 隊員を1名選んで能力UP・負傷/戦病・特殊能力を仮判定
  let gainedAbility = null;
  let troubleMember = null;
  if (Array.isArray(state.team) && state.team.length > 0) {
    const idx = randInt(rng, 0, state.team.length - 1);
    const member = state.team[idx];

    if (rng() < m.statGainChance) {
      const up = randInt(rng, m.statGainRange[0], m.statGainRange[1]);
      if (member.pos === '投') {
        member.velocity = clamp((member.velocity || 45) + up, 1, 100);
      } else {
        member.power = clamp((member.power || 45) + up, 1, 100);
      }
      logs.push(`${member.name} の能力が +${up} 上がった！`);
    }

    // 負傷・戦病の仮判定
    const rTrouble = rng();
    if (rTrouble < m.injuryChance) {
      member.status = STATUS_INJURED;
      troubleMember = { name: member.name, status: STATUS_INJURED };
      logs.push(`${member.name} が任務中に負傷した…`);
    } else if (rTrouble < m.injuryChance + m.sickChance) {
      member.status = STATUS_SICK;
      troubleMember = { name: member.name, status: STATUS_SICK };
      logs.push(`${member.name} が戦病にかかった…`);
    }

    // 特殊能力（プラス・マイナス）の仮付与
    if (rng() < m.abilityChance) {
      const isPositive = rng() < (riskId === 'danger' ? 0.55 : 0.70);
      const pool = isPositive
        ? SPECIAL_ABILITIES.positive
        : SPECIAL_ABILITIES.negative;
      const pick = pool[randInt(rng, 0, pool.length - 1)];
      member.abilities = Array.isArray(member.abilities) ? member.abilities : [];
      if (!member.abilities.some((a) => a.id === pick.id)) {
        member.abilities.push(pick);
        gainedAbility = { name: member.name, ability: pick };
        logs.push(
          `${member.name} が特殊能力「${pick.name}」${isPositive ? 'を取得！' : 'になった…'}`
        );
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
  state.message = logs[0];

  // 次の画面は任務結果画面（10週目の試合判定は結果確認後に回す）
  state.week += 1;
  state.food = clamp(state.food + WEEKLY_RATION, 0, 100);
  state.screen = 'mission_result';
  return state;
}

/**
 * 任務結果画面の「拠点へ」ボタンから呼ぶ
 */
export function closeMissionResult(state) {
  if (state.week > TOTAL_WEEKS) {
    state.screen = 'ending';
    return state;
  }
  if (state.week % MATCH_INTERVAL === 0) {
    state.screen = 'match_intro';
    state.message = `第${state.week}週：将軍視察試合の時間だ！`;
    return state;
  }
  state.screen = 'base';
  state.message = '今週の行動を選んでください。';
  return state;
}