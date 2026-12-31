// 番付。これまでの試合の成績（player_record.js）で、部隊の隊員を順位に並べる。試合の計算には影響しない。
// 物語の試合は6つだけなので、少ない打席でも意味のある指標と、ひと目で分かる指標だけを選んである
import { averageText, eraText, onBaseOf, platesOf, rateText, sluggingOf, totalOf, whipOf, winsAdded } from './player_record.js';

const NINE = 9;
export const REGULATION = { atBats: 2, outs: 3 }; // 割合の番付に載るための、部隊の1試合あたりの打数と、とったアウトの数
const MAX_ROWS = 10;
const TITLES = ['横綱', '大関', '関脇', '小結'];
const DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

const bat = (key) => ({ batting }) => batting[key];
const arm = (key) => ({ pitching }) => pitching[key];
const hasPlates = ({ batting }, games) => batting.atBats > 0 && platesOf(batting) >= games * REGULATION.atBats;
const hasInnings = ({ pitching: { outs } }, games) => outs > 0 && outs >= games * REGULATION.outs;
const [BAT_RULE, ARM_RULE] = [`1試合平均${REGULATION.atBats}打席から`, `1試合平均${REGULATION.outs / 3}回から`];
const ratio = (of) => ({ value: ({ batting }) => of(batting), text: ({ batting }) => rateText(of(batting)), isMet: (total, games) => hasPlates(total, games) && of(total.batting) > 0, rule: BAT_RULE });
const opsOf = (line) => onBaseOf(line) + sluggingOf(line);

export const GROUPS = [{ id: 'bat', name: '打者' }, { id: 'pitch', name: '投手' }, { id: 'all', name: '総合' }];
// value は並べる値（大きいほど上）、text は画面に出す文字、isMet は載る条件（games は、部隊が戦った試合の数）、
// gloss は野球の言葉、note は指標の意味、isFine は「一流」の判を押す目安
export const KINDS = [
  { id: 'average', group: 'bat', name: '打率', gloss: 'AVG', note: '打数のうち、安打を打った割合', ...ratio(({ hits, atBats }) => hits / atBats), text: ({ batting }) => averageText(batting), isFine: (value) => value >= 0.3, fine: '.300以上' },
  { id: 'homers', group: 'bat', name: '本塁打', gloss: 'HR', unit: '本', note: '柵を越えた当たりの数', value: bat('homers') },
  { id: 'runs', group: 'bat', name: '打点', gloss: 'RBI', unit: '点', note: '自分が打って、返した点', value: bat('runs') },
  { id: 'steals', group: 'bat', name: '奪塁', gloss: '盗塁', unit: '個', note: '足で奪った塁の数', value: bat('steals') },
  { id: 'onBase', group: 'bat', name: '出塁率', gloss: 'OBP', note: '塁に出た割合。四球も入る', ...ratio(onBaseOf), isFine: (value) => value >= 0.4, fine: '.400以上' },
  { id: 'slugging', group: 'bat', name: '長打率', gloss: 'SLG', note: '1打数で進んだ塁の数。長打が多いほど高い', ...ratio(sluggingOf), isFine: (value) => value >= 0.5, fine: '.500以上' },
  { id: 'ops', group: 'bat', name: '打撃総合', gloss: 'OPS', note: '出塁率と長打率を足した、打つ力の全部', ...ratio(opsOf), isFine: (value) => value >= 0.8, fine: '.800以上' },
  { id: 'far', group: 'bat', name: '飛距離', gloss: '最長', unit: '米', note: 'いちばん遠くへ飛んだ本塁打', value: ({ far = 0 }) => far },
  { id: 'era', group: 'pitch', name: '防御率', gloss: 'ERA', note: '9回投げたら、何点取られるか。小さいほど上', rule: ARM_RULE, value: ({ pitching: { earned, outs } }) => -(earned * NINE * 3) / outs, text: ({ pitching }) => eraText(pitching), isMet: hasInnings, isFine: (value) => value >= -2.5, fine: '2.50以下' },
  { id: 'wins', group: 'pitch', name: '勝利', gloss: '勝ち投手', unit: '勝', note: '勝ち越した時に投げていた投手につく', value: arm('wins') },
  { id: 'saves', group: 'pitch', name: '救援', gloss: 'セーブ', unit: '回', note: '小さなリードを、最後まで守りきった数', value: arm('saves') },
  { id: 'strikeouts', group: 'pitch', name: '奪三振', gloss: 'K', unit: '個', note: '三振を奪った数', value: arm('strikeouts') },
  { id: 'whip', group: 'pitch', name: '許走者', gloss: 'WHIP', unit: '人', note: '1回に、何人の走者を出すか。小さいほど上', rule: ARM_RULE, value: ({ pitching }) => -whipOf(pitching), text: ({ pitching }) => whipOf(pitching).toFixed(2), isMet: hasInnings, isFine: (value) => value > -1, fine: '1.00未満' },
  { id: 'innings', group: 'pitch', name: '投球回', gloss: 'IP', unit: '回', note: '投げた長さ。部隊を支えた数', value: arm('outs'), text: ({ pitching: { outs } }) => `${Math.floor(outs / 3)}${['', '⅓', '⅔'][outs % 3]}` },
  { id: 'worth', group: 'all', name: '勝利貢献', gloss: 'WAR風', unit: '勝', note: '打つ・走る・投げるを合わせて、部隊の勝ちをどれだけ増やしたか。守りは入らない', value: winsAdded, text: (total) => winsAdded(total).toFixed(2), isMet: (total) => winsAdded(total) >= 0.005 },
];

const titleOf = (index) => TITLES[index] ?? `前頭${DIGITS[index - TITLES.length + 1]}`;

// { kind, games, rows: [{ member, title, text, isFine }] }。同じ値なら同じ位になり、次の人は、その人数だけ下がる
export function rankTeam(team = [], kindId = KINDS[0].id) {
  const kind = KINDS.find(({ id }) => id === kindId) ?? KINDS[0];
  const totals = team.map((member) => ({ member, total: totalOf(member) }));
  const games = Math.max(0, ...totals.map(({ total }) => total.games));
  const isMet = kind.isMet ?? ((total) => kind.value(total) > 0);
  const textOf = (total) => (kind.text ? kind.text(total) : String(kind.value(total)));
  const listed = totals.filter(({ total }) => isMet(total, games)).map(({ member, total }) => ({ member, total, value: kind.value(total), text: textOf(total) })).sort((a, b) => b.value - a.value || b.total.games - a.total.games);
  const rows = listed.slice(0, MAX_ROWS).map(({ member, value, text }) => ({
    member, title: titleOf(listed.findIndex((other) => other.text === text)), text, isFine: Boolean(kind.isFine?.(value)),
  }));
  return { kind, games, rows };
}
