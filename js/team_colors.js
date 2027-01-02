// 対戦相手のユニフォームの色と、帽子のマーク。自軍は夏帽の軍服なので、ここには入れない。
// 軍服の色（黄土色・緑）は、自軍と見分けにくいので使わない。
import { COLOR_ROLES } from './rival_art.js';

// マークは # がマークの色。横は奇数にする
const MARKS = {
  bolt: ['...###.', '..###..', '.######', '...###.', '..###..', '.###...', '.#.....'],
  peak: ['....#....', '...###...', '..#####..', '..##.##..', '.###.###.', '#########'],
  gear: ['..#.#.#..', '.#######.', '.##...##.', '###...###', '.##...##.', '.#######.', '..#.#.#..'],
  shield: ['#######', '###.###', '#.....#', '###.###', '.##.##.', '..###..', '...#...'],
  hammer: ['.#######.', '.#######.', '.#######.', '....#....', '....#....', '....#....', '....#....'],
  planet: ['...###...', '..#####.#', '..######.', '#########', '.######..', '#.#####..', '...###...'],
  flame: ['...#...', '...##..', '.#.###.', '.#####.', '###.###', '##...##', '.##.##.'],
  leaf: ['....##.', '..####.', '.#####.', '.####.#', '.###.##', '..#.##.', '.#.....'],
  crown: ['#...#...#', '##.###.##', '#########', '#########', '.........', '#########'],
};

const TEAMS = {
  // 青と白
  第二遊撃隊: {
    main: '#2f6fd6', mark: MARKS.bolt, markColor: '#ffffff',
    colors: { cap: '#2f6fd6', capShade: '#2256ab', capLight: '#5b95ee', brim: '#1f4a96', brimShade: '#173a78', cloth: '#f6f6f2', clothShade: '#cdd3df', accent: '#2f6fd6', shoe: '#2b3a5c', shoeShade: '#1d2943', sock: '#2f6fd6' },
  },
  // 雪の白と水色
  北嶺守備隊: {
    main: '#7fd4ea', mark: MARKS.peak, markColor: '#2b8fb0',
    colors: { cap: '#f4fafc', capShade: '#c6dde6', capLight: '#ffffff', brim: '#7fd4ea', brimShade: '#58b3cc', cloth: '#a9e1f0', clothShade: '#7cc3d8', accent: '#ffffff', shoe: '#e4eef2', shoeShade: '#b5c8d0', sock: '#58b3cc' },
  },
  // 赤と灰色
  鉄甲連隊: {
    main: '#d5342f', mark: MARKS.gear, markColor: '#f1f1ee',
    colors: { cap: '#d5342f', capShade: '#a52421', capLight: '#f0645c', brim: '#8e1d1b', brimShade: '#701514', cloth: '#c3c7cc', clothShade: '#989ea6', accent: '#d5342f', shoe: '#7c2321', shoeShade: '#591716', sock: '#d5342f' },
  },
  // 紫と金
  近衛独立隊: {
    main: '#7d45b8', mark: MARKS.shield, markColor: '#ffd75a',
    colors: { cap: '#7d45b8', capShade: '#5f3191', capLight: '#a270d8', brim: '#f0bd3a', brimShade: '#cc9726', cloth: '#fbf5e6', clothShade: '#d9cde0', accent: '#7d45b8', shoe: '#4f2a78', shoeShade: '#3a1d5a', sock: '#f0bd3a' },
  },
  // 黒と橙
  黒鉄大隊: {
    main: '#f27a1f', mark: MARKS.hammer, markColor: '#ff8f33',
    colors: { cap: '#34353c', capShade: '#24252b', capLight: '#575964', brim: '#f27a1f', brimShade: '#c95d10', cloth: '#5a5d68', clothShade: '#434650', accent: '#f27a1f', shoe: '#3a3b42', shoeShade: '#292a30', sock: '#f27a1f' },
  },
  // 金と紅
  帝国選抜隊: {
    main: '#c2185b', mark: MARKS.crown, markColor: '#a3124a',
    colors: { cap: '#ffd23f', capShade: '#e0a820', capLight: '#ffe98a', brim: '#c2185b', brimShade: '#981046', cloth: '#fffdf6', clothShade: '#ecd6dd', accent: '#c2185b', shoe: '#c2185b', shoeShade: '#8d0f41', sock: '#ffd23f' },
  },
  // 宇宙の黒と海の青緑。白い靴とベルトは、シャークの服（shark.webp）に合わせる。番外試合の相手
  海王団: {
    main: '#0f8fa3', mark: MARKS.planet, markColor: '#6fe6ee',
    colors: { cap: '#25304e', capShade: '#192139', capLight: '#43527c', brim: '#19a7b8', brimShade: '#0f7d8c', cloth: '#3b404d', clothShade: '#2a2e39', accent: '#e4e9f2', shoe: '#f1f3f9', shoeShade: '#b9c2d9', sock: '#19a7b8' },
  },
  // 灰の白と、飛行服の焦げ茶と、残り火の朱。燃エル男の服（moeruo.webp）に合わせる。番外試合の相手
  灰燼特攻飛行隊: {
    main: '#a4532a', mark: MARKS.flame, markColor: '#e2581e',
    colors: { cap: '#d8d0c2', capShade: '#aaa094', capLight: '#f0eadf', brim: '#e2581e', brimShade: '#b03f12', cloth: '#87603a', clothShade: '#66452a', accent: '#4b342c', shoe: '#54403a', shoeShade: '#3a2a26', sock: '#e2581e' },
  },
  // 葉の緑と、赤い土の色。ラウの服（rau.webp）に合わせる。番外試合の相手
  密林義勇団: {
    main: '#1f7a4a', mark: MARKS.leaf, markColor: '#ffcf5a',
    colors: { cap: '#1f7a4a', capShade: '#145634', capLight: '#45a26d', brim: '#b4502e', brimShade: '#8a3a20', cloth: '#a04a30', clothShade: '#783422', accent: '#3f8a4c', shoe: '#8a4f30', shoeShade: '#643621', sock: '#f2f2f6' },
  },
};
const DEFAULT_TEAM = '第二遊撃隊';

export const OWN_TEAM_NAME = '第一補給隊';
// 画面に出す自軍の名前。勝ち抜き戦（gauntlet.js）のあいだだけ「選抜隊」になる
let shownName = OWN_TEAM_NAME;
export const ownTeamName = () => shownName;
export const showOwnTeamAs = (name) => { shownName = name ?? OWN_TEAM_NAME; };
export const OWN_TEAM_COLOR = '#94803f';
export const TEAM_NAMES = Object.keys(TEAMS);

// 知らないチーム名でも試合を続けられるよう、既定の配色を返す
export function teamStyle(name) {
  const key = Object.hasOwn(TEAMS, name) ? name : DEFAULT_TEAM;
  return { name: key, ...TEAMS[key] };
}

// 絵の色の表のうち、目印の色だけをチームの色に置きかえる
export function dyeAsset(asset, style) {
  return { ...asset, pal: asset.pal.map((color) => (COLOR_ROLES[color] ? style.colors[COLOR_ROLES[color]] : color)) };
}
