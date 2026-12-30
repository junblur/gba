// 煙草の一覧。items.js の ITEM_DEFS に入り、使ったときの処理は useItem が行う
// effect はすぐ変わる数字、moods は「次の試合で調子が1つ上がる」隊員の id（上げるのは gear.js の liftedConditions）
const PITCHER = 'unique_pitcher';
const SHORTSTOP = 'unique_shortstop';
const KURODA = 'kuroda';
const TEIM = 'teim';
const NAMES = { [PITCHER]: '泉水', [SHORTSTOP]: '堰口', [KURODA]: '黒田', [TEIM]: 'テイム' };
const GAINS = { morale: '士気', stamina: '体力', luck: 'ツキ' };

export const BLACK_TOBACCO = 'tobacco_patch';

const signed = (amount) => (amount < 0 ? `${amount}` : `+${amount}`);
const describe = ({ effect, moods = [] }) => [
  Object.entries(effect).map(([key, amount]) => `${GAINS[key]}${signed(amount)}`).join('・'),
  ...(moods.length > 0 ? [`次の試合、${moods.map((id) => NAMES[id]).join('・')}の調子が1つ上がる`] : []),
].join('。');

const RATIONED = {
  tobacco_bat: { name: '蝙蝠', effect: { morale: 10, luck: 1 }, smokeLine: '「ふぅ……紫煙の向こうは、少しだけ静かだ。」' },
  tobacco_homare: { name: '凱歌', effect: { morale: 15, stamina: 5, luck: 1 }, smokeLine: '「上官の配給品か……悪くねぇ味だ。」' },
  tobacco_hikari: { name: '黎明', effect: { morale: 20, luck: 2 }, smokeLine: '「……よし、まだ戦える。」' },
  tobacco_star: { name: '一番星', effect: { luck: 4, morale: 5 }, moods: [TEIM], smokeLine: '「……出たな、一番星。今日は、ついてるぜ。」' },
  tobacco_vane: { name: '風見', effect: { morale: 10, stamina: 5 }, moods: [PITCHER], smokeLine: '「風が変わった。……悪くねぇ向きだ。」' },
  tobacco_sakura: { name: '夜桜', effect: { morale: 15 }, moods: [KURODA], smokeLine: '「弾の音がしねぇ夜は、花が匂うんだな。」' },
  tobacco_dune: { name: '砂丘', effect: { morale: 30, stamina: -30 }, smokeLine: '「喉が焼ける。……だが、足は前へ出る。」' },
  tobacco_vanilla: { name: '香莢蘭', effect: { morale: 10, luck: 1 }, moods: [SHORTSTOP], smokeLine: '「甘ぇな……。角がなくて、まろやかな煙だ。」' },
};

// 闇煙草の中身。上から順に share の確率
export const BLACK_INSIDES = [
  { share: 0.3, name: '並の1本', effect: { morale: 10, luck: 1 }, smokeLine: '「……普通だ。普通が、いちばんうまい。」' },
  { share: 0.2, name: '上物', effect: { morale: 20, luck: 2 }, smokeLine: '「こいつは上物だ。誰が混ぜやがった？」' },
  { share: 0.15, name: '幸運の1本', effect: { luck: 4 }, smokeLine: '「一本だけ、星の印だ。……もらっとくぜ。」' },
  { share: 0.1, name: '大当たり', effect: { morale: 10 }, moods: [PITCHER, SHORTSTOP, KURODA, TEIM], smokeLine: '「四人とも、寄ってこい。こいつは回して吸うもんだ。」' },
  { share: 0.15, name: 'しけっていた', effect: { morale: -5 }, smokeLine: '「……泥水の味がする。」' },
  { share: 0.1, name: 'ひどくむせた', effect: { stamina: -10 }, smokeLine: '「げほっ、げほっ！ ……何の葉っぱだ、これは。」' },
].map((inside) => ({ ...inside, desc: `${inside.name}。${describe(inside)}` }));

const complete = (id, def) => ({ id, category: 'consumable', isTobacco: true, ...def });

export const TOBACCO_DEFS = {
  ...Object.fromEntries(Object.entries(RATIONED).map(([id, def]) => [id, complete(id, { ...def, name: `配給煙草・${def.name}`, desc: describe(def) })])),
  [BLACK_TOBACCO]: complete(BLACK_TOBACCO, { name: '闇煙草・寄せ集め', desc: '何が入っているかは、吸うまでわからない' }),
};

// 吸った1本の中身 { effect, moods, desc, smokeLine }。闇煙草だけは、吸うときに決まる
export function drawTobacco(def, rng) {
  if (def.id !== BLACK_TOBACCO) return def;
  let rest = rng();
  return BLACK_INSIDES.find(({ share }) => (rest -= share) < 0) ?? BLACK_INSIDES[0];
}
