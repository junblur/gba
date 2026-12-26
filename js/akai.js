// 赤井三兄弟。ベンチの補充兵と1人ずつ入れ替わりに来る（akai_scenes.js）。能力値は、替わる補充兵のものを、育てた分も引き継ぐ
import { RESERVES } from './bench.js';
import { STATUS_DEFAULT } from './config.js';

const PROFILES = {
  akai_1: {
    name: '赤井男', nameMark: '長', role: '三兄弟・長男',
    personality: '三つ子の長男。寝癖は1本。自信満々に間違える。',
    lines: { base: '「任せろ。道なら、逆だ。」', happy: '「やはりな。思ったとおりに、間違えた。」', pinch: '「けがなら、弟のほうだ。……俺か。」' },
  },
  akai_2: {
    name: '赤井次', nameMark: '中', role: '三兄弟・次男',
    personality: '三つ子の次男。寝癖は2本。人の話を聞いていない。',
    lines: { base: '「ああ、うまかった。……何の話だ？」', happy: '「いい天気だ。……試合？ もう終わったのか。」', pinch: '「痛いかって？ いや、腹は減ってる。」' },
  },
  akai_3: {
    name: '赤井三', nameMark: '末', role: '三兄弟・三男',
    personality: '三つ子の三男。寝癖は3本。返事だけは、いつも満点。',
    lines: { base: '「はい！ 今、忘れました！」', happy: '「はい！ 何かが、うまくいきました！」', pinch: '「はい！ どこが痛いのか、忘れました！」' },
  },
};

const reserveOf = (akaiId) => RESERVES.find(({ successor }) => successor === akaiId);

export const AKAI_MEMBERS = Object.entries(PROFILES).map(([id, profile]) => {
  const { successor, ...stats } = reserveOf(id);
  return { ...stats, ...profile, id, rank: '補給兵', isUnique: true, status: STATUS_DEFAULT, abilities: [] };
});

// 替わりに去る補充兵。まだいなければ undefined
export const leavingFor = ({ team = [] }, akaiId) => team.find(({ id }) => id === reserveOf(akaiId).id);

// 能力値・状態・フォームは、去る補充兵のまま。名前と人柄だけが変わる
export function succeed(leaving, akaiId, heroName) {
  const { nameMark, name, role, rank, personality, lines } = AKAI_MEMBERS.find(({ id }) => id === akaiId);
  return { ...leaving, id: akaiId, name: name === heroName ? `${name}${nameMark}` : name, nameMark, role, rank, personality, lines, isUnique: true };
}
