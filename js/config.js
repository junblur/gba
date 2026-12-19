// 定数をまとめる。確率や上がり幅を変えたいときは、ここだけを直す。

// 保存データの形のバージョン。形を変えるときは、移行の手順を作ってから上げる。
export const STATE_VERSION = 1;

// 能力値の範囲
export const STAT_MIN = 1;
export const STAT_MAX = 99;

// 試合のイニング数
export const INNINGS = 9;

// 能力の項目（データの形。speedは段階1の試合では使わない）
export const STAT_KEYS = ['contact', 'power', 'speed', 'fielding', 'stuff', 'control'];
export const STAT_LABELS = {
  contact: 'ミート',
  power: 'パワー',
  speed: '走力',
  fielding: '守備',
  stuff: '球威',
  control: '制球',
};

// 練習の結果の表。weightは重み（合計100）、gainは上がる量。
export const TRAINING_TABLE = [
  { id: 'great', label: '大成功', weight: 15, gain: 3 },
  { id: 'good', label: '成功', weight: 60, gain: 1 },
  { id: 'fail', label: '失敗', weight: 25, gain: 0 },
];

// 練習メニュー。targetは対象（allは全員、pitcherは投手のみ）。
export const TRAINING_MENUS = {
  batting: { label: '打撃練習', stats: ['contact', 'power'], target: 'all' },
  defense: { label: '走塁・守備練習', stats: ['speed', 'fielding'], target: 'all' },
  pitching: { label: '投球練習', stats: ['stuff', 'control'], target: 'pitcher' },
};
