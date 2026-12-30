// 試合が終わったときに決めるもの。開き直しても変わらないよう、1回だけ決めて試合に残す
import { rollMatchAwards, rollOvercome } from './ability_awards.js';
import { featsOf } from './feats.js';
import { rollMateGrowth } from './match_reward.js';

export function settleMatch(state) {
  const match = state.royalMatch;
  match.awards ??= rollMatchAwards(state, match);
  match.overcome ??= rollOvercome(state, match) ?? false;
  match.matePitches ??= rollMateGrowth(state, match);
  match.feats ??= featsOf(match);
}
