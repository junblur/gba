// 好守備。素手捕り・跳び投げ・トス・すべり捕りの大写しを、いつ見せるかを決める。もともとアウトになる打球の見せ方を変えるだけで、試合の計算には影響しない。
// 球の道すじは fielding.js（field.fine）、絵は fine_view.js
import { planField } from './fielding.js';
import { DUST_LOST, traitsOf } from './park_traits.js';

export const FINE = {
  max: 3, // 1試合に見せる回数
  base: 0.3, perDefense: 0.008, limits: [0.12, 0.75], share: { slide: 0.6, flip: 1.6, back: 1.6, bare: 1.2, jump: 1.3 }, // 見せる割合。守備40が base で、守備の能力が高い人ほど多い。share は、外野フライばかりにならないための、種類ごとの倍率
};
export const FINE_WORDS = {
  bare: ['素手捕リ！', 'が、素手でつかんで投げた！'],
  jump: ['跳ビ投ゲ！', 'が、深い所から跳んで投げた！'],
  flip: ['手袋渡シ！', 'の、グラブトス！'],
  back: ['裏手渡シ！', 'の、バックハンドトス！'],
  slide: ['滑リ捕リ！', 'の、スライディングキャッチ！'],
};
// 球場のくせに負けない好守備。くせの起きた打球のうち、これだけを捕る（守備45が base）。見せ方だけで、安打になる割合（park_traits.js）は変えない
export const SAVE = { max: 2, base: 0.33, perDefense: 0.005, limits: [0.15, 0.6], pool: { sway: 0.22, hop: 0.115, slip: 0.25, stuck: 0.2, lost: 0.4 } }; // pool は、share のとおりに捕るように、500試合ずつためして合わせた数
export const SAVE_WORDS = { sway: 'が、横っ跳びで止めた！', hop: 'が、跳び上がってつかんだ！', slip: 'が、転びながらつかんだ！', lost: 'が、落ちる寸前で捕った！', stuck: 'が、泥ごとつかんで投げた！' };
export const SAVE_TITLE = '取ッタ！';
const SAVE_TRAITS = { sway: 'sway', hop: 'hole', slip: 'ice', stuck: 'mud' };
const SAVE_SPOTS = { sway: ['二', '三', '遊'], hop: ['二', '遊'], slip: ['二', '三', '遊'], stuck: ['投', '二', '三', '遊'] };
const OUTFIELD = ['左', '中', '右'];
const PLAIN = ['', 'ゴロの間に進塁'];
const SHIFTS = { jump: ['normal', 'deep', 'dp', 'shallow'], flip: ['normal', 'dp'], back: ['normal', 'dp'] }; // 守る場所が大きく変わる布陣では、出さない
const SPECIAL = ['dive', 'wall', 'foul', 'infieldFly', 'errorAt', 'ground', 'choice', 'home', 'isCutHome', 'fly'];

// 見せ方を変えてよい、ふつうの凡退の動き。なければ null
function plainPlan(play) {
  const { field } = play;
  const isSpecial = play.kind !== 'out' || !field || play.bunt || play.wall || play.home || play.isBatBroken || field.shift === 'five' || SPECIAL.some((key) => field[key]);
  return isSpecial ? null : planField(play);
}
// 打球に合う、くせとの勝負。{ kind, by, side（球のそれる向き。1 は画面の右）, rate（起きる割合）}
export function saveOf(play, isDusty = false) {
  const plan = plainPlan(play);
  if (!plan) return null;
  const { field, label = '', lefties } = play;
  const traits = traitsOf(field.park);
  const by = plan.catches[0]?.name;
  const made = (kind, rate) => ({ kind, by, isLeft: Boolean(lefties?.includes(by)), side: (field.roll[1] * 19) % 1 < 0.5 ? -1 : 1, rate, ...(kind === 'lost' ? { isDusty } : {}) });
  const lost = traits.lost || (isDusty ? DUST_LOST : 0);
  if (plan.type === 'fly' && OUTFIELD.includes(by) && label === '') return lost ? made('lost', lost) : null;
  if (plan.type !== 'grounder' || !PLAIN.includes(label) || plan.runners.some(({ isOut, from }) => isOut && from > 0)) return null;
  const kind = Object.keys(SAVE_TRAITS).find((id) => traits[SAVE_TRAITS[id]] > 0 && SAVE_SPOTS[id].includes(by));
  if (!kind || (kind === 'hop' && !['normal', 'deep', 'dp', 'shallow'].includes(field.shift ?? 'normal'))) return null;
  return { ...made(kind, traits[SAVE_TRAITS[kind]]), ...(kind === 'hop' ? { side: by === '遊' ? 1 : -1 } : {}) };
}
const inningOf = (play, before, create) => ({ ...(play.inningNum < before.inning ? create() : before), inning: play.inningNum }); // 試合が替わったら、数え直す
export const createSaveCounts = () => ({ inning: 0, shown: 0 });
export function pickSave(play, before, defenseOf = () => 45, isDusty = false) {
  const counts = inningOf(play, before, createSaveCounts);
  const save = counts.shown < SAVE.max ? saveOf(play, isDusty) : null;
  if (!save) return { counts, fine: null };
  const [low, high] = SAVE.limits;
  const share = Math.min(high, Math.max(low, SAVE.base + ((defenseOf(save.by) ?? 45) - 45) * SAVE.perDefense));
  if ((play.field.roll[2] * 47) % 1 >= (save.rate * share) / (1 - share) / SAVE.pool[save.kind]) return { counts, fine: null };
  return { counts: { ...counts, shown: counts.shown + 1 }, fine: save };
}

// 打球に合う好守備。なければ null。{ kind, by: 捕る人, mate: トスを受ける人 }
export function fineOf(play) {
  const { field, label = '' } = play;
  const plan = plainPlan(play);
  if (!plan) return null;
  const by = plan.catches[0]?.name;
  const isLeft = Boolean(play.lefties?.includes(by));
  const found = (kind, more = {}) => (SHIFTS[kind]?.includes(field.shift ?? 'normal') ?? true ? { kind, by, isLeft, ...more } : null);
  if (plan.type === 'fly' && OUTFIELD.includes(by) && label === '') return found('slide');
  if (plan.type !== 'grounder') return null;
  if (label === '併殺打') {
    const mate = plan.pivot?.at;
    if (isLeft || plan.pivot?.isHome) return null;
    return by === '遊' && mate === '二' ? found('flip', { mate }) : by === '二' && mate === '遊' ? found('back', { mate }) : null;
  }
  if (!PLAIN.includes(label) || plan.runners.some(({ isOut, from }) => isOut && from > 0)) return null;
  if (['三', '投'].includes(by)) return found('bare');
  return by === '遊' && !isLeft ? found('jump') : null;
}

export const createFineCounts = () => ({ inning: 0, shown: 0, last: null });
// 見せるかどうか。同じものは続けて見せない。defenseOf は、守る場所から守備の能力を返す
export function pickFine(play, before, defenseOf = () => 40) {
  const counts = inningOf(play, before, createFineCounts);
  if (counts.shown >= FINE.max) return { counts, fine: null };
  const fine = fineOf(play);
  const [low, high] = FINE.limits;
  const rate = fine && Math.min(high, Math.max(low, FINE.base + ((defenseOf(fine.by) ?? 40) - 40) * FINE.perDefense) * FINE.share[fine.kind]);
  if (!fine || fine.kind === counts.last || (play.field.roll[2] * 83) % 1 >= rate) return { counts, fine: null };
  return { counts: { ...counts, shown: counts.shown + 1, last: fine.kind }, fine };
}
