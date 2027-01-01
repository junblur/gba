// 隊員ごとの固有の技。操作している隊員（攻撃中は打者、守備中は投手）が、1人につき1試合に1回だけ使える。
// 特殊能力とは別で、はじめから全員が持つ。数字はすべてここで調整する
import { MAX_TACTIC_LEVEL } from './tactics.js';

const PITCHING_TURNS = 3; // 投手の技が効く人数
const MIN_RATE = 0.01; // 三振・安打・四球の確率は、これより下がらない

// bat は打席、pitch は登板中の効き目（ない側では使えない）。turns は続く打席の数。isShared は、次の打者にも効く技。
// 効き目: meet・power・control＝足す力、strikeout・walk＝確率に足す、contact＝三振のうち安打に変わる割合（三振と四球はなくなる）、
// legHit＝打ち取られた打球が内野安打になる割合、homer・double・score＝割合に掛ける、stopsRun＝奪塁を止める、stopsBunt＝バントを止める
export const MOVES = {
  resolve: {
    name: '一念発起', line: 'ここで決める！',
    bat: { desc: '巧打・長打力+20', effect: { meet: 20, power: 20 } },
    pitch: { desc: '制球+15', effect: { control: 15 } },
  },
  banter: { name: '合ノ手', line: 'もう一丁ッス！', bat: { desc: '自分と次の打者の巧打+12', turns: 2, isShared: true, effect: { meet: 12 } } },
  order: { name: '号令', line: '前へ、進め。', bat: { desc: '打って凡退しても走者が1つ進む。巧打+12', effect: { meet: 12, advances: true } } },
  yield: { name: '一歩譲ル', line: 'お先にどうぞ。', bat: { desc: '四球をとても選びやすい', effect: { walk: 0.16 } } },
  ricebag: { name: '米俵砲', line: 'コメ、三ツ分！', bat: { desc: '長打がとても出やすい。三振は少し増える', effect: { power: 40, homer: 2, double: 2, strikeout: 0.06 } } },
  retort: { name: '口撃', line: 'その球、甘いっすよ！', bat: { desc: '相手投手の制球-10（次の打者にも）', turns: 2, isShared: true, effect: { enemyControl: -10 } } },
  ditching: { name: '不時着', line: '落ちる所は、選べる。', bat: { desc: '三振も四球もせず、必ず前に飛ぶ', effect: { contact: 0.45 } } },
  dash: { name: '脱兎', line: '走るであります！', bat: { desc: '内野ゴロの半分が安打になる', effect: { legHit: 0.2 } } },
  hasty: { name: '早合点', line: 'わかった、右だ！', bat: { desc: '半々で、打力+40か-10', effect: {}, gamble: [{ meet: 40, power: 40 }, { meet: -10, power: -10 }] } },
  absent: { name: '上ノ空', line: 'え、何だって？', bat: { desc: '相手の布陣を通常に戻し、巧打+10', effect: { meet: 10 }, resetsShift: true } },
  yes: { name: '生返事', line: 'はい！ はい！', bat: { desc: '戦術カードを引き直し、全部Lv+1', effect: {}, redraws: true } },
  devotion: {
    name: '捨身', line: 'やります！',
    bat: { desc: '巧打+8', effect: { meet: 8 } },
    pitch: { desc: '制球+8', effect: { control: 8 } },
  },
  reading: { name: '空気読ミ', line: '来ますね、これは。', pitch: { desc: 'バントと奪塁を止め、制球+10', effect: { control: 10, stopsRun: true, stopsBunt: true } } },
  quickdraw: { name: '早抜キ', line: '抜くよ。', pitch: { desc: '三振が大きく増え、四球も少し増える', effect: { strikeout: 0.12, walk: 0.02 } } },
  freeze: { name: '凍結', line: '……動くな。', pitch: { desc: '走者が走れず、長打も出にくい', effect: { homer: 0.5, double: 0.5, score: 0.5, stopsRun: true } } },
};

const OWNERS = {
  hero: 'resolve', hirata: 'banter', kuroda: 'order', saeki: 'yield', gaspar: 'ricebag', unique_shortstop: 'retort', washio: 'ditching', hayase: 'dash',
  akai_1: 'hasty', akai_2: 'absent', akai_3: 'yes', unique_pitcher: 'reading', teim: 'quickdraw', touji: 'freeze',
};
const SIDES = { top: 'bat', bottom: 'pitch' };
const RUNNING = ['steal', 'hit_and_run'];

// 補充兵は、全員が同じ技
export const moveIdOf = (member) => OWNERS[member?.id] ?? 'devotion';

const SCENES = {
  twoOuts: ({ outs }) => outs === 2,
  scoring: ({ runners }) => runners !== 'なし' && runners !== '1塁',
};
// inning は、その回だけ効くもの（円陣。huddle.js）
const isActive = (m, { who, half, isShared, when, inning }, name) => half === m.half && (isShared || who === name) && (!inning || inning === m.inningNum) && (!when || SCENES[when](m));

// 画面の隊員の技。state は ready・active・used・off（いまは使えない）
export function moveOnField(m, member) {
  const id = moveIdOf(member);
  const side = MOVES[id][SIDES[m.half]];
  const running = (m.moves ?? []).find((move) => move.who === member?.name && move.id === id && move.half === m.half);
  const isReady = Boolean(side) && !m.done;
  return {
    id, name: MOVES[id].name, desc: side?.desc ?? '', turns: side ? turnsOf(m.half, side) : 0, isShared: Boolean(side?.isShared), left: running?.left ?? 0,
    state: running ? 'active' : m.uniqueTacticUsed?.[member?.name] ? 'used' : isReady ? 'ready' : 'off',
  };
}

const turnsOf = (half, { turns }) => turns ?? (half === 'bottom' ? PITCHING_TURNS : 1);

// 技を使う。redraw は、戦術カードを引き直す関数（royal_match.js）
export function useMove(m, member, { redraw, random = Math.random } = {}) {
  const { id, state } = moveOnField(m, member);
  if (state !== 'ready') return m;
  const { name, line } = MOVES[id];
  m.uniqueTacticUsed = { ...m.uniqueTacticUsed, [member.name]: true };
  const side = MOVES[id][SIDES[m.half]];
  return startEffect(m, { id, name, line, member, side, turns: turnsOf(m.half, side), gloss: '固有の技' }, { redraw, random });
}

const rolledText = ({ power, control }) => `${power === undefined ? '制球' : '打力'}${(power ?? control) > 0 ? '+' : ''}${power ?? control}`;

// 技か伝令（messengers.js）の効き目を始めて、紙で知らせる。extra は、効いている間の記録に足す印
export function startEffect(m, { id, name, line, member, side, turns, gloss, icon, extra = {} }, { redraw, random = Math.random } = {}) {
  const effect = side.gamble ? side.gamble[random() < 0.5 ? 0 : 1] : side.effect;
  const { when } = side;
  const rolled = side.gamble ? rolledText(effect) : '';
  if (effect) m.moves = [...(m.moves ?? []), { id, name, who: member.name, half: m.half, left: turns, isShared: Boolean(side.isShared), effect, ...(when ? { when } : {}), ...extra }];
  m.notices = [...(m.notices ?? []), { title: name, gloss, detail: rolled || member.name, text: `${member.name}「${line}」${rolled}`, isShown: false, ...(icon ? { icon } : {}) }];
  if (side.resetsShift) Object.assign(m, { enemyShift: 'normal', quirks: { ...m.quirks, seenShift: null } });
  if (side.redraws) m.tactics = redraw().map((tactic) => ({ ...tactic, lv: Math.min(MAX_TACTIC_LEVEL, tactic.lv + 1) }));
  m.enemyPlan = readPlan(m, m.enemyPlan, member.name);
  return m;
}

// いまの打席に効いている技をまとめたもの。name は、操作している隊員の名前
export function moveEffects(m, name) {
  const active = (m.moves ?? []).filter((move) => isActive(m, move, name));
  const sum = (key) => active.reduce((total, { effect }) => total + (effect[key] ?? 0), 0);
  const times = (key) => active.reduce((total, { effect }) => total * (effect[key] ?? 1), 1);
  const has = (key) => active.some(({ effect }) => effect[key]);
  return {
    labels: active.map(({ id, name: label }) => label ?? MOVES[id].name),
    meet: sum('meet'), power: sum('power'), control: sum('control'), enemyControl: sum('enemyControl'), enemyMeet: sum('enemyMeet'), enemyPower: sum('enemyPower'), steal: sum('steal'),
    strikeout: sum('strikeout'), walk: sum('walk'), hit: sum('hit'), contact: sum('contact'), legHit: sum('legHit'),
    homer: times('homer'), double: times('double'), score: times('score'),
    advances: has('advances'), stopsRun: has('stopsRun'), stopsBunt: has('stopsBunt'),
  };
}

// 三振・安打・本塁打・四球の確率に、技を重ねる。odds は打球の結果の確率
export function bendOdds({ strikeout, hit, homer, walk }, odds, move) {
  const outcome = { ...odds, double: odds.double * move.double, score: odds.score * move.score, ...(move.advances ? { dp: 0, sac: 0 } : {}) };
  if (move.contact) return { strikeout: 0, hit: hit + strikeout * move.contact, homer: homer * move.homer, walk: 0, odds: outcome };
  return {
    strikeout: Math.max(MIN_RATE, strikeout + move.strikeout), hit: Math.max(MIN_RATE, hit + move.hit), homer: homer * move.homer,
    walk: Math.max(MIN_RATE, walk + move.walk), odds: outcome,
  };
}

// 相手のねらいのうち、技で止められるものを消す
export function readPlan(m, plan, name) {
  if (!plan?.tacticId) return plan;
  const { stopsRun, stopsBunt } = moveEffects(m, name);
  const isStopped = RUNNING.includes(plan.tacticId) ? stopsRun : stopsBunt;
  return isStopped ? { tacticId: null, side: null, hasSign: false, hasRunSign: false } : plan;
}

// 打席が終わったら、残りを1つ減らす。投手が代わったら、前の投手の技は消える（伝令は残る）
export function spendMoves(m, half) {
  if (!m.moves?.length) return;
  m.moves = m.moves
    .map((move) => (move.half === half ? { ...move, left: move.left - 1 } : move))
    .filter(({ left, half: side, who, isMessage, inning = m.inningNum }) => left > 0 && !(inning < m.inningNum) && (side === 'top' || isMessage || who === m.activePitcherName));
}
