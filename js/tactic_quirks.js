// 手札や布陣を乱す能力。命令違反・独断専行（別の作戦を使う）、誤認報告（見える布陣が嘘）、暗号漏洩（レベルが下がる）、一六勝負（1か6）
import { abilitiesOf } from './match_abilities.js';
import { hasSuppressRed } from './matchup.js';
import { isLeftBatter } from './player_forms.js';
import { enemyPitcherOf } from './rivals.js';
import { BUNTS, shiftName } from './shift.js';
import { isSmallBall } from './small_ball.js';

const DISOBEY_CHANCE = 0.15;
const FALSE_REPORT_CHANCE = 0.15;
const LEAK = { chance: 0.15, levelDown: 2 };
const ONE_SIX = { chance: 0.3, good: 6, bad: 1 }; // chance は「6」が出る割合
const FALSE_SHIFTS = ['normal', 'pull', 'deep', 'shallow', 'third', 'first']; // どの場面でも、ありえそうに見える布陣
const isPlain = (tacticId) => !isSmallBall(tacticId) && !(tacticId in BUNTS); // 奪塁・走打・軽打は、進み方が違うので外す

// その条件の能力。弱点を抑えている間は、弱点のほうは働かない
const quirkOf = (m, member, trigger) => abilitiesOf(member)
  .find((ability) => ability.trigger === trigger && !(ability.type === 'red' && hasSuppressRed(m)));

// 実際に使う作戦と、知らせる紙（従ったときは null）。打席ごとに決めてある乱数を使うので、選び直しても結果は変わらない。
// 「独断専行」のときは、力を上乗せする作戦を boldId で返す
export function obeyOrder(m, batter, tacticId) {
  const obeyed = { tacticId, notice: null, boldId: null };
  if (m?.half !== 'top' || !isPlain(tacticId)) return obeyed;
  const quirk = quirkOf(m, batter, 'disobey');
  const roll = m.pitchRoll?.[1] ?? 1;
  const others = (m.tactics ?? []).filter(({ id }) => id !== tacticId && isPlain(id));
  if (!quirk || roll >= DISOBEY_CHANCE || others.length === 0) return obeyed;
  const { id, name } = others[Math.floor((roll / DISOBEY_CHANCE) * others.length)];
  const notice = { title: `${quirk.name}！`, detail: `${batter.name}は${name}`, text: `「${quirk.name}」${batter.name}は、勝手に${name}！` };
  return { tacticId: id, notice, boldId: quirk.boldBonus ? id : null };
}

// 打席の前に、嘘の布陣と、作戦が漏れるかを決める。持つ人がいないときは、乱数を使わない
export function rollQuirks(m, member, random = Math.random) {
  const happens = (trigger, chance) => Boolean(quirkOf(m, member, trigger)) && random() < chance;
  const isFooled = m.half === 'top' && happens('false_report', FALSE_REPORT_CHANCE);
  const lies = FALSE_SHIFTS.filter((id) => id !== m.enemyShift);
  return {
    seenShift: isFooled ? lies[Math.floor(random() * lies.length)] : null,
    isLeaked: happens('code_leak', LEAK.chance),
  };
}

// 画面に見えている、相手の布陣
export const seenShift = (m) => m.quirks?.seenShift ?? m.enemyShift ?? 'normal';

const noticeOf = (name, detail, text) => ({ title: `${name}！`, detail, text: `「${name}」${text}`, isShown: false });

// 選んだ作戦に、漏洩と独断専行を効かせる。{ tactic, meet, power, notices（打席のあとに出す紙） }
export function applyQuirks(m, member, tactic) {
  const { seenShift: lie = null, isLeaked = false } = m.quirks ?? {};
  const { meet = 0, power = 0 } = (m.boldId === tactic.id && quirkOf(m, member, 'disobey')?.boldBonus) || {};
  const lv = isLeaked ? Math.max(1, tactic.lv - LEAK.levelDown) : tactic.lv;
  const truth = lie && shiftName(m.enemyShift ?? 'normal', isLeftBatter(member, enemyPitcherOf(m)));
  return {
    tactic: { ...tactic, lv }, meet, power,
    notices: [
      isLeaked && noticeOf(quirkOf(m, member, 'code_leak')?.name ?? '暗号漏洩', `レベルは${lv}に`, `${tactic.name}が筒抜けで、Lv.${lv}に下がった！`),
      lie && noticeOf(quirkOf(m, member, 'false_report')?.name ?? '誤認報告', `本当は${truth}`, `本当は「${truth}」だった！`),
    ].filter(Boolean),
  };
}

// 「一六勝負」の隊員の番は、引いた札のレベルが1か6だけになる
export const gambleCards = (cards, m, member, random = Math.random) => (quirkOf(m, member, 'one_six')
  ? cards.map((card) => ({ ...card, lv: random() < ONE_SIX.chance ? ONE_SIX.good : ONE_SIX.bad })) : cards);
