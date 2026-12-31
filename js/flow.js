import { gameoverMessage } from './gameover.js';
import { addAbility, calcWarEffect } from './abilities.js';
import { rollMissionAbility, rollRareAbility } from './ability_awards.js';
import { extraMatchOf, openExtraMatches } from './extra_matches.js';
import { ROYAL_MATCH_SCHEDULE, scheduledMatchOf } from './royal_match.js';
import {
  BOMB,
  FULL_LUCK,
  ACTIONS,
  MISSIONS,
  RAID,
  RETURN_HOME,
  STATUS_DEFAULT,
  STATUS_INJURED,
  TOTAL_WEEKS,
  TOUR_WEEKS,
} from './config.js';
import { changeLine, homeStamina, missionToll, passHardWeek, restGain, returnHome, successRate } from './hardship.js';
import { illnessExtra, illnessName, isTough, isUnwell, passIllWeek, rollHeroIllness } from './illness.js';
import { abilityMorale, abilityNotes, forage, guardLuck, guardNote, heroWarEffect, luckKeeper, spillLuck, teamKeeper, withAbilities } from './war_abilities.js';
import { addItem } from './items.js';
import { COMFORT_CHANCE, findRation, receive } from './ration_find.js';
import { isCovered, mapRate, startGearWeek, STITCHED_DAMAGE_RATE, withoutMap } from './gear.js';
import { growthRate } from './form_growth.js';
import { missionPay, settlePay } from './pyo.js';
import { isAtShelf, landTools, searchTool, toolWarBonus } from './island.js';
import { DEEP_GUEST, isGuestDue, isOmenTeaDue, isLastNightDue, isTwinDue, LAST_NIGHT, noteDeparture, OMEN_TEA, TAG_SEAT, TAG_TWIN } from './kaii.js';
import { closeLastTale, isLastTale, openEnding } from './kaii_end.js';
import { countDodge, countMission, dueMedal, medalWarBonus } from './medals.js';
import { AWARDS, GOLD_MEDAL } from './medal_defs.js';
import { pitchName, SPECIAL_BALLS } from './pitch_types.js';
import { canEnterDen, openDen } from './den.js';
import { arriveClinic, CLINIC, hideClinic, openClinic, rollClinic } from './clinic.js';
import { createUniqueMembers } from './characters.js';
import { AWARD, ROLLCALL, advanceEvent, canSkipEvent, dueEvent, finishRaid, INTRO, DOLLS, ISLAND, PYO_GUIDE, TEA, isDollsDue, isIslandDue, isPyoGuideDue, isRaidDue, isTeaDue, openEvent, skipToReward } from './events.js';

export { TOUR_WEEKS };
export const RETURN_ALLOW_WEEK = 41;

export const ALL_BREAKING_BALLS = [
  { key: 'slider', name: 'スライダー' },
  { key: 'cutter', name: 'カットボール' },
  { key: 'curve', name: 'カーブ' },
  { key: 'slow_curve', name: 'スローカーブ' },
  { key: 'drop', name: 'ドロップ' },
  { key: 'fork', name: 'フォーク' },
  { key: 'sff', name: 'SFF' },
  { key: 'changeup', name: 'チェンジアップ' },
  { key: 'sinker', name: 'シンカー' },
  { key: 'slow_sinker', name: 'スローシンカー' },
  { key: 'circle_change', name: 'サークルチェンジ' },
  { key: 'shoot', name: 'シュート' },
  { key: 'two_seam', name: 'ツーシーム' },
  { key: 'sinking_fast', name: 'シンキングファスト' },
];

// 新しい変化球を覚える経験点。6球までは同じで、7球目からは1球ごとに重くなる（レベル1をたくさん並べるだけで強くならないように）
const NEW_BALL = { cost: 35, cheap: 6, step: 15 };

function randInt(rng, min, max) {
  const r = typeof rng === 'function' ? rng() : Math.random();
  return min + Math.floor(r * (max - min + 1));
}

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

// state を渡すと、行うと決まった番外試合も数える
export function weeksUntilMatch(week, state = {}) {
  const weeks = [...ROYAL_MATCH_SCHEDULE, ...openExtraMatches(state)].map((match) => match.week - week).filter((left) => left >= 0);
  return weeks.length > 0 ? Math.min(...weeks) : 0;
}

export function isCurseIslandUnlocked(state) {
  const v = Array.isArray(state.visitedFronts) ? state.visitedFronts : [];
  return v.includes('north') && v.includes('west') && v.includes('south');
}

// いま、鬼哭島へ渡れるか。訪ねると消え、ほかの戦線へ1回行くと、また現れる（front は、直前にいた戦線）
export const isCurseIslandShown = (state) => isCurseIslandUnlocked(state) && state.front !== 'curse';

// 司令本部へ帰ったときに、鬼哭島が消えたか、また見えるようになったかを知らせる文。変わらなければ空
function noteIsland(state) {
  const isGone = state.front === 'curse';
  if (isGone === Boolean(state.eventFlags?.isIslandGone)) return '';
  state.eventFlags = { ...state.eventFlags, isIslandGone: isGone };
  return isGone ? '鬼哭島は、霧に消えた。' : '鬼哭島が、また見える。';
}

// 鬼哭島が現れたことを、まだ知らせていないか。知らせるのは1回だけ。もう上陸した人にも知らせない
const isIslandNews = (state) => isCurseIslandUnlocked(state)
  && !state.eventFlags?.hasSeenIsland && !state.visitedFronts.includes('curse');

/**
 * 能力アップに必要な経験点を計算（高くなるほど重い）
 */
function baseUpgradeCost(hero, statKey) {
  if (statKey === 'speedKmh') {
    const v = hero.speedKmh ?? 136;
    if (v >= 155) return 60;
    if (v >= 148) return 40;
    if (v >= 142) return 28;
    return 18;
  }
  if (statKey === 'trajectory') {
    const t = hero.trajectory ?? 2;
    return 25 + t * 15;
  }
  if (statKey.startsWith('break:')) {
    const bName = statKey.slice(6);
    const list = hero.breakingBalls || [];
    const found = list.find((b) => b.name === bName);
    const lv = found ? found.lv : 0;
    if (lv === 0) return NEW_BALL.cost + Math.max(0, list.length + 1 - NEW_BALL.cheap) * NEW_BALL.step; // 新規習得は重め
    return 25 + lv * 15; // Lvアップも段階的に重くなる
  }
  const v = hero[statKey] ?? 40;
  if (v >= 85) return 45;
  if (v >= 70) return 30;
  if (v >= 55) return 20;
  return 14;
}

// 主人公の能力（軍扇ノ才）があれば、割り引く。端数は切り上げる
export const getUpgradeCost = (hero, statKey) => (hero
  ? Math.ceil(Number((baseUpgradeCost(hero, statKey) * calcWarEffect(hero).upgradeCostMul * growthRate(hero, statKey)).toFixed(6)))
  : 999);

// hands は { throws, bats }（player_forms.js）。talent は運で決めた素質（talent.js）で、渡さなければ下の決まった値になる
export function createHeroAndTeam(name, pos, hands = {}, talent = {}) {
  const isPitcher = pos === '投';
  const hero = isPitcher
    ? {
        id: 'hero',
        name: name || '主人公',
        pos: '投',
        isUnique: true,
        speedKmh: 134,
        control: 42,
        staminaStat: 42,
        breakingBalls: [{ name: 'スライダー', lv: 1 }],
        status: STATUS_DEFAULT,
        abilities: [],
      }
    : {
        id: 'hero',
        name: name || '主人公',
        pos,
        isUnique: true,
        trajectory: 2,
        meet: 40,
        power: 42,
        speed: 44,
        arm: 42,
        defense: 42,
        errorAvoid: 40,
        status: STATUS_DEFAULT,
        abilities: [],
      };

  return [{ ...hero, ...talent, ...hands }, ...createUniqueMembers(hero.name)];
}

const FIELD_POSITIONS = ['投', '捕', '一', '二', '三', '遊', '外', '外', '外'];
const OUTFIELD = ['左', '中', '右'];

// まだ誰も守っていない守備位置。補充兵は、ここから順に入る
function missingPositions(team) {
  return team.reduce((open, { pos }) => {
    const i = open.indexOf(OUTFIELD.includes(pos) ? '外' : pos);
    return i < 0 ? open : open.filter((_, index) => index !== i);
  }, FIELD_POSITIONS);
}

export function ensureNineMembers(state) {
  state.team = Array.isArray(state.team) ? state.team : [];
  let idx = 1;
  while (state.team.length < 9) {
    const [pos] = missingPositions(state.team);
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

// state.passage は、これから見せる船の差し込み（js/voyage.js）。画面が takePassage で1回だけ受け取り、セーブには残さない
export function selectFront(state, frontId) {
  state.passage = 'out';
  if (frontId === CLINIC) return arriveClinic(state).clinic && isDollsDue(state) ? openEvent(state, DOLLS) : state;
  hideClinic(state);
  noteDeparture(state, frontId);
  state.front = frontId;
  state.tourWeeksLeft = TOUR_WEEKS;
  state.hasRested = false;
  state.den = null; // 賭場で遊べる回数は、派遣のたびに戻る
  state.lizard = null; // 闇競蜥蜴の番組も、派遣のたびに替わる
  state.visitedFronts = Array.isArray(state.visitedFronts) ? state.visitedFronts : [];
  if (!state.visitedFronts.includes(frontId)) state.visitedFronts.push(frontId);
  const curseNote = frontId === 'curse' ? landTools(state) : null;
  state.screen = 'base';
  state.message =
    frontId === 'curse'
      ? `鬼哭島に上陸した。${curseNote ?? '爆撃は来ないが油断するな！'}`
      : `戦線へ到着。${TOUR_WEEKS}週間の任務を生き残れ！`;
  if (isIslandDue(state)) return openEvent(state, ISLAND);
  return isTwinDue(state) ? openEvent(state, TAG_TWIN) : state;
}

export function doEarlyReturn(state) {
  state.screen = 'ending';
  state.message = `第${state.week}週で無事帰還した！（途中帰還クリア）`;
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
        state.message = `${pitchName(bName)} はもう最大レベルだ！`;
        return state;
      }
      state.points -= cost;
      found.lv += 1;
      state.message = `${pitchName(bName)} が Lv${found.lv} に上がった！`;
    } else if (SPECIAL_BALLS.includes(bName)) {
      state.message = `${pitchName(bName)} は、だれかに教わらないと覚えられない。`;
      return state;
    } else {
      state.points -= cost;
      hero.breakingBalls.push({ name: bName, lv: 1 });
      state.message = `新変化球「${pitchName(bName)}」を覚えた！`;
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
    control: '制球',
    staminaStat: '持久力',
    meet: '巧打',
    power: '長打力',
    speed: '走力',
    arm: '肩力',
    defense: '守備',
    errorAvoid: '捕球',
  };
  state.message = `${hero.name} の${labels[statKey] || statKey}が +2 上がった！（${toRank(hero[statKey])}）`;
  return state;
}

// 「不死身」の隊員は負傷しにくい
const injuryRate = ({ abilities }) => (abilities ?? []).reduce((rate, ability) => rate * (ability?.warEffect?.injuryRateMul ?? 1), 1);

const UNTRAINED_PITCHER = 30; // 制球か持久力の数字がない投手の、始まりの値

export function doMission(state, riskId, rng = Math.random) {
  const m = MISSIONS[riskId] || MISSIONS.normal;
  const isCurse = state.front === 'curse';
  const before = { ...state };
  const isSuccess = rng() < successRate(state, m.id);
  state.medalCounts = countMission(state, isSuccess);
  const hasMap = mapRate(state) > 0;
  state.gear = withoutMap(startGearWeek(state.gear));

  const nextFood = state.food + m.food;
  const starved = nextFood < 0;
  if (starved) state.stamina = clamp(state.stamina - 10, 0, 100);
  state.food = clamp(nextFood, 0, 100);

  const toll = missionToll(withAbilities(state, m), isSuccess, rng);
  state.stamina = clamp(state.stamina + toll.stamina, 0, 100);
  const guard = toll.luck < 0 ? guardLuck(state, rng) : null;
  state.luck = clamp((state.luck ?? 0) + (guard ? 0 : toll.luck), 0, FULL_LUCK);
  const spill = toll.luck < 0 && !guard ? spillLuck(state, rng) : null;

  const cook = isSuccess ? teamKeeper(state, 'successFood') : null;
  const foraged = isSuccess ? forage(state, rng) : null;
  const foodEarned = isSuccess ? randInt(rng, m.foodGain[0], m.foodGain[1]) + (cook?.value ?? 0) + (foraged?.food ?? 0) : 0;
  const pyoEarned = isSuccess ? randInt(rng, m.pyoGain[0], m.pyoGain[1]) : 0;
  const moraleEarned = isSuccess ? randInt(rng, m.moraleGain[0], m.moraleGain[1]) : m.failMorale;
  const moraleChange = moraleEarned + abilityMorale(state, isSuccess) + (foraged?.morale ?? 0);
  const basePts =
    riskId === 'danger' ? randInt(rng, 9, 15) : riskId === 'normal' ? randInt(rng, 5, 10) : randInt(rng, 3, 6);
  const fullPts = isCurse ? basePts + 4 : basePts;
  const ptsEarned = isSuccess ? fullPts : Math.round(fullPts / 2);

  state.food = clamp(state.food + foodEarned, 0, 100);
  Object.assign(state, missionPay(state, pyoEarned));
  state.morale = clamp(state.morale + moraleChange, 0, 100);
  state.points = (state.points ?? 0) + ptsEarned;

  const logs = [`${isCurse ? '鬼哭島での' : ''}任務（${m.label}）${isSuccess ? 'に成功した！' : 'に失敗した……。'}`, ...abilityNotes(state, isSuccess), foraged?.note, cook && `「${cook.name}」で食糧 +${cook.value}`, guardNote(guard)].filter(Boolean);
  if (spill) logs.push(spill);
  if (foraged?.itemId) addItem(state, foraged.itemId);
  if (hasMap) logs.push('「古びた地図」を頼りに、進んだ。');
  if (starved) logs.push('食糧不足で体力を余分に削られた…');

  let gainedAbility = null;
  let troubleMember = null;
  if (Array.isArray(state.team) && state.team.length > 0) {
    const member = state.team[randInt(rng, 0, state.team.length - 1)];

    if (rng() < m.statGainChance) {
      if (member.pos === '投') {
        member.speedKmh = clamp((member.speedKmh || 132) + 1, 120, 165);
        const isGrown = member.id !== 'hero' && state.team[0].pos !== '投'; // 主人公が野手なら、仲間の投手（控えも）は制球と持久力も育つ
        if (isGrown) for (const key of ['control', 'staminaStat']) member[key] = clamp((member[key] ?? UNTRAINED_PITCHER) + randInt(rng, 1, 2), 1, 100);
        logs.push(`${member.name} の球速が +1km/h${isGrown ? '、制球と持久力も少し' : ''} 上がった！`);
      } else {
        const up = randInt(rng, 1, 2);
        member.power = clamp((member.power || 40) + up, 1, 100);
        logs.push(`${member.name} の長打力が +${up} 上がった！`);
      }
    }

    const rTrouble = rng();
    const injuryChance = m.injuryChance * injuryRate(member);
    if (isTough(member)) {
      // ケガも病気もしない
    } else if (rTrouble < injuryChance) {
      member.status = STATUS_INJURED;
      troubleMember = { name: member.name, status: STATUS_INJURED };
      logs.push(`${member.name} が負傷した…`);
    } else if (rTrouble < injuryChance + m.sickChance && member.id !== 'hero' && !isCovered(state, 'oil_coat')) { // 主人公の病気は、週の終わりに決める（passWeek）
      member.status = illnessName(state.front, rng);
      troubleMember = { name: member.name, status: member.status };
      logs.push(`${member.name} が${member.status}にかかった…`);
    }

    if (rng() < m.abilityChance) {
      const ability = rollMissionAbility(member, rng);
      if (ability && addAbility(member, ability.id)) {
        gainedAbility = { name: member.name, ability };
        logs.push(`${member.name} が特殊能力「${ability.name}」${ability.type === 'red' ? 'になった…' : 'を取得！'}`);
      }
    }
  }

  const rare = !gainedAbility && rollRareAbility(state, rng);
  if (rare && addAbility(rare.member, rare.ability.id)) {
    gainedAbility = { name: rare.member.name, ability: rare.ability };
    logs.push(`${rare.member.name} が特殊能力「${rare.ability.name}」を取得！`);
  }

  const found = searchTool(state, rng);
  if (found) logs.push(found);
  const ration = isSuccess && findRation(state, m.id, rng);
  if (ration) logs.push(ration);

  state.lastMission = {
    riskId: m.id,
    label: m.label,
    isFailed: !isSuccess,
    logs,
    gainedAbility,
    troubleMember,
    pyo: pyoEarned,
  };

  return passWeek(state, rng, before, [`経験点 +${ptsEarned}`]);
}

// 拠点で休み、1週を使って体力を戻し、隊員のケガと病気を治す。爆撃は来ることがある。1回の派遣で1度だけ（canRest）
export function doRest(state, rng = Math.random) {
  const { label, food, morale } = ACTIONS.rest;
  const before = { ...state };
  state.gear = startGearWeek(state.gear);
  state.stamina = clamp(state.stamina + restGain(state), 0, 100);
  state.hasRested = true;
  state.food = clamp(state.food + food, 0, 100);
  const song = teamKeeper(state, 'restMorale');
  state.morale = clamp(state.morale + morale + (song?.value ?? 0), 0, 100);
  const healed = (state.team ?? []).filter(isUnwell);
  for (const member of healed) member.status = STATUS_DEFAULT;
  state.lastMission = {
    riskId: 'rest',
    label,
    logs: [before.food > 0 ? '一週間、ゆっくり休んだ。' : '腹が減って、あまり休めなかった……。', ...(song ? [`「${song.name}」で士気上昇！`] : []), ...healed.map(({ name }) => `${name} が元気になった！`)],
    gainedAbility: null,
    troubleMember: null,
  };
  return passWeek(state, rng, before);
}

// 主人公が病気になる。害は、次の週から毎週続く
function catchIllness(state, illness) {
  const hero = state.team.find(({ id }) => id === 'hero');
  state.team = state.team.map((member) => (member === hero ? { ...hero, status: illness } : member));
  const { logs, troubleMember } = state.lastMission;
  state.lastMission = { ...state.lastMission, logs: [...logs, `${hero.name} が${illness}にかかった……。`], troubleMember: troubleMember ?? { name: hero.name, status: illness } };
}

// 任務や休養のあと、1週進める。体力が尽きたか、爆撃が来たかを決める。before は週の始めの数字で、増えた分と減った分を記録に出す
function passWeek(state, rng, before, gains = []) {
  state.week += 1;
  const { stamina, morale, food, notes } = passHardWeek(state);
  state.food = food;
  state.stamina = stamina;
  state.morale = morale;
  const illWeek = passIllWeek(state, rng);
  Object.assign(state, illWeek.changes);
  const caught = state.lastMission.riskId === 'rest' || isCovered(state, 'oil_coat') ? null : rollHeroIllness(state, rng);
  if (caught) catchIllness(state, caught);
  const [headline, ...rest] = state.lastMission.logs;
  const summary = [...gains, changeLine(before, state)].filter(Boolean).join('／');
  state.lastMission = { ...state.lastMission, logs: [headline, summary, ...notes, illWeek.note, ...rest].filter(Boolean) };
  state.tourWeeksLeft = Math.max(0, (state.tourWeeksLeft ?? TOUR_WEEKS) - 1);

  if (state.stamina <= 0) {
    state.screen = 'gameover';
    state.message = gameoverMessage(state, 'stamina');
    return state;
  }

  if (state.front !== 'curse' && !isRaidDue(state)) { // 大空襲の週は、そちらだけにする
    const bombChance = Math.max(0.06, 0.25 - (state.luck || 0) * 0.02);
    if (rng() < bombChance) {
      state.bombSafeIndex = randInt(rng, 0, 3);
      state.screen = 'bomb';
      state.message = '敵の爆撃機だ！どの防空壕に隠れる？';
      return state;
    }
  }

  state.message = state.lastMission.logs[0];
  state.screen = 'mission_result';
  return state;
}

// 爆弾が当たる確率。ツキの星が多いほど下がる。avoid は能力でよけやすくなる分（神速は+、失投癖は-）
export function bombHitRate(luck, avoid = 0) {
  const share = clamp(luck ?? 0, 0, FULL_LUCK) / FULL_LUCK;
  const rate = BOMB.hitAtNoLuck + (BOMB.hitAtFullLuck - BOMB.hitAtNoLuck) * share;
  return clamp(rate - avoid, BOMB.hitAtFullLuck, 1);
}

// 直撃のあとの体力。15未満なら即死、15以上なら少なくとも1は残る。千人針は、減る量を半分にする（即死は防げない）
const staminaAfterBomb = (stamina, isStitched) => (stamina < BOMB.deadlyBelow ? 0 : Math.max(1, stamina - BOMB.damage * (isStitched ? STITCHED_DAMAGE_RATE : 1)));

// 九死一生。即死する直撃を、1プレイに1回だけ耐える
const canEndureBomb = (state) =>
  state.stamina < BOMB.deadlyBelow && heroWarEffect(state).surviveInstantDeathOnce && !state.eventFlags?.hasEnduredBomb;

// 爆弾が落ちる壕。当たらないときは、隠れていない3つのどれかに落ちる
function pickBombTarget(state, choice, rng) {
  if (rng() < bombHitRate(state.luck, heroWarEffect(state).bombAvoidAdd + toolWarBonus(state, 'bombAvoid') + medalWarBonus(state, 'bombAvoid'))) return choice;
  return (choice + randInt(rng, 1, 3)) % 4;
}

// 隠れる防空壕を選ぶ。どこに落ちるかをここで決めて残し、開き直しても変わらないようにする
export function chooseShelter(state, choice, rng = Math.random, now = Date.now()) {
  state.bomb = { choice, hit: pickBombTarget(state, choice, rng), at: now };
  state.screen = 'bomb_fall';
  state.message = '当たるなよ…！';
  return state;
}

const WAVE_NAMES = ['第一波', '第二波'];

// 大空襲。ふつうの爆撃が RAID.waves 回続く。state.raid に、いま何波目かと、よけた回数を残す
export function startRaid(state) {
  state.raid = { wave: 0, dodged: 0 };
  state.lastMission = { riskId: 'bomb', label: '大空襲', logs: [], gainedAbility: null };
  state.screen = 'bomb';
  state.message = '大空襲だ！第一波が来る！どの防空壕に隠れる？';
  return state;
}

// 1波が終わった。次の波へ進むか、最後なら結果をまとめる。resolveBomb は新しい記録を先頭に足すので、起きた順に並べ直す
function passWave(state, isDodged) {
  const { wave } = state.raid;
  const dodged = state.raid.dodged + (isDodged ? 1 : 0);
  if (isDodged) state.points = (state.points ?? 0) + RAID.points;
  if (wave + 1 < RAID.waves) {
    state.raid = { wave: wave + 1, dodged };
    state.screen = 'bomb';
    state.message = `${isDodged ? 'かわした！' : '直撃を受けた…！'}だが${WAVE_NAMES[wave + 1]}が来る！次はどこに隠れる？`;
    return state;
  }
  const waves = [...state.lastMission.logs].reverse().map((log, i) => `${WAVE_NAMES[i]}：${log}`);
  const gain = dodged > 0 ? [`経験点 +${dodged * RAID.points}`] : [];
  state.lastMission = { ...state.lastMission, logs: ['大空襲を生きのびた！', ...waves, ...gain] };
  state.raid = null;
  state.eventCounts = finishRaid(state.eventCounts);
  state.message = '長い一日が、終わった……。';
  state.screen = 'mission_result';
  return state;
}

export function resolveBomb(state, choiceIndex, rng = Math.random) {
  const hitIndex = state.bomb?.hit ?? pickBombTarget(state, choiceIndex, rng);
  const isHit = choiceIndex === hitIndex;
  state.medalCounts = countDodge(state, isHit);
  state.bomb = null;
  if (isHit) {
    const isEndured = canEndureBomb(state);
    const staminaBefore = state.stamina;
    const isStitched = isCovered(state, 'thousand_stitches');
    state.stamina = isEndured ? 1 : staminaAfterBomb(staminaBefore, isStitched);
    if (isEndured) state.eventFlags = { ...state.eventFlags, hasEnduredBomb: true };
    const isUnlucky = rng() < BOMB.luckLossChance;
    const keeper = isUnlucky && state.luck > 0 ? luckKeeper(state) ?? guardLuck(state, rng) : null;
    const hasLostLuck = isUnlucky && !keeper;
    if (hasLostLuck) state.luck = clamp((state.luck ?? 0) - BOMB.luckLoss, 0, FULL_LUCK);
    const spill = hasLostLuck ? spillLuck(state, rng) : null;
    const damage = isEndured ? '「九死一生」で、体力1で耐えた' : `体力 -${staminaBefore - state.stamina}`;
    state.lastMission = {
      riskId: 'bomb',
      label: '爆撃',
      logs: [`爆撃が直撃した！${damage}${hasLostLuck ? `／ツキ -${BOMB.luckLoss}` : ''}${spill ? `／${spill}` : ''}${keeper ? `／「${keeper}」でツキを守った` : ''}${isStitched && !isEndured && state.stamina > 0 ? '／「千人針」が傷を防いだ' : ''}`, ...(state.lastMission?.logs || [])],
      gainedAbility: state.lastMission?.gainedAbility || null,
      pyo: state.lastMission?.pyo,
    };
    state.message = isEndured ? '「九死一生」で踏みとどまった！' : '直撃を受けた…大ダメージだ！';
  } else {
    state.luck = clamp((state.luck ?? 0) + (rng() < 0.35 ? 1 : 0), 0, FULL_LUCK);
    state.lastMission = {
      riskId: 'bomb',
      label: '爆撃回避',
      logs: ['間一髪で爆撃を回避した！', ...(state.lastMission?.logs || [])],
      gainedAbility: state.lastMission?.gainedAbility || null,
      pyo: state.lastMission?.pyo,
    };
    state.message = 'なんとか爆撃をかわした！';
  }

  if (state.stamina <= 0) {
    state.screen = 'gameover';
    state.message = gameoverMessage(state, 'bomb');
    return state;
  }

  if (state.raid) return passWave(state, !isHit);

  state.screen = 'mission_result';
  return state;
}

export function closeMissionResult(state, rng = Math.random) {
  const isOver = state.week > TOTAL_WEEKS;
  const eventId = dueEvent(state, isOver ? () => 1 : rng); // 200週を終えたら、最後の点呼だけを起こす
  if (isOver && eventId !== ROLLCALL) return isLastNightDue(state) ? openEvent(state, LAST_NIGHT, rng) : openEnding(state);

  if (eventId) return openEvent(state, eventId, rng);
  if (isRaidDue(state)) return startRaid(state);

  if (scheduledMatchOf(state)) {
    ensureNineMembers(state);
    state.screen = 'match_intro';
    state.message = extraMatchOf(state) ? `第${state.week}週：${extraMatchOf(state).title}だ！` : `第${state.week}週：方面軍司令官・御前試合だ！`;
    return state;
  }

  if ((state.tourWeeksLeft ?? 0) <= 0) {
    if (rng() < 0.15) {
      state.tourWeeksLeft = 2;
      state.screen = 'base';
      state.passage = 'stranded';
      state.message = '迎えの船が来ない！ あと2週、持ちこたえろ！';
      return state;
    }
    const guard = guardLuck(state, rng);
    Object.assign(state, returnHome(state, Boolean(guard)));
    const spill = guard ? null : spillLuck(state, rng);
    const pay = state.pyoPending ?? 0;
    Object.assign(state, settlePay(state), { exchange: null }); // 交換所の品も、帰るたびに入れ替わる
    state.passage = 'home';
    if (Array.isArray(state.team)) {
      state.team.forEach((m) => {
        if (isUnwell(m) && rng() < 0.6) {
          m.status = STATUS_DEFAULT;
        }
      });
    }
    const homeMorale = medalWarBonus(state, 'homeMorale'); // 絢爛部隊賞
    const unlockedNow = isIslandNews(state);
    if (unlockedNow) state.eventFlags = { ...state.eventFlags, hasSeenIsland: true };
    const island = noteIsland(state);
    const hasClinic = rollClinic(state, rng);
    state.screen = 'command';
    state.message = hasClinic ? `司令本部に帰還！ 霧の向こうに「軍医の孤島」が現れた！${island}` : unlockedNow
      ? '司令本部に帰還！ 地図の右に「鬼哭島」が現れた！'
      : `司令本部に帰還した。体力 +${homeStamina(state)}／${homeMorale ? `士気 +${homeMorale}／` : ''}${pay ? `ピョー +${pay}／` : ''}${guardNote(guard) ?? `ツキ ${RETURN_HOME.luck}。`}${spill ?? ''}${island}次の戦線を選べ！`;
    if (rng() < COMFORT_CHANCE && receive(state, 'comfort_bag')) state.message = `${state.message}「慰問袋」も届いた！`;
    if (dueMedal(state)) return openEvent(state, AWARD, rng); // その回は、お茶の代わりになる
    if (isPyoGuideDue(state)) return openEvent(state, PYO_GUIDE, rng); // 勲章授与と重なったら、次の帰還に回る
    if (isOmenTeaDue(state)) return openEvent(state, OMEN_TEA, rng); // 「お茶を一杯」の代わりに、必ず起きる
    return isTeaDue(state, rng) ? openEvent(state, TEA, rng) : state;
  }

  state.screen = 'base';
  state.message = `派遣、残${state.tourWeeksLeft}週。${illnessExtra(state) ?? '次の任務を選べ。'}`;
  return state;
}

// 入隊届を出したら、平田と出会う話から始める
export const startStory = (state) => openEvent(state, INTRO);

// 出会いの話が終わったら、最初の戦線を選ぶ
function chooseFirstFront(state) {
  const [{ name, pos }] = state.team;
  state.screen = 'command';
  state.passage = 'out'; // 補給基地から、司令本部へ渡る
  state.message = `${name}（${pos}）、入隊完了！派遣先を選べ！`;
  return state;
}

// 司令本部での話が終わったら、次の戦線を選ぶ。帰還の知らせ（state.message）は、そのまま残す
function backToHome(state) {
  state.screen = 'command';
  return state;
}

// 授かった勲章の勲記を見せる。勲章は、もう会話の終わりで受け取っている
function showCitation(state, medalId) {
  state.citation = medalId;
  state.screen = 'medal';
  return state;
}

// 勲記を閉じる。金糸勲章のあとは終幕へ、ほかは次の戦線を選ぶ地図へ進む
export function closeCitation(state, rng = Math.random) {
  const isGold = state.citation === GOLD_MEDAL;
  state.citation = null;
  return isGold ? closeMissionResult(state, rng) : backToHome(state);
}

// 棚の画面へ戻る。main.js が、九つ目の棚を選んだ所から見せる
function backToShelf(state) {
  state.screen = 'shelf';
  return state;
}

// 二枚目の札の話のあと。そのまま島の拠点に戻るときだけ、先に棚を見せる
const showNinthShelf = (state) => (state.screen === 'base' && state.passage !== 'stranded' && isAtShelf(state) ? backToShelf(state) : state);

// 賭場に入る。招かれない客がいるときだけ、先に会話を見せる
export const enterDen = (state) => (canEnterDen(state) && isGuestDue(state) ? openEvent(state, DEEP_GUEST) : openDen(state));

// 出来事を1ページ進める。終わったら、任務の結果を閉じたあとの続きへ戻る
export function nextEventPage(state, rng = Math.random) {
  const { id, step, answer } = state.event;
  if (!advanceEvent(state)) return state;
  if (isLastTale(id)) return closeLastTale(state, id, answer);
  if (id === AWARD) return showCitation(state, AWARDS[step]);
  if (id === ROLLCALL) return showCitation(state, GOLD_MEDAL);
  if (id === DOLLS) return openClinic(state); // 週は進んでいないので、任務のあとの続きへは戻らない
  if (id === PYO_GUIDE) {
    state.message = `${state.message}『交』で、ピョーを品物に換えられる。`; // 帰還の知らせは残す
    return backToHome(state);
  }
  if (id === TEA || id === OMEN_TEA) return backToHome(state); // もう帰還は済んでいるので、同じ
  if (id === DEEP_GUEST) return openDen(state); // 話のあと、いつもの賭場へ進む
  if (id === TAG_SEAT) return backToShelf(state); // 週は進んでいないので、任務のあとの続きへは戻らない
  if (id === TAG_TWIN) return showNinthShelf(closeMissionResult(state, rng));
  return id === INTRO ? chooseFirstFront(state) : closeMissionResult(state, rng);
}

// 会話を飛ばす。もらえるものは出来事ごとに違うので、そのページは見せる。始まりの話だけは、すぐに最初の戦線を選ぶ
export function skipTalk(state) {
  if (!canSkipEvent(state)) return state;
  skipToReward(state);
  return state.event.id === INTRO ? nextEventPage(state) : state;
}
