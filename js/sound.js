// 効果音の定義。音の高さ・長さ・波形の表と、「どの出来事でどの音か」の対応だけを持つ。
// 鳴らす部品は audio.js、鳴らす場面は ui.js と replay.js。ここは画面にも Web Audio にも依存しない。
// すべて自作の音（音声ファイルや、元の作品の曲は使わない）。
//
// 音符: { at: 開始（秒）, dur: 長さ（秒）, wave: 波形, f0: 始めの高さ（Hz）, f1: 終わりの高さ（Hz、省略なら f0）, vol: 音量（0〜0.5） }
// wave が noise のとき、f0〜f1 は、ノイズを通す帯の中心の高さ（ヒュッという音の掃引）。
export const WAVES = ['square', 'triangle', 'sawtooth', 'sine', 'noise'];

const n = (at, dur, wave, f0, f1, vol) => Object.freeze({ at, dur, wave, f0, f1, vol });
const se = (...notes) => Object.freeze(notes);

export const SE = Object.freeze({
  // 画面の操作
  tap:    se(n(0, 0.04, 'square', 880, 880, 0.10)),
  decide: se(n(0, 0.05, 'square', 660, 660, 0.12), n(0.05, 0.10, 'square', 990, 990, 0.12)),
  // 練習の結果
  train_fail:  se(n(0, 0.40, 'triangle', 330, 150, 0.22)),
  train_ok:    se(n(0, 0.08, 'square', 523, 523, 0.12), n(0.08, 0.08, 'square', 659, 659, 0.12), n(0.16, 0.16, 'square', 784, 784, 0.12)),
  train_great: se(n(0, 0.07, 'square', 523, 523, 0.12), n(0.07, 0.07, 'square', 659, 659, 0.12), n(0.14, 0.07, 'square', 784, 784, 0.12),
                  n(0.21, 0.45, 'square', 1047, 1047, 0.14), n(0.21, 0.45, 'triangle', 523, 523, 0.20)),
  // 試合の再生
  pitch:    se(n(0, 0.14, 'noise', 500, 2200, 0.16)),                                  // 投球: ヒュッ
  whiff:    se(n(0, 0.20, 'noise', 1600, 300, 0.20)),                                  // 空振り: ブン
  hit:      se(n(0, 0.05, 'noise', 3000, 3000, 0.28), n(0, 0.10, 'triangle', 1300, 800, 0.24)),            // ヒット: カキン
  longhit:  se(n(0, 0.05, 'noise', 3000, 3000, 0.28), n(0, 0.10, 'triangle', 1300, 800, 0.24),
               n(0.10, 0.20, 'square', 660, 1320, 0.10)),
  homerun:  se(n(0, 0.05, 'noise', 3000, 3000, 0.30), n(0, 0.12, 'triangle', 1500, 900, 0.26),
               n(0.14, 0.10, 'square', 523, 523, 0.13), n(0.26, 0.10, 'square', 659, 659, 0.13),
               n(0.38, 0.10, 'square', 784, 784, 0.13), n(0.50, 0.50, 'square', 1047, 1047, 0.15), n(0.50, 0.50, 'triangle', 523, 523, 0.22)),
  out:      se(n(0, 0.12, 'triangle', 200, 110, 0.26), n(0, 0.06, 'noise', 400, 400, 0.18)),             // 凡打: ポスッ
  walk:     se(n(0, 0.05, 'sine', 700, 700, 0.18), n(0.08, 0.05, 'sine', 700, 700, 0.18)),             // 四球: ピピ
  score:    se(n(0, 0.08, 'square', 784, 784, 0.12), n(0.08, 0.16, 'square', 1047, 1047, 0.12)),
  change:   se(n(0, 0.10, 'triangle', 440, 440, 0.20), n(0.12, 0.16, 'triangle', 330, 330, 0.20)),
  // 試合の結果（ジングル）
  win:  se(n(0, 0.12, 'square', 523, 523, 0.12), n(0.12, 0.12, 'square', 659, 659, 0.12), n(0.24, 0.12, 'square', 784, 784, 0.12),
           n(0.36, 0.40, 'square', 1047, 1047, 0.14), n(0.36, 0.40, 'triangle', 523, 523, 0.20),
           n(0.80, 0.12, 'square', 784, 784, 0.12), n(0.92, 0.12, 'square', 1047, 1047, 0.12), n(1.04, 0.60, 'square', 1319, 1319, 0.14),
           n(1.04, 0.60, 'triangle', 659, 659, 0.20)),
  lose: se(n(0, 0.30, 'triangle', 392, 392, 0.24), n(0.32, 0.30, 'triangle', 349, 349, 0.24), n(0.64, 0.30, 'triangle', 311, 311, 0.24),
           n(0.96, 0.70, 'triangle', 262, 196, 0.26)),
  draw: se(n(0, 0.14, 'square', 523, 523, 0.12), n(0.20, 0.14, 'square', 523, 523, 0.12),
           n(0.40, 0.50, 'triangle', 392, 392, 0.22)),
});

export const SE_NAMES = Object.freeze(Object.keys(SE));

// 表に自分で持っている名前だけを引く（'toString' のような、Object の持ち物は拾わない）
const lookup = (table, key) => (typeof key === 'string' && Object.prototype.hasOwnProperty.call(table, key) ? table[key] : null);

const RESULT_CUE = { K: 'whiff', BB: 'walk', '1B': 'hit', '2B': 'longhit', HR: 'homerun', OUT: 'out' };
const JINGLE = { away: 'win', home: 'lose', draw: 'draw' };
const TRAINING_CUE = { great: 'train_great', good: 'train_ok', fail: 'train_fail' };

// 打席の結果（K・BB・1B・2B・HR・OUT）→ 効果音の名前。知らない結果は null。
export const resultCue = result => lookup(RESULT_CUE, result);
// 試合の勝者（away=自軍の勝ち・home=負け・draw）→ ジングルの名前
export const resultJingle = winner => lookup(JINGLE, winner);
// 練習の結果（great・good・fail）→ 効果音の名前
export const trainingCue = resultId => lookup(TRAINING_CUE, resultId);
