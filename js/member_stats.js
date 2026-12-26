// 隊員の能力値。投手は打撃と守備の値を、野手は投球の値を持たないので、慣れないことをするときの値で補う。
// 試合の計算（lineup.js・royal_match.js・pitch_types.js）と、名簿・オーダーの表示が、同じ値を使う
export const UNTRAINED = {
  trajectory: 2, meet: 35, power: 35, speed: 35, arm: 35, defense: 35, errorAvoid: 35,
  speedKmh: 118, control: 22, staminaStat: 20,
};

// 全部の能力値。持っていない値は UNTRAINED で補う
export const statsOf = (member) => Object.fromEntries(
  Object.entries(UNTRAINED).map(([key, value]) => [key, member?.[key] ?? value]),
);
