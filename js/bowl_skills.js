// 四人の丼勝負（怪異ルートの5段目）での、固有の技・伝令・道具の効き目。名前とひとことは、試合と同じもの（unique_moves.js・messengers.js）を使う
import { iconIndex } from './item_icon.js';
import { ITEM_DEFS } from './items.js';
import { MESSAGES } from './messengers.js';
import { MOVES } from './unique_moves.js';

// effect: next 次に与える痛手を足す, crowd 控え1人につき足す, plus・less [数, ターン], on 1回だけの構え（CHIPS）, reroll 振り直しを足す,
// sharp キレを足す, heal・healAll 前衛・全員の回復, hurt 自分の体力を減らす, raise 倒れた人を起こす, calm 予告を消す, peek 敵の次の目を見る, redraw 札を引き直す, free 手番を使わない
const MOVE_EFFECTS = {
  resolve: { note: '次に与える痛手＋八', effect: { next: 8 } },
  banter: { note: '二ターン 与える痛手＋五', effect: { plus: [5, 2] } },
  order: { note: '与える痛手、控え一人につき＋四', effect: { crowd: 4 } },
  yield: { note: '次に受ける痛手が半分', effect: { on: ['halve'] } },
  ricebag: { note: '倍率が一段上がる', effect: { on: ['lift'] } },
  retort: { note: '二ターン 受ける痛手−四', effect: { less: [4, 2] } },
  ditching: { note: '次は必ず当たる。与える痛手＋四', effect: { on: ['sure'], next: 4 } },
  dash: { note: '振り直しが二回増える', effect: { reroll: 2 } },
  absent: { note: '必殺の予告を消す。与える痛手＋四', effect: { calm: true, next: 4 } },
  yes: { note: '札を引き直し、数字＋一', effect: { redraw: true } },
  devotion: { note: '与える痛手＋十二、体力−四', effect: { next: 12, hurt: 4 } },
  reading: { note: '次の必殺を、ただの攻撃に', effect: { on: ['tame'] } },
  quickdraw: { note: '二倍以上で敵の番が消える', effect: { on: ['quick'] } },
  freeze: { note: '敵の番を、一回止める', effect: { on: ['stun'] } },
};
const MESSAGE_EFFECTS = {
  bond: { note: '二ターン 与える＋三・受ける−二', effect: { plus: [3, 2], less: [2, 2] } },
  laughter: { note: '三ターン 与える痛手＋三', effect: { plus: [3, 3] } },
  shout: { note: '次に与える痛手＋十', effect: { next: 10 } },
  breath: { note: '目なし・空振りを一回防ぐ', effect: { on: ['safe'] } },
  feast: { note: '前衛の体力＋十二', effect: { heal: 12 } },
  jeer: { note: '二ターン 受ける痛手−四', effect: { less: [4, 2] } },
  whisper: { note: '敵の次の目がわかる', effect: { peek: true } },
  survivor: { note: '一度だけ体力一で残る', effect: { on: ['endure'] } },
  sprint: { note: '与える痛手＋四。もう一手打てる', effect: { next: 4, free: true } },
  whistle: { note: '三つ振り、良い二つを使う', effect: { on: ['three'] } },
  silence: { note: '次の必殺を半分に', effect: { on: ['hush'] } },
  forgotten: { note: '前衛の体力＋八', effect: { heal: 8 } },
  yesyes: { note: '札を引き直し、数字＋一', effect: { redraw: true } },
  grip: { note: '敵の二の目を一回はじく', effect: { sharp: 1 } },
  swing: { note: '次に与える痛手＋六', effect: { next: 6 } },
  water: { note: '前衛の体力＋十', effect: { heal: 10 } },
  voice: { note: '二ターン 受ける痛手−三', effect: { less: [3, 2] } },
  cheer: { note: '二ターン 与える痛手＋四', effect: { plus: [4, 2] } },
};
// 1種類につき1つだけ持っていける。ids は、どれか1つを使う道具
const TOOL_EFFECTS = {
  onigiri: { name: '握り飯', ids: ['onigiri'], note: '前衛の体力＋十四', effect: { heal: 14 }, say: '握り飯を食べた。' },
  tobacco: { name: '煙草', ids: Object.keys(ITEM_DEFS).filter((id) => id.startsWith('tobacco_')), note: '三つ振り、良い二つを使う', effect: { on: ['three'] }, say: '煙草に、火をつけた。' },
  tofu: { name: '油揚げ', ids: ['fried_tofu'], note: '敵の次の目を七にする', effect: { on: ['fox'] }, say: '狐『……<em>ほう</em>。次の目は、<em>もらった</em>。』' },
  bandage: { name: '晒の包帯', ids: ['bandage'], note: '倒れた人を体力十五で起こす', effect: { raise: 15 }, say: '倒れた仲間に、<em>包帯</em>を巻いた。' },
  pills: { name: '苦い丸薬', ids: ['bitter_pills'], note: '全員の体力＋六', effect: { healAll: 6 }, say: '全員で、<em>苦い丸薬</em>を噛んだ。' },
};

const withNames = (effects, defs) => Object.fromEntries(Object.entries(effects).map(([id, effect]) => [id, { icon: Object.keys(defs).indexOf(id), name: defs[id].name, line: defs[id].line, ...effect }]));
export const BOWL_MOVES = withNames(MOVE_EFFECTS, MOVES);
export const BOWL_MESSAGES = withNames(MESSAGE_EFFECTS, MESSAGES);
export const BOWL_TOOLS = Object.fromEntries(Object.entries(TOOL_EFFECTS).map(([id, tool]) => [id, { ...tool, icon: iconIndex(tool.ids[0]) }]));

const ownedId = ({ items = [] }, tool) => tool.ids.find((id) => items.some((item) => item.id === id && item.qty > 0));
export const ownedTools = (state) => Object.keys(BOWL_TOOLS).filter((id) => ownedId(state, BOWL_TOOLS[id]));
// 使った道具を、持ち物から1つずつ減らす
export function spendTools(state, toolIds) {
  const spent = toolIds.map((id) => ownedId(state, BOWL_TOOLS[id])).filter(Boolean);
  return spent.reduce((items, id) => items.map((item) => (item.id === id ? { ...item, qty: item.qty - 1 } : item)).filter(({ qty }) => qty > 0), state.items ?? []);
}
