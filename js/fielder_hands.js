// 守っている人の、グラブをはめる手。右投げは左手、左投げは右手。映像（fielding_view.js・pickoff_view.js・steal_view.js）が使う
import { memberAt } from './fielding_skill.js';
import { formOf } from './player_forms.js';

const POSITIONS = ['投', '捕', '一', '二', '三', '遊', '左', '中', '右'];
export const throwsLeft = (member) => Boolean(member) && formOf(member).throws === 'L';

// 左投げの人が守っている位置と、曳光弾を投げる人の利き手を、打席の記録に足す。nine は守っている9人。
// artOf(名前か位置の人) は、絵の材料を返す関数。併殺の大写しに出る人（位置ごとと、走者・打者）を、cast に入れる
export function withHands(play, nine, artOf = null) {
  if (!play) return play;
  const lefties = POSITIONS.filter((at) => throwsLeft(memberAt(nine, at)));
  const { cutter } = play;
  const isDouble = Boolean(play.field?.forced && artOf);
  const cast = isDouble && { ...Object.fromEntries(POSITIONS.map((at) => [at, artOf(memberAt(nine, at), false)])), runner: artOf({ name: play.field.forced }, true), batter: artOf({ name: play.batterName }, true) };
  return { ...play, lefties, ...(cast ? { cast } : {}), ...(cutter ? { cutter: { ...cutter, isLeft: throwsLeft(nine.find(({ name }) => name === cutter.name)) } } : {}) };
}
