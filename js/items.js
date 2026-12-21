/**
 * 道具マスター（consumable: 使い切り / passive: 永続 / curse: マイナス）
 */
export const ITEM_DEFS = {
  // ===== タバコ5種（使い切り・一服インサートあり） =====
  kinshi: {
    id: 'kinshi',
    name: '金鵄（きんし）',
    category: 'consumable',
    isTobacco: true,
    desc: '一番広く行き渡っていた大衆タバコ。体力+10／士気+6',
    smokeLine: '「……辛いが、この一服で少し気が紛れるな。」',
    effect: (s) => {
      s.stamina = Math.min(100, (s.stamina ?? 0) + 10);
      s.morale = Math.min(100, (s.morale ?? 0) + 6);
    },
  },
  asahi: {
    id: 'asahi',
    name: '朝日（あさひ）',
    category: 'consumable',
    isTobacco: true,
    desc: '口付紙巻タバコ。少し良い配給品。体力+12／士気+8／経験点+3',
    smokeLine: '「口付の紙が懐かしい……内地の朝を思い出すな。」',
    effect: (s) => {
      s.stamina = Math.min(100, (s.stamina ?? 0) + 12);
      s.morale = Math.min(100, (s.morale ?? 0) + 8);
      s.points = (s.points ?? 0) + 3;
    },
  },
  shikishima: {
    id: 'shikishima',
    name: '敷島（しきしま）',
    category: 'consumable',
    isTobacco: true,
    desc: '上質な口付タバコ。将校クラスに人気。体力+15／士気+10／評価+3',
    smokeLine: '「うまい……まるで将校にでもなった気分だ。」',
    effect: (s) => {
      s.stamina = Math.min(100, (s.stamina ?? 0) + 15);
      s.morale = Math.min(100, (s.morale ?? 0) + 10);
      s.rating = Math.min(100, (s.rating ?? 0) + 3);
    },
  },
  hikari: {
    id: 'hikari',
    name: '光（ひかり）',
    category: 'consumable',
    isTobacco: true,
    desc: '人気の高級タバコ。特配品。体力+18／ツキ+1／士気+10',
    smokeLine: '「紫煙の向こうに、少しだけ運気が戻った気がした。」',
    effect: (s) => {
      s.stamina = Math.min(100, (s.stamina ?? 0) + 18);
      s.luck = Math.min(10, (s.luck ?? 0) + 1);
      s.morale = Math.min(100, (s.morale ?? 0) + 10);
    },
  },
  homare: {
    id: 'homare',
    name: '誉（ほまれ）',
    category: 'consumable',
    isTobacco: true,
    desc: '軍隊専用の希少な恩賜品。体力+25／ツキ+2／士気+15',
    smokeLine: '「……ありがたい。この一服、絶対に生き残って返す。」',
    effect: (s) => {
      s.stamina = Math.min(100, (s.stamina ?? 0) + 25);
      s.luck = Math.min(10, (s.luck ?? 0) + 2);
      s.morale = Math.min(100, (s.morale ?? 0) + 15);
    },
  },

  // ===== その他の使い切り =====
  sweet_potato: {
    id: 'sweet_potato',
    name: '芋掘りのサツマイモ',
    category: 'consumable',
    isTobacco: false,
    desc: 'ほくほくの芋。体力+25／食糧+15',
    effect: (s) => {
      s.stamina = Math.min(100, (s.stamina ?? 0) + 25);
      s.food = Math.min(100, (s.food ?? 0) + 15);
    },
  },
  hardtack: {
    id: 'hardtack',
    name: '乾パン',
    category: 'consumable',
    isTobacco: false,
    desc: '携帯用の堅いパン。体力+15／食糧+10',
    effect: (s) => {
      s.stamina = Math.min(100, (s.stamina ?? 0) + 15);
      s.food = Math.min(100, (s.food ?? 0) + 10);
    },
  },

  // ===== 永続効果（消えない） =====
  fan: { id: 'fan', name: '軍用扇子', category: 'passive', desc: '南方戦線での体力消耗が少し抑えられる（所持中は永続）' },
  charm: { id: 'charm', name: '千人針のお守り', category: 'passive', desc: '爆撃イベントが少し起きにくくなる（所持中は永続）' },
  glove: { id: 'glove', name: '特製グラブ', category: 'passive', desc: '御前試合で守備が少し安定する（所持中は永続）' },

  // ===== マイナス効果 =====
  cursed_doll: { id: 'cursed_doll', name: '呪いの人形', category: 'curse', desc: '持っている間、たまにツキが下がる…' },
};

/**
 * 初期持ち物（挙動確認用：金鵄を1本所持）
 */
export function createInitialItems() {
  return [{ id: 'kinshi', qty: 1 }];
}

/**
 * 道具を使う（タバコの場合は一服インサート画面へ遷移）
 */
export function useItem(state, itemId) {
  state.items = Array.isArray(state.items) ? state.items : [];
  const entry = state.items.find((it) => it.id === itemId);
  const def = ITEM_DEFS[itemId];
  if (!entry || !def || def.category !== 'consumable') return state;

  if (typeof def.effect === 'function') def.effect(state);

  entry.qty -= 1;
  if (entry.qty <= 0) {
    state.items = state.items.filter((it) => it.id !== itemId);
  }

  if (def.isTobacco) {
    state.activeSmoke = { id: def.id, name: def.name, line: def.smokeLine, desc: def.desc };
    state.screen = 'smoke_insert';
    state.message = `${def.name} に火をつけた……`;
  } else {
    state.message = `${def.name} を使った！`;
  }
  return state;
}
