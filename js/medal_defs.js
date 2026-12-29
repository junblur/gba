// 勲章の表。名前・もらえる条件・効き目・勲記の文。決まりは medals.js、授与の会話は medal_scenes.js、勲記の画面は ui_medal.js
// 並びは、絵（tools/art/medal_shapes.py の MEDALS）と同じ順にする
// goal: { count: 数えるもの（state.medalCounts の名前）, at: この回数で授かる }。回数を変えたら、reason の漢数字と会話の数も直す
// war: 任務の成功率（success）・爆弾のよけやすさ（bombAvoid）・帰還のたびの体力と士気（homeStamina・homeMorale）
// buff: 物語の試合で、味方に足す数
const HEADQUARTERS = '大本営　九条司 少佐';

export const MEDALS = {
  medal_silver: {
    name: '銀糸勲章',
    hint: '百週の任務を生き抜いて、司令本部へ帰る',
    desc: '任務の成功率 +3%、帰還の体力回復 +5',
    afterWeek: 100,
    war: { success: 0.03, homeStamina: 5 },
    to: '黒田 軍曹',
    reason: ['百週ノ任務ニ耐ヘ', '隊ヲ保チタル功ニ依リ', '之ヲ授与ス'],
    effects: ['士気 +20', '任務の成功率 +3%', '帰還のときの体力回復 +5'],
    from: HEADQUARTERS,
  },
  medal_gold: { // 最終戦のあとの点呼（final_scenes.js）で、天城が渡す
    name: '金糸勲章',
    hint: '二百週の最後に、全員で帰る',
    desc: '特殊能力「生還勲章」を覚える',
    to: '{hero} 二等兵',
    reason: ['全員で、帰った。'],
    effects: ['特殊能力「生還勲章」を覚える', '次の主人公にも受け継がれる'],
    from: '帝国選抜隊　天城 中尉',
  },
  medal_curve: {
    name: '曲日章',
    hint: '御前試合で、たくさん三振を奪う',
    desc: '味方の投手の制球 +3',
    goal: { count: 'strikeouts', at: 20 },
    buff: { control: 3 },
    to: '泉水 一等兵',
    reason: ['部隊通算二十ノ', '三振ヲ奪ヒタル功ニ依リ', '之ヲ授与ス'],
    effects: ['味方の投手の制球 +3'],
    from: HEADQUARTERS,
  },
  medal_flower: {
    name: '球花章',
    hint: '御前試合で、何度も勝つ',
    desc: '味方の巧打 +3',
    goal: { count: 'wins', at: 4 },
    buff: { meet: 3 },
    to: '佐伯 一等兵',
    reason: ['御前試合ニ於テ', '四勝ヲ挙ゲタル功ニ依リ', '之ヲ授与ス'],
    effects: ['味方の巧打 +3'],
    from: HEADQUARTERS,
  },
  medal_cannon: {
    name: '随砲章',
    hint: '御前試合で、本塁打を重ねる',
    desc: '味方の長打力 +4',
    goal: { count: 'homers', at: 4 },
    buff: { power: 4 },
    to: 'ガスパル 補給兵',
    reason: ['部隊通算四本ノ', '本塁打ヲ放チタル功ニ依リ', '之ヲ授与ス'],
    effects: ['味方の長打力 +4'],
    from: HEADQUARTERS,
  },
  medal_march: {
    name: '従球記章',
    hint: '任務を、何度も成功させる',
    desc: '任務の成功率 +1%',
    goal: { count: 'missions', at: 50 },
    war: { success: 0.01 },
    to: '堰口 一等兵',
    reason: ['任務ヲ果タスコト', '五十回ニ及ビタル功ニ依リ', '之ヲ授与ス'],
    effects: ['任務の成功率 +1%'],
    from: HEADQUARTERS,
  },
  medal_bandage: {
    name: '生痍記章',
    hint: '爆弾の直撃を、続けてかわす',
    desc: '爆弾の当たる確率 -3ポイント',
    goal: { count: 'dodges', at: 10 },
    war: { bombAvoid: 0.03 },
    to: '平田 二等兵',
    reason: ['爆弾ノ直撃ヲ', '十回続ケテ避ケタルニ依リ', '之ヲ授与ス'],
    effects: ['爆弾の当たる確率 -3ポイント'],
    from: HEADQUARTERS,
  },
  medal_unit: {
    name: '絢爛部隊賞',
    hint: '一癖ある仲間を、全員そろえる',
    desc: '帰還のたび士気 +5、試合で味方の巧打・制球 +2',
    members: ['hirata', 'kuroda', 'saeki', 'gaspar', 'unique_pitcher', 'unique_shortstop', 'hayase', 'washio', 'teim', 'touji', 'akai_1', 'akai_2', 'akai_3'],
    war: { homeMorale: 5 },
    buff: { meet: 2, control: 2 },
    to: '第一補給隊 一同',
    reason: ['一癖アル者十三名ヲ', '一隊ニ揃ヘタル功ニ依リ', '之ヲ授与ス'],
    effects: ['帰還のたび、士気 +5', '試合で味方の巧打・制球 +2'],
    from: HEADQUARTERS,
  },
};

export const GOLD_MEDAL = 'medal_gold';
// 司令本部で授かる勲章。先に書いたものから、1回の帰還に1つずつ。medal_scenes.js の会話と同じ順
export const AWARDS = Object.keys(MEDALS).filter((id) => id !== GOLD_MEDAL);

// 道具袋に入る形（ITEM_DEFS に入る）
export const MEDAL_ITEMS = Object.fromEntries(Object.entries(MEDALS)
  .map(([id, { name, desc }]) => [id, { id, name, category: 'passive', isMedal: true, desc }]));
