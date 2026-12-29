"""西方の3回続きの話の、羊の声とわき水の音を計算で作る（録音や、ほかの作品の音は使わない）。sound/sheep_*.m4a と js/sheep_data.js を書き出す。

使い方（Mac。numpy が要る）: python3 tools/sound/sheep.py
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, encode
from tank import PEAK, times
from well import add, noise

VOWEL = ((620, 160, 1.0), (1650, 260, .55), (2700, 380, .3))  # 「メエ」の「エ」。(高さ, 広がり, 強さ)


def voice(rng, seconds, pitch):
    """ふるえる鳴き声。声の高さと大きさを、1秒に9回ほどゆらす。"""
    t = times(seconds)
    u = t / seconds
    shake = np.sin(2 * np.pi * (rng.uniform(8, 10) * t + rng.random()))
    f = pitch * (.9 + .16 * np.sin(np.pi * np.minimum(1, u * 1.25)) - .08 * u) * (1 + .03 * shake)
    phase = 2 * np.pi * np.cumsum(f) / SR
    mouth = np.minimum(1, t / .11)  # 閉じた口（メ）から、開く（エ）
    out = np.zeros(len(t))
    for k in range(1, int(5000 / pitch)):
        high = k * f
        shape = sum(loud * np.exp(-((high - at) / wide) ** 2) for at, wide, loud in VOWEL)
        hum = np.exp(-((high - 300) / 220) ** 2) * .5
        out += np.sin(k * phase) * (shape * mouth + hum * (1 - mouth * .7))
    breath = noise(rng, seconds, 900, 3600)[:len(t)] * .18 * mouth
    envelope = np.minimum(1, t / .05) * np.minimum(1, (seconds - t) / .16)
    return (out + breath) * envelope * (.68 + .32 * shake)


def bleat(rng):
    out = np.zeros(int(1.3 * SR))
    add(out, voice(rng, .85, 330), .05)
    return out


def flock(rng):
    """大きさも高さもちがう羊が、少しずつずれて鳴く。"""
    out = np.zeros(int(3.0 * SR))
    for at, seconds, pitch, loud in ((.05, 1.3, 300, 1), (.55, .9, 390, .6), (1.0, 1.2, 255, .7), (1.45, .8, 430, .4), (1.75, 1.0, 340, .5)):
        add(out, voice(rng, seconds, pitch) * loud, at)
    return out


def spring(rng):
    """やぶの向こうの、わき水。細い流れに、しずくが混じる。"""
    seconds = 3.2
    out, t = np.zeros(int(seconds * SR)), times(seconds)
    add(out, noise(rng, seconds, 700, 3600)[:len(t)] * .12, 0)
    drop = times(.09)
    for at in np.sort(rng.uniform(0, seconds - .2, 95)):
        f = rng.uniform(480, 1500)
        add(out, np.sin(2 * np.pi * (f * drop + f * 2.4 * drop ** 2)) * np.exp(-drop * 48) * rng.uniform(.1, 1) ** 2 * .4, at)
    return out * np.minimum(1, t / .5) * np.minimum(1, (seconds - t) / .9)


# 名前: (乱数の種, 作り方, いちばん大きい所の音量)
SHEEP = {'bleat': (311, bleat, .3), 'flock': (312, flock, .34), 'spring': (313, spring, .3)}

if __name__ == '__main__':
    rows = []
    with tempfile.TemporaryDirectory() as temp:
        for name, (seed, make, volume) in SHEEP.items():
            raw = make(np.random.default_rng(seed))
            version = encode(Path(temp), f'sheep_{name}', raw / np.abs(raw).max() * PEAK)
            rows.append(f"  {name}: {{ src: 'sound/sheep_{name}.m4a?v={version}', volume: {volume / PEAK:.3f} }},")
    (ROOT / 'js/sheep_data.js').write_text(
        '// 羊の声と、わき水の音の場所と音量（自動生成。手で直さない。tools/sound/sheep.py で作り直す）\n'
        'export const SHEEP_SOUNDS = {\n' + '\n'.join(rows) + '\n};\n', encoding='utf-8')
