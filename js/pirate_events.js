// 番外試合（extra_matches.js）の話が、いつ起きるか。会話は pirate_scenes.js、呼び出しは events.js
import { EXTRA_MATCHES } from './extra_matches.js';
import { PIRATE_AFTER_SCENES, PIRATE_EVE_SCENES, PIRATE_SCENES } from './pirate_scenes.js';
import { TALK_VERSIONS } from './talk_versions.js';

const [{ week: MATCH_WEEK, metEvent: PIRATE }] = EXTRA_MATCHES;
const PIRATE_EVE = 'pirate_eve';
const PIRATE_AFTER = 'pirate_after';
export const PIRATE_WEEKS = { from: MATCH_WEEK - 4, to: MATCH_WEEK - 1 }; // ふつうは176週。4週間の派遣が、番外試合でちょうど終わる
export const PIRATE_BONUS_CHANCE = 0.1; // 勝ったとき、主人公が能力を覚える割合
export const PIRATE_FLAGS = { [MATCH_WEEK]: 'pirateMatch' }; // 試合の結果を残す eventFlags の名前
export const PIRATE_TALKS = { [PIRATE]: PIRATE_SCENES, [PIRATE_EVE]: PIRATE_EVE_SCENES, [PIRATE_AFTER]: PIRATE_AFTER_SCENES };
export const PIRATE_BONUS = { [PIRATE_AFTER]: PIRATE_BONUS_CHANCE };

const IS_CREW_DRAWN = ['shark', 'scorpion'].every((id) => Object.hasOwn(TALK_VERSIONS, id)); // 会話の立ち絵ができるまでは、起こさない
const MATES = ['hirata', 'kuroda'];
const areHere = ({ team = [] }) => MATES.every((id) => team.some((member) => member.id === id));

// いま起きるもの。なければ null。遭遇の話を見ていない人には、試合も、その前後の話も起きない
export function duePirate(state) {
  const { week, eventCounts, eventFlags } = state;
  const isNew = (id) => (eventCounts?.[id] ?? 0) === 0;
  if (!IS_CREW_DRAWN || !areHere(state)) return null;
  if (week >= PIRATE_WEEKS.from && week <= PIRATE_WEEKS.to) return isNew(PIRATE) ? PIRATE : null;
  if (isNew(PIRATE)) return null;
  if (week === MATCH_WEEK) return isNew(PIRATE_EVE) ? PIRATE_EVE : null;
  return week === MATCH_WEEK + 1 && eventFlags?.[PIRATE_FLAGS[MATCH_WEEK]] && isNew(PIRATE_AFTER) ? PIRATE_AFTER : null;
}
