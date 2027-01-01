// 勝ち抜き戦の相手。選抜隊（draft_pool.js）に引き抜いた選手は敵から抜け、同じ守備の代わりの選手が入る。
// 部隊の名簿（rivals.js）は書きかえず、試合のあいだだけ、代わりの名簿を使う
import { draftPool, poolMember } from './draft_pool.js';
import { setOpenField } from './park_traits.js';
import { setGuestTeam, rivalTeam } from './rivals.js';
import { setStandIn } from './pitch_types.js';
import { BATTER_TYPES } from './shift.js';

const NAMES = { 投: ['川端', '岸本'], 捕: ['西尾'], 一: ['大江'], 二: ['葉山'], 三: ['森下'], 遊: ['中原'], 外: ['長谷', '北川', '若林'] };
const LOSS = 3; // 代わりの選手の、巧打と長打の低さ
const PITCHER = { control: 2, controlRate: 0.4, stamina: 45 }; // adjust.pitching は抜けた投手の能力の分も引いてあるので、一部だけ引く

function standIn(player, team, name) {
  const { name: typeName, tendency, trajectory, safety } = BATTER_TYPES.normal;
  const { batting, pitching } = team.adjust;
  const isPitcher = player.pos === '投';
  return {
    name, rank: '一等兵', pos: player.pos, spot: player.spot, type: 'normal', typeName, tendency, trajectory, safety, smallBall: player.smallBall, abilities: [],
    meet: (isPitcher ? player.meet : batting) - LOSS, power: (isPitcher ? player.power : batting) - LOSS, speed: 0,
    control: isPitcher ? Math.round(pitching * PITCHER.controlRate) + PITCHER.control : pitching,
    ...(isPitcher ? { staminaStat: Math.min(PITCHER.stamina, player.staminaStat ?? PITCHER.stamina) } : {}), title: `${name} 一等兵`, isStandIn: true,
  };
}

// 引き抜いた選手のいない名簿。だれも抜けていなければ、もとのまま
export function thinnedTeam(team, picks) {
  const taken = new Set(picks.map(poolMember).filter((member) => member?.team === team.name).map(({ name }) => name));
  if (!taken.size) return team;
  const used = {};
  const swap = (player) => {
    if (!player || !taken.has(player.name)) return player;
    const names = NAMES[player.pos];
    const count = used[player.pos] ?? 0;
    used[player.pos] = count + 1;
    return standIn(player, team, names[count % names.length]);
  };
  return { ...team, players: team.players.map(swap), ...(team.reliever ? { reliever: swap(team.reliever) } : {}) };
}

// だれが抜けて、だれが入ったか。[{ from, to }]
export function swapsOf(teamName, picks) {
  const before = originalTeam(teamName);
  const after = thinnedTeam(before, picks);
  return [...before.players, before.reliever].map((player, i) => ({ from: player?.name, to: [...after.players, after.reliever][i]?.name })).filter(({ from, to }) => from !== to);
}

const originals = new Map();
// 差し替える前の名簿
function originalTeam(name) {
  if (!originals.has(name)) {
    draftPool(); // 候補の一覧は、もとの名簿から作る
    setGuestTeam(null);
    originals.set(name, rivalTeam(name));
  }
  return originals.get(name);
}

export function clearFoe() {
  setGuestTeam(null);
  setStandIn(null);
  setOpenField(false);
}

// 試合の前と、途中のセーブを開いたときに呼ぶ。勝ち抜き戦でなければ、もとの名簿に戻す
export function readyFoe({ versus }) {
  setOpenField(false);
  if (versus?.match && !versus.match.isGauntlet) return; // 合言葉の部隊（versus.js）
  clearFoe();
  if (!versus?.match) return;
  const team = thinnedTeam(originalTeam(versus.match.enemyTeam), versus.run.picks);
  setGuestTeam(team);
  setOpenField(versus.match.isOpen);
  setStandIn(team.players.some(({ pos, isStandIn }) => pos === '投' && isStandIn) ? team.name : null);
}
