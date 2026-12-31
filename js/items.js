// js/items.js
// 道具袋・配給タバコ・食べ物・勲章・鬼哭島アイテム定義と使用ロジック

import { FULL_LUCK } from './config.js';
import { MEDAL_ITEMS } from './medal_defs.js';
import { RATION_DEFS } from './rations.js';
import { drawTobacco, TOBACCO_DEFS } from './tobacco.js';

const LOWEST_STAMINA = 1; // 煙草や食べ物では倒れない

export const ITEM_DEFS = {
  ...TOBACCO_DEFS,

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

  // ===== 勲章（passive）。条件と効き目は medal_defs.js =====
  ...MEDAL_ITEMS,

  // ===== 鬼哭島（きこくじま）プラス系（passive）。note と effect は、棚の画面（ui_shelf.js）に出す =====
  kikoku_ball_good: {
    id: 'kikoku_ball_good',
    name: '陽光の白球',
    category: 'passive',
    desc: '日に干した匂いの球。試合で、相手の巧打 -6',
    note: '日に干した匂いの球。',
    effect: '相手の巧打 -6',
  },
  kikoku_glove_good: {
    id: 'kikoku_glove_good',
    name: '馴染みの革手袋',
    category: 'passive',
    desc: 'よく手に馴染む革手袋。試合で、守備 +10',
    note: 'よく手に馴染む革手袋。',
    effect: '守備 +10',
  },
  kikoku_boots_good: {
    id: 'kikoku_boots_good',
    name: '韋駄天の軍靴',
    category: 'passive',
    desc: '異様に軽い軍靴。任務の成功率 +5%。爆弾もよけやすい',
    note: '異様に軽い軍靴。',
    effect: '成功率 +5%、爆弾をよけやすい',
  },
  kikoku_band_good: {
    id: 'kikoku_band_good',
    name: '紅の布巻き',
    category: 'passive',
    desc: '気合が宿る布巻き。試合で、味方の巧打 +6・長打力 +8',
    note: '気合が宿る布巻き。',
    effect: '味方の巧打 +6・長打力 +8',
  },
  kikoku_bat_good: {
    id: 'kikoku_bat_good',
    name: '業物の樫木棒',
    category: 'passive',
    desc: 'よく飛ぶ樫の木棒。試合で、味方の長打力 +10',
    note: 'よく飛ぶ樫の木棒。',
    effect: '味方の長打力 +10',
  },
  kikoku_mask_good: {
    id: 'kikoku_mask_good',
    name: '不動の捕手面',
    category: 'passive',
    desc: 'どんな球にも、まばたきしない面。試合で、相手の長打力 -10',
    note: 'どんな球にも、まばたきしない面。',
    effect: '相手の長打力 -10',
  },
  kikoku_cap_good: {
    id: 'kikoku_cap_good',
    name: '風除けの戦闘帽',
    category: 'passive',
    desc: '雪も日差しも防ぐ、厚い帽子。主人公が病気にかかる確率が半分',
    note: '雪も日差しも防ぐ、厚い帽子。',
    effect: '主人公が病気にかかる確率が半分',
  },
  kikoku_canteen_good: {
    id: 'kikoku_canteen_good',
    name: '満々たる水筒',
    category: 'passive',
    desc: '不思議と、いつも満ちている水筒。ツキが減るのを、15%で防ぐ',
    note: '不思議と、いつも満ちている水筒。',
    effect: 'ツキが減るのを、15%で防ぐ',
  },

  // ===== 鬼哭島（きこくじま）マイナス系（curse）=====
  kikoku_ball_bad: {
    id: 'kikoku_ball_bad',
    name: '黒塗りの白球',
    category: 'curse',
    desc: '不吉な黒塗りの球。試合で、相手の巧打 +6',
    note: '不吉な黒塗りの球。',
    effect: '相手の巧打 +6',
  },
  kikoku_glove_bad: {
    id: 'kikoku_glove_bad',
    name: '黴びた革手袋',
    category: 'curse',
    desc: '湿気で黴びた手袋。試合で、守備 -10',
    note: '湿気で黴びた手袋。',
    effect: '守備 -10',
  },
  kikoku_boots_bad: {
    id: 'kikoku_boots_bad',
    name: '底抜けの軍靴',
    category: 'curse',
    desc: '底の抜けた軍靴。任務の成功率 -5%。爆弾もよけにくい',
    note: '底の抜けた軍靴。',
    effect: '成功率 -5%、爆弾をよけにくい',
  },
  kikoku_band_bad: {
    id: 'kikoku_band_bad',
    name: '灰の布巻き',
    category: 'curse',
    desc: '気力が抜ける灰色の布巻き。試合で、味方の巧打 -6・長打力 -8',
    note: '気力が抜ける灰色の布巻き。',
    effect: '味方の巧打 -6・長打力 -8',
  },
  kikoku_bat_bad: {
    id: 'kikoku_bat_bad',
    name: 'ひび割れた木棒',
    category: 'curse',
    desc: '芯の割れた木棒。試合で、味方の長打力 -10',
    note: '芯の割れた木棒。',
    effect: '味方の長打力 -10',
  },
  kikoku_mask_bad: {
    id: 'kikoku_mask_bad',
    name: '歪んだ捕手面',
    category: 'curse',
    desc: '金網が曲がり、前がよく見えない。試合で、相手の長打力 +10',
    note: '金網が曲がり、前がよく見えない。',
    effect: '相手の長打力 +10',
  },
  kikoku_cap_bad: {
    id: 'kikoku_cap_bad',
    name: '虫食いの戦闘帽',
    category: 'curse',
    desc: '穴だらけで、風が通る帽子。主人公が病気にかかる確率が1.5倍',
    note: '穴だらけで、風が通る帽子。',
    effect: '主人公が病気にかかる確率が1.5倍',
  },
  kikoku_canteen_bad: {
    id: 'kikoku_canteen_bad',
    name: '底漏れの水筒',
    category: 'curse',
    desc: '水も運も、こぼれていく水筒。ツキが減るとき、15%でもう1つ減る',
    note: '水も運も、こぼれていく水筒。',
    effect: 'ツキが減るとき、15%でもう1つ減る',
  },

  // ===== 戦線の食べ物・体力や士気の物・治す物（使う処理は ration_use.js）=====
  ...RATION_DEFS,

  // ===== 怪異ルートの札（kaii.js）=====
  tag_307: {
    id: 'tag_307',
    name: '三〇七札',
    category: 'passive',
    desc: '名はなく、番号だけの錆びた認識票。なぜか、鬼哭島の小屋が頭に浮かぶ。',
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
export function useItem(state, itemId, rng = Math.random) {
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
  const smoke = def.isTobacco ? drawTobacco(def, rng) : null;

  if (smoke) {
    dMorale = smoke.effect.morale || 0;
    dStamina = smoke.effect.stamina || 0;
    dLuck = smoke.effect.luck || 0;
    msg = `${def.name}を一服した。${smoke.desc}`;
  } else {
    const food = eatFood(state, itemId);
    if (!food) return { ok: false, msg: '効果が見つかりません。' };
    dStamina = food.stamina;
    dLuck = food.luck;
    msg = `${food.text}体力${signed(dStamina)}${dLuck ? ` / ツキ${signed(dLuck)}` : ''}`;
  }

  // ステータス反映
  const stamina = state.stamina ?? 50;
  const lowest = Math.min(stamina, LOWEST_STAMINA);
  state.stamina = Math.max(lowest, Math.min(100, stamina + dStamina));
  state.luck = Math.max(0, Math.min(FULL_LUCK, (state.luck ?? 0) + dLuck));
  state.morale = Math.max(0, Math.min(100, (state.morale ?? 50) + dMorale));

  // 数量を減らし、0になったらリストから削除
  entry.qty -= 1;
  if (entry.qty <= 0) {
    state.items = state.items.filter((it) => it.id !== itemId);
  }

  // タバコならインサート演出用データも返す
  if (smoke) {
    if (smoke.moods) state.smokeMoods = [...new Set([...(state.smokeMoods ?? []), ...smoke.moods])];
    state.activeSmoke = {
      id: def.id,
      name: def.name,
      line: smoke.smokeLine,
      desc: smoke.desc,
    };
    state.screen = 'smoke_insert';
    return { ok: true, msg, smoke: state.activeSmoke };
  }

  return { ok: true, msg };
}
