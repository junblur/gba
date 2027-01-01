// 戦線の食べ物・体力や士気の物・治す物・備え・珍品の一覧。items.js の ITEM_DEFS に入る。使ったときの処理は ration_use.js（珍品は curio_use.js、備えは gear.js）、見つけ方は ration_find.js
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
  sergeant_yokan: { name: '軍曹の羊羹', kind: 'food', desc: '体力+30・ツキ+1。3割でばれて、士気-10', gains: { stamina: 30, luck: 1 }, risk: { chance: 0.3, gains: { stamina: 30, luck: 1, morale: -10 }, text: '軍曹にばれた！ 隊じゅうが、どなられた……。' } },
  // 珍品
  nameless_can: { name: '名無しの缶詰', kind: 'rare', verb: '開ける', desc: '札がない。中身は、開けてのお楽しみ' },
  bent_bugle: { name: '音痴な喇叭', kind: 'rare', verb: '吹く', desc: '半々で、士気+20か士気-5', gains: { morale: 20 }, risk: { chance: 0.5, gains: { morale: -5 }, text: '音が、外れた……。みんなの力が抜けた。' } },
  comedy_script: { name: '漫才の台本', kind: 'rare', verb: '渡す', desc: 'ガスパルが読む。大ウケなら士気+20、すべると-5' },
  prototype: { name: '博士の試作品', kind: 'rare', verb: '押す', desc: '何が起きるかは、博士も知らない' },
  comfort_bag: { name: '慰問袋', kind: 'rare', verb: '開ける', desc: '別の道具が、1つ出てくる' },
  secret_book: { name: '撃球奥義書', kind: 'rare', verb: '読む', desc: '読んだ者は、球の極意をさずかるという' },
  kujo_tea: { name: '九条の茶葉', kind: 'rare', verb: '飲む', desc: 'ツキ+2。棚の「気配」が、10減る', isKujoTea: true }, // 怪異ルートでだけもらう（kaii.js の TEA_LEAF）
};

// 備え。使っておくと、あとで効く（gear.js）。span は、いつまで効くか（weeks＝weeks の週数・mission＝次の任務・match＝次の試合・den＝賭場で使う）
const GEARS = {
  old_map: { name: '古びた地図', verb: '開く', desc: '次の任務の成功率+10%', span: 'mission', text: '目印を、頭に入れた。' },
  oil_coat: { name: '油紙の外套', verb: '配る', desc: '2週のあいだ、誰も病気にならない', span: 'weeks', weeks: 2, text: '全員で、外套を着こんだ。' },
  thousand_stitches: { name: '千人針', verb: '巻く', desc: '2週のあいだ、爆撃の直撃の傷が半分', span: 'weeks', weeks: 2, text: '腹に、しっかり巻いた。' },
  headband: { name: '必勝鉢巻', verb: '締める', desc: '次の試合で、味方の巧打+4', span: 'match', buff: { meet: 4 }, text: '全員で、鉢巻を締めた。' },
  rosin_bag: { name: '松脂の袋', verb: '配る', desc: '次の試合で、味方の制球+6', span: 'match', buff: { control: 6 }, text: '投手に、松脂を配った。' },
  plum_jar: { name: '梅干の壺', verb: '配る', desc: '次の試合で、投手の持久力+10', span: 'match', buff: { staminaStat: 10 }, text: '投手に、梅干を配った。' },
  spirit_charm: { name: '式神ノ札', verb: '放つ', desc: '次の試合で、相手全員の調子が1つ下がる。ツキ-1', span: 'match', luck: -1, text: '札が、敵陣へ飛んでいった……。ツキ-1' },
  smelly_sock: { name: '平田の靴下', desc: '狐の鼻が鈍る。7が出ても、1回だけ振り直せる', span: 'den' },
  fried_tofu: { name: '油揚げ', desc: '賭場の入場と、最初の1勝負が無料', span: 'den' },
};

const complete = (defs, more = {}) => Object.fromEntries(Object.entries(defs).map(([id, def]) => [id, { id, category: 'consumable', isRation: true, ...more, ...def }]));
export const GEAR_DEFS = complete(GEARS, { kind: 'gear' });
export const RATION_DEFS = { ...complete(DEFS), ...GEAR_DEFS };

// 故郷の手紙の文。読むたびに、上から順に替わる
export const LETTERS = [
  '柿の木に、今年も実がなりました。あなたの分は、残してあります。',
  '畑は、心配いりません。ごはんは、ちゃんと食べていますか。',
  '裏の猫が、子を五匹も産みました。一匹、あなたに似ています。',
  '雨どいが、壊れたままです。帰ったら、直してくださいね。',
  '字がうまくなったと、ほめられました。つぎは、いつ帰りますか。',
];
