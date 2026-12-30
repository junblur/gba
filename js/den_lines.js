// 賭場で、横にいる平田の表情とせりふと、胴元（幕の奥の声）の掛け声。画面は ui_den.js、決まりは den.js
import { pairOf } from './den.js';

// せりふの空白は、折り返してよい所
// 平田の表情とせりふ。同じ場面でも、勝負の回数と出目で変わる
const HIRATA = {
  offer: { face: 'shock', lines: ['油揚げの匂いで、 狐が寄ってきたッス……！'] },
  bet: { face: 'base', lines: ['赤だけは、かんべんッス……。', '狐と、目が合ったッス……。', '見てるだけで、汗が出るッス。'] },
  risky: { face: 'shock', lines: ['七が出たら、 パーッス……。', 'もう、帰らないッスか……？', '雑嚢が、重いッス……。'] },
  dare: { face: 'shock', lines: ['の、乗っちゃだめッス！ ……でも、見たいッス！'] },
  pick: { face: 'shock', lines: ['よく考えるッス！ 戻らないかもッス……。'] },
  staked: { face: 'cry', lines: ['し、心臓が、 もたないッス……！'] },
  bigWon: { face: 'smirk', lines: ['ば、化けたッス！ 本物ッスよね！？'] },
  bigLost: { face: 'cry', lines: ['技まで、食べるッスか……！'] },
  smell: { face: 'cry', lines: ['七の匂いが、 するッス……！', 'くさいッス。 これは、七の匂いッス！', '鼻が、むずむずするッス……。 七ッス！'] },
  clear: { face: 'base', lines: ['七の匂いは、 しないッス。 ……たぶん。', '匂わないッス。 いけるッス！', '鼻は、静かッス。 七じゃないッス！'] },
  folding: { face: 'shock', lines: ['降りたッス……。 でも、気になるッス！'] },
  saved: { face: 'smirk', lines: ['七だったッス！ 降りて、助かったッス！'] },
  regret: { face: 'cry', lines: ['ああっ、 当たってたッス……。'] },
  folded: { face: 'smirk', lines: ['外れだったッス。 降りて、正解ッス！'] },
  half: { face: 'shock', lines: ['あと一つ……！', '七だけは……！ 七だけは！', '息が、できないッス……！'] },
  rolling: { face: 'shock', lines: ['こ、こぼれるッス！ 丼から落ちるッス！', '回ってる…… まだ回ってるッス……！', '見てられないッス！ でも見るッス！'] },
  hit: { face: 'smirk', lines: ['当たったッス！ 狐が、くやしそうッス！', 'やったッス！ 自分の飯も、倍になるッスか！？'] },
  unique: { face: 'smirk', lines: ['で、出たッス！ 狐に化かされてないッスよね！？'] },
  red: { face: 'cry', lines: ['当たったのに、うれしくないッス……。', 'その目は、当てちゃだめな目ッス！'] },
  pin: { face: 'shock', lines: ['に、にらまれてるッス！'] },
  pair: { face: 'smirk', lines: ['狐が、律儀ッス！'] },
  spilling: { face: 'shock', lines: ['こぼれたッス！ 自分、触ってないッス！'] },
  spill: { face: 'base', lines: ['狐に、 気をつかわれたッス……。'] },
  miss: { face: 'cry', lines: ['ああっ……。 ツキが、井戸に落ちたッス。', '逆だったッス……。 自分も外したッス。'] },
  house: { face: 'shock', lines: ['七ッス……。 狐の、ひとり勝ちッス……。'] },
  ateOnigiri: { face: 'cry', lines: ['自分の握り飯ッス！'] },
  ateCrop: { face: 'shock', lines: ['畑の作物が、 ひと口ッス……！'] },
  ateFood: { face: 'cry', lines: ['隊の飯が、 減ったッス……。'] },
  full: { face: 'base', lines: ['た、助かったッス……。'] },
  seized: { face: 'cry', lines: ['狐の、ひとり勝ちッス……。', '全部、持っていかれたッス……。'] },
  taken: { face: 'smirk', lines: ['本物ッス！ 葉っぱじゃないッス！'] },
  empty: { face: 'shock', lines: ['皿が、からっぽッス！ もう、教わる技がないッス！'] },
};

// 胴元の声。face は、横に出す狐の面の目（js/ui_den_show.js の FACES）
const HOUSE = {
  pin: { face: 'glare', line: '……ほう。 狐の目と、同じ赤だ' },
  pair: { face: 'surprised', line: '揃ったか。ツキは返そう' },
  spilling: { face: 'smile', line: '……拾え。今のは、なしだ' },
  miss: { face: 'smile', line: '目なしだ。次' },
  ateOnigiri: { face: 'smile', line: '……塩が、きいておる' },
  ateCrop: { face: 'smile', line: '……土の味だ。悪くない' },
  ateFood: { face: 'smile', line: '隊の飯を、もらうぞ' },
  refusing: { face: 'glare', line: 'それは、いらぬ。 飯をよこせ' }, // トカゲ・ネズミ・なめくじしか持っていない
  full: { face: 'smile', line: 'もう、腹いっぱいだ' },
  dare: { face: 'glare', line: '最後だ。その雑嚢の中身、 ひとつ賭けぬか' },
  pick: { face: 'smile', line: 'どれを賭ける' },
  bigWon: { face: 'surprised', line: '……見事。化かされたわ' },
  bigLost: { face: 'smile', line: '……よい味の技だ' },
  pinMiss: { face: 'smile', line: '惜しいな' }, // ピンゾロなのに、「以上」に張っていた
};

const SNACK_TONES = { onigiri: 'ateOnigiri', field_crop: 'ateCrop', food: 'ateFood', full: 'full' };

// 雑嚢の中身や、七の匂い（平田の勘）で、せりふが変わる
function toneOf({ den }, mood) {
  if (mood === 'choose') return den.game.isSmelly ? 'smell' : 'clear';
  if (den.game?.isCalling) return mood === 'spill' ? 'spilling' : pairOf(den.game);
  if (den.game?.stake && den.game.abilityId && den.game.isOpen) return 'bigWon';
  if (den.game?.isLost && (den.game.isShowing || mood === 'miss')) return 'bigLost'; // 降りたときは、食べられたあとで、降りた結果の話に戻る
  if (mood === 'bet' && den.big?.stake) return 'staked';
  if (mood === 'bet' && den.bag?.length > 0) return 'risky';
  if (mood !== 'house' || (den.game.isShowing && !den.game.isSnacking)) return mood; // 総取りの演出が終わるまでは、何が減ったか言わない
  if (den.game.snack) return SNACK_TONES[den.game.snack.kind];
  return den.game.seized?.length > 0 ? 'seized' : mood;
}

export const hirataOf = (state, mood) => {
  const { den } = state;
  const { face, lines } = HIRATA[toneOf(state, mood)];
  return { face, line: lines[((den.played ?? 0) + (den.game?.isOpen ? den.game.total : 0)) % lines.length] };
};

// 胴元が何か言う場面なら { face, line }、黙っていれば null
export function houseOf(state, mood) {
  const { game } = state.den;
  const tone = toneOf(state, mood);
  if (mood === 'miss' && game.total === 2 && !game.isLost) return HOUSE.pinMiss;
  return HOUSE[tone === 'ateFood' && game.snack.isRefusing ? 'refusing' : tone] ?? null;
}
