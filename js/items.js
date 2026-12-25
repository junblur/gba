// js/items.js
// 道具袋・配給タバコ・食べ物・勲章・鬼哭島アイテム定義と使用ロジック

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
    desc: '士気+20・ツキ+3。弱点・病癖（赤）の影響を一時抑止',
    smokeLine: '「……よし、まだ戦える。」',
    effect: { morale: 20, luck: 3, clearRedBuffTurns: 2 },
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
    desc: '体力+20 / ツキ+5（ツキ50以下ならさらに+10）',
  },
  fruit: {
    id: 'fruit',
    name: 'くだもの',
    category: 'consumable',
    desc: '体力+10 / ツキ+5',
  },
  field_crop: {
    id: 'field_crop',
    name: 'はたけの作物',
    category: 'consumable',
    desc: '体力+12 / ツキ+2（102週以降は50%で農民に撃たれる）',
  },
  lizard: {
    id: 'lizard',
    name: 'トカゲ',
    category: 'consumable',
    desc: '体力+6 / ツキ上昇（週数で変化）',
  },
  rat: {
    id: 'rat',
    name: 'ネズミ',
    category: 'consumable',
    desc: '体力・ツキ回復（週数・回数で変化）',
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
    desc: '鬼哭島で見つけた白球。球威・調子が上向きやすい',
  },
  kikoku_glove_good: {
    id: 'kikoku_glove_good',
    name: '馴染みの革手袋',
    category: 'passive',
    desc: 'よく手に馴染む革手袋。守備・捕球が安定する',
  },
  kikoku_boots_good: {
    id: 'kikoku_boots_good',
    name: '韋駄天の軍靴',
    category: 'passive',
    desc: '異様に軽い軍靴。走力・退却率が上がる',
  },
  kikoku_band_good: {
    id: 'kikoku_band_good',
    name: '紅の布巻き',
    category: 'passive',
    desc: '気合が宿る布巻き。打撃・士気が上がる',
  },
  kikoku_bat_good: {
    id: 'kikoku_bat_good',
    name: '業物の樫木棒',
    category: 'passive',
    desc: 'よく飛ぶ樫の木棒。長打率・長打力が上がる',
  },

  // ===== 鬼哭島（きこくじま）マイナス系（curse）=====
  kikoku_ball_bad: {
    id: 'kikoku_ball_bad',
    name: '黒塗りの白球',
    category: 'curse',
    desc: '不吉な黒塗りの球。失投が増えやすい',
  },
  kikoku_glove_bad: {
    id: 'kikoku_glove_bad',
    name: '黴びた革手袋',
    category: 'curse',
    desc: '湿気で黴びた手袋。落球・エラーが増えやすい',
  },
  kikoku_boots_bad: {
    id: 'kikoku_boots_bad',
    name: '底抜けの軍靴',
    category: 'curse',
    desc: '底の抜けた軍靴。走力・回避率が下がる',
  },
  kikoku_band_bad: {
    id: 'kikoku_band_bad',
    name: '灰の布巻き',
    category: 'curse',
    desc: '気力が抜ける灰色の布巻き。士気・打撃が下がる',
  },
  kikoku_bat_bad: {
    id: 'kikoku_bat_bad',
    name: 'ひび割れた木棒',
    category: 'curse',
    desc: '芯の割れた木棒。打球が飛びにくくなる',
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
    const w = state.week || 1;
    switch (itemId) {
      case 'onigiri':
        dStamina = 20;
        msg = `平田の握り飯を食べた。体力+${dStamina}`;
        break;
      case 'enemy_ration':
        dStamina = 20;
        dLuck = 1 + ((state.luck ?? 2) <= 2 ? 1 : 0);
        msg = `携帯食料を食べた。体力+${dStamina} / ツキ+${dLuck}`;
        break;
      case 'fruit':
        dStamina = 10;
        dLuck = 5;
        msg = `くだものを食べた。体力+${dStamina} / ツキ+${dLuck}`;
        break;
      case 'field_crop':
        if (w >= 102 && Math.random() < 0.5) {
          dStamina = -2;
          dLuck = -3;
          msg = `はたけの農民に撃たれた！体力${dStamina} / ツキ${dLuck}`;
        } else {
          dStamina = 12;
          dLuck = 2;
          msg = `はたけで作物を失敬した。体力+${dStamina} / ツキ+${dLuck}`;
        }
        break;
      case 'lizard':
        dStamina = 6;
        dLuck = w <= 61 ? 1 : w <= 121 ? 2 : 3;
        msg = `トカゲを焼いて食べた。体力+${dStamina} / ツキ+${dLuck}`;
        break;
      case 'rat': {
        state.eventCounts.rat = (state.eventCounts.rat || 0) + 1;
        const n = state.eventCounts.rat;
        if (w <= 101) {
          dStamina = n === 1 ? 2 : 4;
          dLuck = n === 1 ? 1 : 2;
        } else if (w <= 151) {
          dStamina = 7;
          dLuck = 4;
        } else {
          dStamina = 7;
          dLuck = 5;
        }
        msg = `ネズミを食べた（${n}回目）。体力+${dStamina} / ツキ+${dLuck}`;
        break;
      }
      case 'slug': {
        state.eventCounts.slug = (state.eventCounts.slug || 0) + 1;
        const n = state.eventCounts.slug;
        if (w <= 141) {
          dStamina = n === 1 ? 1 : 2;
          dLuck = n === 1 ? -2 : 1;
        } else if (w <= 171) {
          dStamina = 1;
          dLuck = 2;
        } else {
          dStamina = 1;
          dLuck = 4;
        }
        const luckSign = dLuck >= 0 ? `+${dLuck}` : `${dLuck}`;
        msg = `なめくじを飲み込んだ（${n}回目）。体力+${dStamina} / ツキ${luckSign}`;
        break;
      }
      default:
        return { ok: false, msg: '効果が見つかりません。' };
    }
  }

  // ステータス反映
  state.stamina = Math.max(0, Math.min(100, (state.stamina ?? 50) + dStamina));
  state.luck = Math.max(0, Math.min(100, (state.luck ?? 50) + dLuck));
  state.morale = Math.max(0, Math.min(100, (state.morale ?? 50) + dMorale));

  // 数量を減らし、0になったらリストから削除
  entry.qty -= 1;
  if (entry.qty <= 0) {
    state.items = state.items.filter((it) => it.id !== itemId);
  }

  // タバコならインサート演出用データも返す
  if (def.isTobacco) {
    state.activeSmoke = {
      name: def.name,
      line: def.smokeLine,
      desc: def.desc,
    };
    state.screen = 'smoke_insert';
    return { ok: true, msg, smoke: state.activeSmoke };
  }

  return { ok: true, msg };
}
