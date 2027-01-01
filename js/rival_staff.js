// 物語の6試合の、相手の采配（継投・伝令・宿敵の固有戦術・奪塁と走打）。数字はすべてここで調整する。
// 対戦（versus.js）の相手は、ほかの人の部隊なので使わない
import { enterFoeMound, isFoeWarm, startFoeWarm } from './bullpen.js';
import { awakenRival } from './rival_legends.js';
import { enemyBatterOf, enemyPitcherOf, rivalTeam } from './rivals.js';
import { isTacticUsable } from './small_ball.js';

const FULL_STAMINA = 100;
// 継投。体力が tired 以下になるか、走者を得点圏に置いて pinch 以下なら代える
const RELIEF = { inning: 6, tired: 20, pinch: 45 };
const DENREI = { count: 2, inning: 7, gap: 2, chance: 0.4, effect: { meet: 10, power: 10, control: 10 }, duration: 2 };
const UNIQUE = { inning: 6, chance: 0.6, effect: { meet: 14, power: 14, control: 12 }, duration: 2 };
// 走者が走る割合。legs は部隊ごと（rivals.js）。俊足の走者は swift 倍になる。hitAndRun は、そのうち走打にする割合
const RUN = { swift: 2, max: 0.5, hitAndRun: 0.3, sign: 0.8, fakeSign: 0.06, speed: 52 };
// 刺しやすさ。捕手の肩力が average より1高いごとに rate。外角攻めは、捕手が投げやすい
const GUARD = { average: 50, rate: 0.006, min: -0.15, max: 0.35, outside: 0.15 };

export const createRivalStaff = () => ({ enemyRelief: false, enemyDenrei: DENREI.count, enemyUnique: [], notices: [], staffKey: '' });

const isStory = ({ isGuest }) => !isGuest;
const isScoring = ({ runners }) => runners.includes('2') || runners.includes('3') || runners === '満塁';
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// 画面の中央の紙と、下の欄に出す知らせ
const withNotice = (m, notice) => { m.notices = [...(m.notices ?? []), { ...notice, isShown: false }]; };
const addBuff = (m, { effect, duration }, label) => {
  m.activeBuffs = [...(m.activeBuffs ?? []), { target: 'enemy', effect, duration, label }];
};

function changePitcher(m) {
  const tired = m.stamina.enemy;
  const isTime = m.inningNum >= RELIEF.inning && (tired <= RELIEF.tired || (isScoring(m) && tired <= RELIEF.pinch && isFoeWarm(m)));
  if (m.half !== 'top' || m.enemyRelief || !isTime || !rivalTeam(m.enemyTeam).reliever) return false;
  const before = enemyPitcherOf(m).name;
  m.enemyRelief = true;
  m.stamina = { ...m.stamina, enemy: FULL_STAMINA };
  m.pitchCount = { ...m.pitchCount, enemy: 0 };
  const { name } = enemyPitcherOf(m);
  enterFoeMound(m, { name });
  withNotice(m, { title: '敵 継投', detail: `${before}から${name}へ`, text: `敵軍は${before}を下げ、${name}がマウンドへ。` });
  return true;
}

// 宿敵が打席に立つか、マウンドにいるとき。1人につき1試合に1回
function useUnique(m, random) {
  const rival = m.half === 'top' ? enemyPitcherOf(m) : enemyBatterOf(m);
  const move = rival.rival?.move;
  const isTime = m.inningNum >= UNIQUE.inning && (m.half === 'top' ? isScoring(m) : true);
  if (!move || !isTime || m.enemyUnique.includes(rival.name) || random() >= UNIQUE.chance) return false;
  m.enemyUnique = [...m.enemyUnique, rival.name];
  addBuff(m, UNIQUE, `${rival.name}の固有戦術`);
  withNotice(m, { title: move.name, gloss: '敵の固有戦術', detail: rival.name, text: `${rival.name}「${move.line}」` });
  return true;
}

function sendDenrei(m, random) {
  const isClose = Math.abs(m.score.team - m.score.enemy) <= DENREI.gap;
  if (m.enemyDenrei <= 0 || m.inningNum < DENREI.inning || !isClose || !isScoring(m) || random() >= DENREI.chance) return;
  m.enemyDenrei -= 1;
  addBuff(m, DENREI, '敵の伝令');
  withNotice(m, { title: '敵 伝令', detail: m.half === 'top' ? '守りを固める' : '攻めに出る', text: `敵軍に伝令が走った。${m.half === 'top' ? '守りが固くなる！' : '打線が勢いづく！'}` });
}

// 打席の前の采配。1打席に1回だけ動く。伝令と固有戦術は、指示を出せる打席でだけ使い、こちらも手を返せるようにする
export function manageRival(m, isWatched, random = Math.random) {
  if (!isStory(m) || !m.staffKey && m.staffKey !== '') return; // 前のセーブの試合は、そのまま続ける
  const key = `${m.inningNum}${m.half}${m.batterIndex + m.enemyBatterIndex}`;
  if (m.staffKey === key) return;
  m.staffKey = key;
  if (changePitcher(m)) return;
  const { reliever } = rivalTeam(m.enemyTeam);
  if (startFoeWarm(m, reliever, isScoring(m))) withNotice(m, { title: '敵 肩慣ラシ', detail: reliever.name, text: '敵の控え投手が、肩を作り始めた。仕上がる前に攻めろ！' });
  if (!isWatched) return;
  const legend = awakenRival(m, m.half === 'top' ? enemyPitcherOf(m) : enemyBatterOf(m));
  if (legend) withNotice(m, legend);
  if (!useUnique(m, random)) sendDenrei(m, random);
}

// 走者が先に走るねらい。次の塁へ行ける、いちばん前の走者で決める
export function pickRunPlan(m, bases, random = Math.random) {
  const { legs = 0 } = rivalTeam(m.enemyTeam);
  if (!isStory(m) || !isTacticUsable('steal', { bases, outs: m.outs })) return null;
  const runner = playerNamed(m, bases[1] && !bases[2] ? bases[1] : bases[0]);
  const isRunning = random() < Math.min(RUN.max, legs * (runner?.speed > 0 ? RUN.swift : 1));
  const hasRunSign = random() < (isRunning ? RUN.sign : RUN.fakeSign);
  if (!isRunning) return hasRunSign ? { tacticId: null, side: null, hasSign: false, hasRunSign } : null;
  return { tacticId: random() < RUN.hitAndRun ? 'hit_and_run' : 'steal', side: null, hasSign: false, hasRunSign };
}

const playerNamed = (m, name) => rivalTeam(m.enemyTeam).players.find((player) => player.name === name);
export const runSpeedOf = (m, name) => RUN.speed + (playerNamed(m, name)?.speed ?? 0);

// 自軍の捕手が、走者を刺す力
export const stealGuard = (catcher, tacticId) =>
  clamp(((catcher?.arm ?? GUARD.average) - GUARD.average) * GUARD.rate, GUARD.min, GUARD.max) + (tacticId === 'outside' ? GUARD.outside : 0);

// 打席が続く奪塁は、打席の映像がないので、紙で知らせる
export function reportSteal(m, { actor, isGood }, catcherName) {
  withNotice(m, isGood
    ? { title: '奪塁', gloss: '盗塁', detail: `${actor}が次の塁へ`, text: '' }
    : { title: '奪塁阻止', gloss: '盗塁刺', detail: `${catcherName ?? '捕手'}が刺した`, text: '' });
}

export const noticeText = ({ notices = [] }) => notices.map(({ text }) => text).join('');
export function takeNotices(m) {
  const fresh = (m?.notices ?? []).filter(({ isShown }) => !isShown);
  if (fresh.length) m.notices = m.notices.map((notice) => ({ ...notice, isShown: true }));
  return fresh;
}
