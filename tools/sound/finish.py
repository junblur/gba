"""試合が終わったときの差し込みのラッパを計算で作る（録音や、ほかの作品の音は使わない）。sound/ の音と js/finish_data.js を書き出す。

節は、このゲームのために新しく作ったもの。実在のラッパ譜は使わない。音色は、出撃のラッパ（bugle.py）と同じ。
使い方（Mac。numpy が要る）: python3 tools/sound/finish.py
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, encode
from bugle import DO, HIGH, LOW, MI, SO, TAIL_SEC, drum, hall, tone

REST = None
# 音の高さと長さ（秒）。勝ちは駆け上がり、引き分けは同じ所へ戻り、負けは低くゆっくり下りる
TUNES = {
    'win': ((REST, .55), (DO, .1), (MI, .1), (SO, .1), (HIGH, .3), (SO, .12), (HIGH, .7)),
    'champion': ((REST, .55), (DO, .1), (MI, .1), (SO, .1), (HIGH, .3), (MI, .1), (SO, .1), (HIGH, .3), (SO, .1), (SO, .1), (HIGH, 1.0)),
    'draw': ((REST, .3), (DO, .3), (MI, .3), (DO, .8)),
    'lose': ((REST, .2), (DO, .5), (LOW * 5 / 4, .5), (LOW, 1.0)),
}
LOWER = {'lose': .75}  # 負けは、全体を低くする
DRUMMED = {'champion': .45}
# 名前: (乱数の種, いちばん大きい所の音量)
SOUNDS = {'win': (167, .30), 'champion': (173, .32), 'draw': (179, .20), 'lose': (181, .20)}


def play(rng, name):
    tune = TUNES[name]
    seconds = sum(length for _, length in tune)
    out = np.zeros(int((seconds + TAIL_SEC) * SR))
    for detune, late, loud in ((1, 0, 1), (1.004, .012, .45)):  # 2人で吹く
        at = late
        for pitch, length in tune:
            if pitch:
                note = tone(rng, pitch * LOWER.get(name, 1), length, detune) * loud
                start = int(at * SR)
                out[start:start + len(note)] += note[:len(out) - start]
            at += length
    if name in DRUMMED:
        out += drum(rng, seconds)[:len(out)] * DRUMMED[name]
    out = hall(rng, out)
    return out * np.clip((len(out) - np.arange(len(out))) / (.2 * SR), 0, 1)


if __name__ == '__main__':
    rows = []
    with tempfile.TemporaryDirectory() as temp:
        for name, (seed, volume) in SOUNDS.items():
            sound = play(np.random.default_rng(seed), name)
            version = encode(Path(temp), f'finish_{name}', sound / np.abs(sound).max() * .9)
            rows.append(f"  {name}: {{ src: 'sound/finish_{name}.m4a?v={version}', volume: {volume / .9:.3f} }},")
    (ROOT / 'js/finish_data.js').write_text(
        '// 試合が終わったときのラッパの場所と音量（自動生成。手で直さない。tools/sound/finish.py で作り直す）\n'
        'export const FINISH_SOUNDS = {\n' + '\n'.join(rows) + '\n};\n', encoding='utf-8')
