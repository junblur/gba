// 賭場で、横にいる平田の表情とせりふ。画面は ui_den.js、決まりは den.js
// せりふの空白は、折り返してよい所
// 平田の表情とせりふ。同じ場面でも、勝負の回数と出目で変わる
const HIRATA = {
  offer: { face: 'shock', lines: ['油揚げの匂いで、 狐が寄ってきたッス……！'] },
  bet: { face: 'base', lines: ['赤だけは、かんべんッス……。', '狐と、目が合ったッス……。', '見てるだけで、汗が出るッス。'] },
  risky: { face: 'shock', lines: ['七が出たら、 パーッス……。', 'もう、帰らないッスか……？', '雑嚢が、重いッス……。'] },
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
  miss: { face: 'cry', lines: ['ああっ……。 ツキが、井戸に落ちたッス。', '逆だったッス……。 自分も外したッス。'] },
  house: { face: 'shock', lines: ['七ッス……。 狐の、ひとり勝ちッス……。'] },
  seized: { face: 'cry', lines: ['狐の、ひとり勝ちッス……。', '全部、持っていかれたッス……。'] },
  taken: { face: 'smirk', lines: ['本物ッス！ 葉っぱじゃないッス！'] },
  empty: { face: 'shock', lines: ['皿が、からっぽッス！ もう、教わる技がないッス！'] },
};

// 雑嚢の中身や、七の匂い（平田の勘）で、せりふが変わる
function toneOf({ den }, mood) {
  if (mood === 'choose') return den.game.isSmelly ? 'smell' : 'clear';
  if (mood === 'bet' && den.bag?.length > 0) return 'risky';
  return mood === 'house' && den.game.seized?.length > 0 && !den.game.isShowing ? 'seized' : mood;
}

export const hirataOf = (state, mood) => {
  const { den } = state;
  const { face, lines } = HIRATA[toneOf(state, mood)];
  return { face, line: lines[((den.played ?? 0) + (den.game?.isOpen ? den.game.total : 0)) % lines.length] };
};
