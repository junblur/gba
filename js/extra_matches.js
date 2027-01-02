// 番外試合。正式な6試合（royal_match.js の ROYAL_MATCH_SCHEDULE）とは別に、物語だけで行う。勝ち抜き戦と、ほかの部隊との対戦には出さない
// metEvent の話（events.js）を見た人だけが、その週に試合をする。enemyPower と shownPower は、正式な試合と同じ意味。強さは、勝率が第5戦と第6戦の間になるように決めた（自動で700試合ずつ。第5戦52%・この試合33%・第6戦23%）
export const EXTRA_MATCHES = [
  { week: 180, title: '番外試合', enemyTeam: '海王団', enemyPower: 88, shownPower: 59, metEvent: 'pirate' },
  { week: 132, title: '特別戦', enemyTeam: '灰燼特攻飛行隊', enemyPower: 82, shownPower: 57, metEvent: 'ember' }, // 出会いの話（ember）ができるまでは、起きない
  { week: 90, title: '特別戦', enemyTeam: '密林義勇団', enemyPower: 68, shownPower: 55, metEvent: 'jungle' }, // 出会いの話（jungle）ができるまでは、起きない
];

// これまでの話で、行うと決まった番外試合
export const openExtraMatches = ({ eventCounts }) => EXTRA_MATCHES.filter(({ metEvent }) => (eventCounts?.[metEvent] ?? 0) > 0);
export const extraMatchOf = (state) => openExtraMatches(state).find(({ week }) => week === state.week) ?? null;
