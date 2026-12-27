// ゲームオーバーの文。倒れ方（stamina = 体力が尽きた、bomb = 爆撃）で変える。週のあとで改行する。画面は ui_gameover.js
const LINES = {
  stamina: (name) => `${name}は、補給地に帰らなかった。`,
  bomb: () => '爆撃のあと、軍帽だけが見つかった。',
};

export const heroNameOf = ({ team }) => team?.[0]?.name ?? '';

export const gameoverMessage = (state, cause) => `第${state.week}週。\n${LINES[cause](heroNameOf(state))}`;
