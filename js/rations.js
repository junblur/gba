// 戦線の食べ物・体力や士気の物・治す物の一覧。items.js の ITEM_DEFS に入る。使ったときの処理は ration_use.js、見つけ方は ration_find.js
// kind は道具袋での種類、verb は使うボタンの文字。gains は変わる数字
// risk は { chance, gains, text }。その確率で、gains の代わりになる
const DEFS = {
  // 戦線ごとの食べ物
  frozen_potato: { name: '凍み芋', kind: 'food', desc: '体力+15。凍って甘くなった芋', gains: { stamina: 15 } },
  dried_cod: { name: '干し鱈', kind: 'food', desc: '体力+10・食糧+5', gains: { stamina: 10, food: 5 } },
  millet_dango: { name: '黍団子', kind: 'food', desc: '体力+12・士気+3', gains: { stamina: 12, morale: 3 } },
  dried_apricot: { name: '干し杏', kind: 'food', desc: '体力+8・ツキ+1', gains: { stamina: 8, luck: 1 } },
  coconut: { name: 'ヤシの実', kind: 'food', desc: '体力+15。中の水も飲める', gains: { stamina: 15 } },
  green_banana: { name: '青いバナナ', kind: 'food', desc: '体力+20。2割で腹痛になり、逆に体力-5', gains: { stamina: 20 }, risk: { chance: 0.2, gains: { stamina: -5 }, text: '青すぎた！ 腹が痛い……。' } },
  dried_fish: { name: '磯の干物', kind: 'food', desc: '体力+10・士気+3', gains: { stamina: 10, morale: 3 } },
  glowing_mushroom: { name: '光る茸', kind: 'food', desc: '半々で、体力+30か体力-10', gains: { stamina: 30 }, risk: { chance: 0.5, gains: { stamina: -10 }, text: '光る茸を食べた。腹の中が、光っている……。' } },
  // どこでも見つかる物
  brown_sugar: { name: '黒砂糖の塊', kind: 'food', desc: '体力+15', gains: { stamina: 15 } },
  tonic: { name: '滋養酒', kind: 'care', verb: '飲む', desc: '体力+40。めったに手に入らない', gains: { stamina: 40 } },
  hardtack: { name: '乾パンの缶', kind: 'food', verb: '開ける', desc: '食糧+10', gains: { food: 10 } },
  sake: { name: '一升瓶', kind: 'care', verb: '飲む', desc: '士気+15・体力-5', gains: { morale: 15, stamina: -5 } },
  home_letter: { name: '故郷の手紙', kind: 'rare', verb: '読む', desc: '士気+10。読むたびに文が変わる', gains: { morale: 10 }, isLetter: true },
  bitter_pills: { name: '苦い丸薬', kind: 'care', verb: '飲む', desc: '隊員1人の病気を治す', cures: 'illness' },
  bandage: { name: '晒の包帯', kind: 'care', verb: '巻く', desc: '隊員1人の負傷を治す', cures: 'injury' },
  paradise_herb: { name: '極楽草', kind: 'rare', verb: '飲む', desc: '何が起きるかわからない。たぶん、良いこと', isMystery: true },
};

export const RATION_DEFS = Object.fromEntries(Object.entries(DEFS).map(([id, def]) => [id, { id, category: 'consumable', isRation: true, ...def }]));

// 故郷の手紙の文。読むたびに、上から順に替わる
export const LETTERS = [
  '柿の木に、今年も実がなりました。あなたの分は、残してあります。',
  '畑は、心配いりません。ごはんは、ちゃんと食べていますか。',
  '裏の猫が、子を五匹も産みました。一匹、あなたに似ています。',
  '雨どいが、壊れたままです。帰ったら、直してくださいね。',
  '字がうまくなったと、ほめられました。つぎは、いつ帰りますか。',
];
