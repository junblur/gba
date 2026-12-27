// 戦車の音の場所と音量（自動生成。手で直さない。tools/sound/tank.py で作り直す）
export const IDLE_LOOP = { startSec: 1, endSec: 5 }; // エンジンの音をくり返す範囲
export const TANK_SOUNDS = {
  far: { src: 'sound/tank_far.m4a?v=28f966ce', volume: 0.333 },
  near: { src: 'sound/tank_near.m4a?v=04c71b26', volume: 0.400 },
  come: { src: 'sound/tank_come.m4a?v=cbb2155e', volume: 0.444 },
  idle: { src: 'sound/tank_idle.m4a?v=97d8d8db', volume: 0.200 },
  bridge: { src: 'sound/tank_bridge.m4a?v=b41b2930', volume: 0.556 },
  shell: { src: 'sound/tank_shell.m4a?v=854f8bfa', volume: 0.467 },
  blaze: { src: 'sound/tank_blaze.m4a?v=551ec65c', volume: 0.611 },
  tree: { src: 'sound/tank_tree.m4a?v=d2cf6fe0', volume: 0.611 },
  mud: { src: 'sound/tank_mud.m4a?v=bdcc948d', volume: 0.467 },
  struck: { src: 'sound/tank_struck.m4a?v=e4dedd48', volume: 0.644 },
  stall: { src: 'sound/tank_stall.m4a?v=06bd8cd3', volume: 0.533 },
  start: { src: 'sound/tank_start.m4a?v=e3cad69f', volume: 0.400 },
  fly: { src: 'sound/tank_fly.m4a?v=92d3eee7', volume: 0.444 },
  land: { src: 'sound/tank_land.m4a?v=3a1fd545', volume: 0.556 },
  crack: { src: 'sound/tank_crack.m4a?v=c4d576fa', volume: 0.467 },
  pond: { src: 'sound/tank_pond.m4a?v=270e5998', volume: 0.533 },
};
