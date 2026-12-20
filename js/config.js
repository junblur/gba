// 定数をまとめる。確率や上がり幅を変えたいときは、ここだけを直す。

// ゲームの状態（GameState）の形のバージョン。形を変えるときは、移行の手順を作ってから上げる。
export const STATE_VERSION = 1;

// 保存データ（端末に書くJSON）の外側の形のバージョンと、アプリの識別名。
// GameStateや、保存する画面の情報の形を変えたら、SAVE_VERSIONを上げて persist.js の SAVE_MIGRATIONS に手順を足す。
export const SAVE_VERSION = 1;
export const SAVE_APP = 'haiiro-ground';

// 能力値の範囲
export const STAT_MIN = 1;
export const STAT_MAX = 99;

// 試合のイニング数
export const INNINGS = 9;

// 試合の再生（段階3b）。時間は秒。1打席 = ready + pitch + result。
// fps: 窓を描くコマ数（1秒あたり）。holdRun: 得点が入った打席のあとの保持。change: 攻守交代の間。tail: 最後の「試合終了」の保持。
// maxStep: 1回の更新で進める時間の上限（タブを隠して戻ったときに早送りしない）。
export const REPLAY = { fps: 12, ready: 0.15, pitch: 0.22, result: 0.23, holdRun: 0.9, change: 0.5, tail: 0.8, maxStep: 0.1 };

// 打順と守備位置（先頭は投手）
export const POSITIONS = ['投', '捕', '一', '二', '三', '遊', '左', '中', '右'];

// 名前の長さの上限（書き出した文字列から読み込むチームの検証に使う）
export const TEAM_NAME_MAX = 12;
export const PLAYER_NAME_MAX = 10;

// 読み込み欄に貼り付けられる文字数の上限（誤って巨大な文字列を貼ったときに、画面と処理が重くならないように）
export const IMPORT_MAX_CHARS = 20000;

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
  { id: 'great', label: '会心', weight: 15, gain: 3 },
  { id: 'good', label: '成果', weight: 60, gain: 1 },
  { id: 'fail', label: '不首尾', weight: 25, gain: 0 },
];

// 練習メニュー。targetは対象（allは全員、pitcherは投手のみ）。
export const TRAINING_MENUS = {
  batting: { label: '打撃訓練', stats: ['contact', 'power'], target: 'all' },
  defense: { label: '走塁・守備訓練', stats: ['speed', 'fielding'], target: 'all' },
  pitching: { label: '投球訓練', stats: ['stuff', 'control'], target: 'pitcher' },
};
