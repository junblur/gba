// テスト用のチームを作る。全員の打撃系4項目がv。投手はstuffとcontrolもv、投手以外は20。
const POS = ['投', '捕', '一', '二', '三', '遊', '左', '中', '右'];

export function makeTeam(v) {
  return {
    name: `テスト${v}`,
    players: POS.map((pos, i) => ({
      id: `h${i + 1}`,
      name: `選手${i + 1}`,
      pos,
      stats: {
        contact: v, power: v, speed: v, fielding: v,
        stuff: pos === '投' ? v : 20,
        control: pos === '投' ? v : 20,
      },
    })),
  };
}
