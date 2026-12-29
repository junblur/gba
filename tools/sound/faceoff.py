"""試合の前に両軍の部隊章がぶつかる場面の音を計算で作る（録音や、ほかの作品の音は使わない）。sound/ の音と js/faceoff_data.js を書き出す。

ぶつかる時刻と、筆文字が出る時刻は、js/faceoff.js の FACEOFFS とそろえる。
使い方（Mac。numpy が要る）: python3 tools/sound/faceoff.py
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, band, encode

SEED = 311
# 名前: 長さ・ぶつかる時刻・字が出る時刻（秒）・字のあとの太鼓の時刻・いちばん大きい所の音量
SCENES = {
    'match': {'length': 2.6, 'hit': .5, 'word': .95, 'rolls': (1.5, 1.68), 'volume': .42},
    'final': {'length': 3.4, 'hit': .6, 'word': 1.15, 'rolls': (1.8, 1.98, 2.3), 'volume': .46},
}


def put(sound, at, part, level=1.0):
    start = int(at * SR)
    part = part[:max(0, len(sound) - start)]
    return sound + np.pad(part * level, (start, len(sound) - start - len(part)))


def drum(rng, low=62, fade=.26):
    """大太鼓。皮の張りがゆるむように、高さが下がる。"""
    t = np.arange(int(1.1 * SR)) / SR
    phase = 2 * np.pi * np.cumsum(low * (1 + 1.1 * np.exp(-t / .03))) / SR
    body = (np.sin(phase) + .4 * np.sin(1.59 * phase) * np.exp(-t / .08)) * np.exp(-t / fade)
    skin = band(rng, 200, 1800, -1.0)[:len(t)] * np.exp(-t / .018) * .5
    return (body + skin) * np.clip(t / .0015, 0, 1)


def clash(rng):
    """鉄と鉄がぶつかる、短いひびき。"""
    t = np.arange(int(.9 * SR)) / SR
    ring = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, d in ((1130, .22), (1870, .16), (2740, .11), (3910, .07)))
    return (ring * .22 + band(rng, 900, 6000, -.5)[:len(t)] * np.exp(-t / .03) * .5) * np.clip(t / .001, 0, 1)


def rush(rng, seconds):
    """両側から帯が走り込む風。"""
    t = np.arange(int(seconds * SR)) / SR
    return band(rng, 300, 2600, -1.0)[:len(t)] * (t / seconds) ** 2.2


def scene(rng, length, hit, word, rolls, **_):
    sound = np.zeros(int(length * SR))
    sound = put(sound, 0, rush(rng, hit), .4)
    sound = put(put(sound, hit, clash(rng), .8), hit, drum(rng, 84, .16), .7)
    sound = put(sound, word, drum(rng), 1)
    for i, at in enumerate(rolls):
        sound = put(sound, at, drum(rng, 70, .2), .42 + .1 * i)
    t = np.arange(len(sound)) / SR
    return sound * np.clip((length - t) / .25, 0, 1)


if __name__ == '__main__':
    rng = np.random.default_rng(SEED)
    rows = []
    with tempfile.TemporaryDirectory() as temp:
        for name, spec in SCENES.items():
            raw = scene(rng, **spec)
            version = encode(Path(temp), f'faceoff_{name}', raw / np.abs(raw).max() * .9)
            rows.append(f"  faceoff_{name}: {{ src: 'sound/faceoff_{name}.m4a?v={version}', volume: {spec['volume'] / .9:.3f} }},")
    (ROOT / 'js/faceoff_data.js').write_text(
        '// 試合の前に部隊章がぶつかる音の場所と音量（自動生成。手で直さない。tools/sound/faceoff.py で作り直す）\n'
        'export const FACEOFF_SOUNDS = {\n' + '\n'.join(rows) + '\n};\n', encoding='utf-8')
