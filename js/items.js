// js/items.js
// 道具袋・配給タバコ・食べ物・勲章・鬼哭島アイテム定義と使用ロジック

import { FULL_LUCK } from './config.js';

export const ITEM_DEFS = {
  // ===== 配給タバコ（consumable / isTobacco: true）=====
  tobacco_bat: {
    id: 'tobacco_bat',
    name: '配給煙草・蝙蝠',
    category: 'consumable',
    isTobacco: true,
    desc: '士気+10。弱点・病癖（赤）の影響を一時抑止',
    smokeLine: '「ふぅ……紫煙の向こうは、少しだけ静かだ。」',
    effect: { morale: 10, clearRedBuffTurns: 1 },
  },
  tobacco_homare: {
    id: 'tobacco_homare',
    name: '配給煙草・ほまれ',
    category: 'consumable',
    isTobacco: true,
    desc: '士気+15・体力+5。弱点・病癖（赤）の影響を一時抑止',
    smokeLine: '「上官の配給品か……悪くねぇ味だ。」',
    effect: { morale: 15, stamina: 5, clearRedBuffTurns: 2 },
  },
  tobacco_hikari: {
    id: 'tobacco_hikari',
    name: '配給煙草・ひかり',
    category: 'consumable',
    isTobacco: true,
    desc: '士気+20・ツキ+1。弱点・病癖（赤）の影響を一時抑止',
    smokeLine: '「……よし、まだ戦える。」',
    effect: { morale: 20, luck: 1, clearRedBuffTurns: 2 },
  },

  // ===== 食べ物（consumable）=====
  onigiri: {
    id: 'onigiri',
    name: '平田の握り飯',
    category: 'consumable',
    desc: '体力+20。少しいびつで、塩がきいている',
  },
  enemy_ration: {
    id: 'enemy_ration',
    name: '敵の携帯食料',
    category: 'consumable',
    desc: '体力+20 / ツキ+1（ツキの星が2つ以下なら+2）',
  },
  fruit: {
    id: 'fruit',
    name: 'くだもの',
    category: 'consumable',
    desc: '体力+10 / ツキ+1',
  },
  field_crop: {
    id: 'field_crop',
    name: 'はたけの作物',
    category: 'consumable',
    desc: '体力+12。小さいが、甘みがある',
  },
  lizard: {
    id: 'lizard',
    name: 'トカゲ',
    category: 'consumable',
    desc: '体力+6（122週からは、ツキ+1も）',
  },
  rat: {
    id: 'rat',
    name: 'ネズミ',
    category: 'consumable',
    desc: '体力回復（102週からは、ツキ+1も）',
  },
  slug: {
    id: 'slug',
    name: 'なめくじ',
    category: 'consumable',
    desc: '体力+1 / ツキ変動（週数・回数で変化）',
  },

  // ===== 勲章（passive）=====
  medal_silver: {
    id: 'medal_silver',
    name: '銀の勲章',
    category: 'passive',
    desc: '任務100週達成の証。引き継ぎ時の世間評価UP',
  },
  medal_gold: {
    id: 'medal_gold',
    name: '金の勲章',
    category: 'passive',
    desc: '任務200週達成の証。特技「鬼気」を取得',
  },

  // ===== 鬼哭島（きこくじま）プラス系（passive）=====
  kikoku_ball_good: {
    id: 'kikoku_ball_good',
    name: '陽光の白球',
    category: 'passive',
    desc: '日に干した匂いの球。試合で、相手の巧打 -6',
  },
  kikoku_glove_good: {
    id: 'kikoku_glove_good',
    name: '馴染みの革手袋',
    category: 'passive',
    desc: 'よく手に馴染む革手袋。試合で、守備 +10',
  },
  kikoku_boots_good: {
    id: 'kikoku_boots_good',
    name: '韋駄天の軍靴',
    category: 'passive',
    desc: '異様に軽い軍靴。任務の成功率 +5%。爆弾もよけやすい',
  },
  kikoku_band_good: {
    id: 'kikoku_band_good',
    name: '紅の布巻き',
    category: 'passive',
    desc: '気合が宿る布巻き。試合で、味方の巧打 +6・長打力 +8',
  },
  kikoku_bat_good: {
    id: 'kikoku_bat_good',
    name: '業物の樫木棒',
    category: 'passive',
    desc: 'よく飛ぶ樫の木棒。試合で、味方の長打力 +10',
  },

  // ===== 鬼哭島（きこくじま）マイナス系（curse）=====
  kikoku_ball_bad: {
    id: 'kikoku_ball_bad',
    name: '黒塗りの白球',
    category: 'curse',
    desc: '不吉な黒塗りの球。試合で、相手の巧打 +6',
  },
  kikoku_glove_bad: {
    id: 'kikoku_glove_bad',
    name: '黴びた革手袋',
    category: 'curse',
    desc: '湿気で黴びた手袋。試合で、守備 -10',
  },
  kikoku_boots_bad: {
    id: 'kikoku_boots_bad',
    name: '底抜けの軍靴',
    category: 'curse',
    desc: '底の抜けた軍靴。任務の成功率 -5%。爆弾もよけにくい',
  },
  kikoku_band_bad: {
    id: 'kikoku_band_bad',
    name: '灰の布巻き',
    category: 'curse',
    desc: '気力が抜ける灰色の布巻き。試合で、味方の巧打 -6・長打力 -8',
  },
  kikoku_bat_bad: {
    id: 'kikoku_bat_bad',
    name: 'ひび割れた木棒',
    category: 'curse',
    desc: '芯の割れた木棒。試合で、味方の長打力 -10',
  },
};

/**
 * 初期所持アイテム（セーブデータ互換補完にも使用）
 */
export function createInitialItems() {
  return [
    { id: 'tobacco_bat', qty: 2 },
    { id: 'enemy_ration', qty: 1 },
  ];
}

/**
 * アイテムを所持数に追加（passive/curseは重複しないよう1個固定）
 */
export function addItem(state, itemId, amount = 1) {
  const def = ITEM_DEFS[itemId];
  if (!def) return false;
  if (!Array.isArray(state.items)) state.items = [];

  const existing = state.items.find((it) => it.id === itemId);
  if (def.category === 'consumable') {
    if (existing) {
      existing.qty += amount;
    } else {
      state.items.push({ id: itemId, qty: amount });
    }
  } else {
    if (!existing) {
      state.items.push({ id: itemId, qty: 1 });
    }
  }
  return true;
}

/**
 * 所持判定（passive/curseの効果チェック用）
 */
export function hasItem(state, itemId) {
  if (!Array.isArray(state.items)) return false;
  return state.items.some((it) => it.id === itemId && it.qty > 0);
}

const signed = (value) => (value < 0 ? `${value}` : `+${value}`);

// 食べ物の効き目。ツキは星10個での数。食べた回数で変わるものは、回数も数える
function eatFood(state, itemId) {
  const week = state.week || 1;
  const countUp = () => {
    state.eventCounts[itemId] = (state.eventCounts[itemId] || 0) + 1;
    return state.eventCounts[itemId];
  };
  switch (itemId) {
    case 'onigiri':
      return { stamina: 20, luck: 0, text: '平田の握り飯を食べた。' };
    case 'enemy_ration':
      return { stamina: 20, luck: (state.luck ?? 0) <= 2 ? 2 : 1, text: '携帯食料を食べた。' };
    case 'fruit':
      return { stamina: 10, luck: 1, text: 'くだものを食べた。' };
    case 'field_crop':
      return { stamina: 12, luck: 0, text: 'はたけの作物を食べた。' };
    case 'lizard':
      return { stamina: 6, luck: week >= 122 ? 1 : 0, text: 'トカゲを焼いて食べた。' };
    case 'rat': {
      const count = countUp();
      const text = `ネズミを焼いて食べた（${count}回目）。`;
      return week >= 102 ? { stamina: 7, luck: 1, text } : { stamina: count === 1 ? 2 : 4, luck: 0, text };
    }
    case 'slug': {
      const count = countUp();
      const text = `なめくじを焼いて食べた（${count}回目）。`;
      if (week >= 172) return { stamina: 1, luck: 1, text };
      if (week >= 142) return { stamina: 1, luck: 0, text };
      return count === 1 ? { stamina: 1, luck: -1, text } : { stamina: 2, luck: 0, text };
    }
    default:
      return null;
  }
}

/**
 * 消耗品（タバコ・食べ物）を使用
 * 戻り値: { ok, msg, smoke? }
 */
export function useItem(state, itemId) {
  const def = ITEM_DEFS[itemId];
  if (!def || def.category !== 'consumable') {
    return { ok: false, msg: 'この道具は使用できません。' };
  }
  if (!Array.isArray(state.items)) return { ok: false, msg: '道具袋が空です。' };

  const entry = state.items.find((it) => it.id === itemId);
  if (!entry || entry.qty <= 0) {
    return { ok: false, msg: '所持していません。' };
  }

  // eventCounts の安全初期化
  state.eventCounts = state.eventCounts || { rat: 0, slug: 0, tank: 0, railRepair: 0, scorchedEarth: 0 };

  let dStamina = 0;
  let dLuck = 0;
  let dMorale = 0;
  let msg = '';

  if (def.isTobacco) {
    dMorale = def.effect.morale || 0;
    dStamina = def.effect.stamina || 0;
    dLuck = def.effect.luck || 0;
    state.eventFlags = state.eventFlags || {};
    state.eventFlags.redSuppressTurns = def.effect.clearRedBuffTurns || 1;
    msg = `${def.name}を一服した。士気+${dMorale}`;
  } else {
    const food = eatFood(state, itemId);
    if (!food) return { ok: false, msg: '効果が見つかりません。' };
    dStamina = food.stamina;
    dLuck = food.luck;
    msg = `${food.text}体力${signed(dStamina)}${dLuck ? ` / ツキ${signed(dLuck)}` : ''}`;
  }

  // ステータス反映
  state.stamina = Math.max(0, Math.min(100, (state.stamina ?? 50) + dStamina));
  state.luck = Math.max(0, Math.min(FULL_LUCK, (state.luck ?? 0) + dLuck));
  state.morale = Math.max(0, Math.min(100, (state.morale ?? 50) + dMorale));

  // 数量を減らし、0になったらリストから削除
  entry.qty -= 1;
  if (entry.qty <= 0) {
    state.items = state.items.filter((it) => it.id !== itemId);
  }

  // タバコならインサート演出用データも返す
  if (def.isTobacco) {
    state.activeSmoke = {
      id: def.id,
      name: def.name,
      line: def.smokeLine,
      desc: def.desc,
    };
    state.screen = 'smoke_insert';
    return { ok: true, msg, smoke: state.activeSmoke };
  }

  return { ok: true, msg };
}
