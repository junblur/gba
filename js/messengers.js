// 伝令。試合に出ていない隊員が、1人につき1試合に1回だけ走る。何をしてくれるかは、隊員ごとに違う。
// 効き目の仕組みは固有の技（unique_moves.js）と同じで、伝令はいつも次の打者や次の相手にも効く。数字はすべてここで調整する
import { STATUS_DEFAULT } from './config.js';
import { startEffect } from './unique_moves.js';

const TURNS = 2; // ふつうの伝令が効く打席の数
const FULL_STAMINA = 100;

// atk は攻撃中、def は守備中の効き目。効き目の言葉は MOVES と同じ。
// when は、その場面の打席だけで効く印。heal は投手の体力の回復、isFree は残りの回数が減らない印
export const MESSAGES = {
  bond: {
    name: '以心伝心', line: '……わかるな。',
    atk: { desc: '2打席、打力+10', effect: { meet: 10, power: 10 } },
    def: { desc: '2人、制球+10', effect: { control: 10 } },
  },
  laughter: {
    name: '笑ウ門', line: '肩の力、抜くッスよ！',
    atk: { desc: '3打席、巧打+8', turns: 3, effect: { meet: 8 } },
    def: { desc: '3人、制球+8', turns: 3, effect: { control: 8 } },
  },
  shout: {
    name: '一喝', line: '前を、見ろ。',
    atk: { desc: '1打席、打力+20', turns: 1, effect: { meet: 20, power: 20 } },
    def: { desc: '1人、制球+20', turns: 1, effect: { control: 20 } },
  },
  breath: {
    name: '深呼吸', line: 'まず、息を吸おう。',
    atk: { desc: '2打席、四球が増える', effect: { walk: 0.06 } },
    def: { desc: '2人、四球が減る', effect: { walk: -0.05 } },
  },
  feast: {
    name: '力飯', line: 'コメ、クエ。',
    atk: { desc: '2打席、長打がとても出やすい', effect: { power: 30, homer: 1.6, double: 1.6 } },
    def: { desc: '投手の体力が回復', heal: 10 },
  },
  jeer: {
    name: '野次', line: '相手、ビビってますよ！',
    atk: { desc: '2打席、相手の制球-10', effect: { enemyControl: -10 } },
    def: { desc: '2人、相手の巧打-10', effect: { enemyMeet: -10 } },
  },
  whisper: {
    name: '耳打チ', line: '次、来ますよ。',
    atk: { desc: '相手の布陣を戻し、巧打+8', effect: { meet: 8 }, resetsShift: true },
    def: { desc: 'バントと奪塁を止め、制球+5', effect: { control: 5, stopsRun: true, stopsBunt: true } },
  },
  survivor: {
    name: '生還談', line: 'まだ、落ちてない。',
    atk: { desc: '2打席、2アウトなら打力+20', when: 'twoOuts', effect: { meet: 20, power: 20 } },
    def: { desc: '2人、ピンチなら制球+20', when: 'scoring', effect: { control: 20 } },
  },
  sprint: {
    name: '早駆ケ', line: 'もう着いたであります！',
    atk: { desc: '打力+8。残りの回数が減らない', turns: 1, isFree: true, effect: { meet: 8, power: 8 } },
    def: { desc: '制球+8。残りの回数が減らない', turns: 1, isFree: true, effect: { control: 8 } },
  },
  whistle: {
    name: '口笛', line: '気楽にいこう。',
    atk: { desc: '2打席、三振しにくい', effect: { strikeout: -0.08, hit: 0.03 } },
    def: { desc: '2人、三振が増える', effect: { strikeout: 0.08, hit: -0.02 } },
  },
  silence: {
    name: '無言', line: '…………。',
    atk: { desc: '2打席、得点圏で巧打+15', when: 'scoring', effect: { meet: 15 } },
    def: { desc: '2人、長打が半分', effect: { homer: 0.5, double: 0.5 } },
  },
  misreport: {
    name: '誤報', line: '隊長は、右と言った！',
    atk: { desc: '半々で、打力+25か-5', gamble: [{ meet: 25, power: 25 }, { meet: -5, power: -5 }] },
    def: { desc: '半々で、制球+25か-5', gamble: [{ control: 25 }, { control: -5 }] },
  },
  forgotten: {
    name: '伝言忘レ', line: '何しに来たんだっけ？',
    atk: { desc: '相手の布陣を戻す', resetsShift: true },
    def: { desc: '投手の体力が少し回復', heal: 5 },
  },
  yesyes: {
    name: '二ツ返事', line: 'はい！ はい！',
    atk: { desc: '戦術カードが全部Lv+1', redraws: true },
    def: { desc: '戦術カードが全部Lv+1', redraws: true },
  },
  grip: {
    name: '握リ談義', line: '握りを、見せます！',
    atk: { desc: '3打席、相手の制球-8', turns: 3, effect: { enemyControl: -8 } },
    def: { desc: '2人、制球+12', effect: { control: 12 } },
  },
  swing: {
    name: '素振リ', line: 'こう、振るんです！',
    atk: { desc: '2打席、二塁打が出やすい', effect: { power: 20, double: 2 } },
    def: { desc: '2人、制球+6', effect: { control: 6 } },
  },
  water: {
    name: '水運ビ', line: '水、お持ちしました！',
    atk: { desc: '2打席、奪塁が決まりやすい', effect: { steal: 25 } },
    def: { desc: '投手の体力が少し回復', heal: 5 },
  },
  voice: {
    name: '声掛ケ', line: '後ろは、任せて！',
    atk: { desc: '3打席、巧打+5', turns: 3, effect: { meet: 5 } },
    def: { desc: '2人、相手の安打が減る', effect: { hit: -0.02 } },
  },
  cheer: {
    name: '激励', line: '頑張ってください！',
    atk: { desc: '2打席、打力+10', effect: { meet: 10, power: 10 } },
    def: { desc: '2人、制球+10', effect: { control: 10 } },
  },
};

const OWNERS = {
  hero: 'bond', hirata: 'laughter', kuroda: 'shout', saeki: 'breath', gaspar: 'feast', unique_shortstop: 'jeer', unique_pitcher: 'whisper', washio: 'survivor',
  hayase: 'sprint', teim: 'whistle', touji: 'silence', akai_1: 'misreport', akai_2: 'forgotten', akai_3: 'yesyes',
  bench_pitcher: 'grip', bench_slugger: 'swing', bench_runner: 'water', bench_fielder: 'voice',
};

// ほかの補充兵は、全員が同じ伝令
export const messageIdOf = (member) => OWNERS[member?.id] ?? 'cheer';

export const sideOf = (m) => (m.half === 'top' ? 'atk' : 'def');
export const messagesLeft = (m) => (m.half === 'top' ? m.denreiAtk : m.denreiDef) ?? 0;

// 走れないわけ。走れる人は空
export function blockNote(m, { id, status }) {
  if (m.messengersUsed?.includes(id)) return '済';
  return (status || STATUS_DEFAULT) === STATUS_DEFAULT ? '' : status;
}

// 試合に出ていない隊員。走れる人・固有の隊員を先に並べる。交代で退いた人も走れる
export function messengersOf(team, m) {
  if (!m.lineup) return [];
  const rank = (member) => (blockNote(m, member) ? 2 : 0) + (member.isUnique === false ? 1 : 0);
  return team.filter(({ id }) => !m.lineup.order.includes(id)).sort((a, b) => rank(a) - rank(b));
}

export const canSendMessenger = (team, m) => !m.done && messagesLeft(m) > 0 && messengersOf(team, m).some((member) => !blockNote(m, member));

// 選んだ隊員を走らせる。redraw は、戦術カードを引き直す関数（royal_match.js）
export function sendMessenger(m, team, memberId, options) {
  const member = messengersOf(team, m).find(({ id }) => id === memberId);
  if (!member || m.done || messagesLeft(m) <= 0 || blockNote(m, member)) return m;
  const id = messageIdOf(member);
  const { name, line, [sideOf(m)]: side } = MESSAGES[id];
  if (!side.isFree) m[m.half === 'top' ? 'denreiAtk' : 'denreiDef'] -= 1;
  m.messengersUsed = [...(m.messengersUsed ?? []), member.id];
  if (side.heal) m.stamina = { ...m.stamina, team: Math.min(FULL_STAMINA, m.stamina.team + side.heal) };
  return startEffect(m, { id, name, line, member, side: { ...side, isShared: true }, turns: side.turns ?? TURNS, gloss: '伝令', icon: id, extra: { isMessage: true } }, options);
}

// 選ぶ画面の操作。m.messenger は選んでいる途中の印で、id は選んだ隊員
export function handleMessenger(action, m, team, memberId, options) {
  if (action === 'match-denrei') Object.assign(m, { messenger: { id: null }, confirm: null, aim: null, isChoosingShift: false });
  else if (action === 'mg-pick') m.messenger = { id: memberId };
  else {
    if (action === 'mg-send') sendMessenger(m, team, m.messenger?.id, options);
    m.messenger = null;
  }
}
