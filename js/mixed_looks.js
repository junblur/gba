// 選抜隊（draft_pool.js）に入った、ほかの部隊の選手の姿。顔と帽子と手は元の部隊のまま、服だけ自軍にする。
// 絵は足さず、相手用の部品（rival_art.js など）を、元の部隊の色に染めて使う
import { draftPool } from './draft_pool.js';
import { dyeAsset, teamStyle } from './team_colors.js';

const PLAIN_FACES = ['sleepy', 'round']; // 専用の絵がない選手の顔。人ごとに、いつも同じ
const HEADS = ['base', 'smirk', 'kiai', 'shock', 'cry', 'side_base', 'side_kiai'];
const SHARED = ['foot_left', 'foot_right']; // 部品の名前を直に引く所があるので、自軍の足にも名前を付ける
const HANDS = ['hand_left', 'hand_right', 'near_hand_right', 'near_head_back'];

let looks = null;
const isMixed = (id) => /^rv_\d/.test(id ?? '');
function allLooks() {
  looks ??= new Map(draftPool().filter(({ id }) => isMixed(id)).map(({ id, look, team }, i) => [id, { key: `mix_${id}`, face: look ?? PLAIN_FACES[i % PLAIN_FACES.length], team }]));
  return looks;
}

// 選抜隊の、ほかの部隊の選手なら絵の名前。ちがうなら null
export const mixedLookOf = (id) => (isMixed(id) ? allLooks().get(id)?.key ?? null : null);

// parts は duel_view.js の部品表。足す部品だけを返す。mark は、帽子に部隊の印を入れる色（専用の帽子なら null）
export function mixedParts(parts, hasNoMark) {
  const added = {};
  for (const { key, face, team } of allLooks().values()) {
    const style = teamStyle(team);
    const put = (name, own, plain) => {
      const from = Object.hasOwn(parts, own) ? own : plain;
      added[`${name}_${key}`] = { ...dyeAsset(parts[from], style), mark: name.startsWith('head_') && !hasNoMark(from) ? style : null };
    };
    for (const head of HEADS) {
      const [side, mood] = head.startsWith('side_') ? ['side_', head.slice(5)] : ['', head];
      put(`head_${head}`, `head_${side}${face}_${mood}_rival`, `head_${head}_rival`);
    }
    for (const name of HANDS) put(name, `${name}_${face}_rival`, `${name}_rival`);
    for (const name of SHARED) added[`${name}_${key}`] = parts[`${name}_own`];
  }
  return added;
}
