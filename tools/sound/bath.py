"""休養の差し込みの音を計算で作る（録音や、ほかの作品の音は使わない）。sound/bath_*.m4a と js/bath_data.js を書き出す。

使い方（Mac。numpy が要る）: python3 tools/sound/bath.py
時刻は js/bath.js の BATH_MS と、style.css の ba* の動きにそろえる
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, encode
from well import add, drop, noise

SEC = 3.2
COZY_SEC, SPILL_AT, TUB_AT = 4.2, 1.52, 2.15       # ほっこり版の長さ・湯がこぼれる・桶
FLARE_AT, LEAP_AT, TITLE_AT = 1.1, 1.57, 2.0   # 火が強まる・飛び上がる・題字
PEAK = .9


def times(seconds):
    return np.arange(int(seconds * SR)) / SR


def lap(rng, pitch):
    """湯がゆれる「ちゃぷん」。"""
    t = times(.3)
    water = noise(rng, .3, 500, 1800) * np.sin(np.pi * t / .3) ** 2 * .4
    return water + np.sin(2 * np.pi * pitch * (t + 1.5 * t ** 2)) * np.exp(-t * 16) * .5


def crackle(rng, out, start, end, count, loud):
    """薪のはぜる音。"""
    for at in rng.uniform(start, end, count):
        size = rng.uniform(.006, .02)
        pop = noise(rng, .04, 1500, 6000) * np.exp(-times(.04) / size)
        add(out, pop * loud * rng.uniform(.4, 1), at)


def splash(rng):
    """飛び上がる「ザバッ」。"""
    t = times(.75)
    body = noise(rng, .75, 350, 2600) * np.minimum(1, t / .02) * np.exp(-t * 6)
    return body + noise(rng, .75, 2500, 8000) * np.minimum(1, t / .05) * np.exp(-t * 9) * .5


def yelp():
    """高くはね上がる、おどけた音。"""
    t = times(.24)
    pitch = 420 + 900 * (t / .24) ** 1.5
    return np.sin(2 * np.pi * np.cumsum(pitch) / SR) * np.sin(np.pi * t / .24)


def block(pitch):
    t = times(.2)
    return (np.sin(2 * np.pi * pitch * t) + .5 * np.sin(2 * np.pi * pitch * 2.7 * t)) * np.exp(-t * 32)


def tub(rng):
    """木の桶を置く「カポーン」。湯屋のように、長く響く。"""
    t = times(1.9)
    hit = (np.sin(2 * np.pi * 520 * t) + .6 * np.sin(2 * np.pi * 786 * t)) * np.exp(-t * 26)
    tail = noise(rng, 1.9, 420, 900) * np.exp(-t * 3.2) * .3 + np.sin(2 * np.pi * 520 * t) * np.exp(-t * 4.5) * .22
    return hit + tail * np.minimum(1, t / .03)


def cozy(rng):
    t = times(COZY_SEC)
    out = np.zeros(len(t))
    for at, pitch in ((.15, 320), (.95, 280), (1.75, 300), (2.7, 270)):
        add(out, lap(rng, pitch) * .5, at)
    crackle(rng, out, .05, COZY_SEC - .6, 26, .22)
    for i in range(4):
        add(out, drop(760 + i * 90) * .16, SPILL_AT + i * .11)
    add(out, tub(rng) * .8, TUB_AT)
    return out * np.clip((COZY_SEC - t) / .6, 0, 1)


def hot(rng):
    t = times(SEC)
    out = np.zeros(len(t))
    for at, pitch in ((.15, 330), (.62, 290), (1.0, 350)):
        add(out, lap(rng, pitch) * .55, at)
    crackle(rng, out, .05, FLARE_AT, 9, .3)
    crackle(rng, out, FLARE_AT, SEC - .4, 34, .5)
    blaze = times(1.3)
    add(out, noise(rng, 1.3, 120, 600) * np.minimum(1, blaze / .12) * np.exp(-blaze * 2.2) * .7, FLARE_AT)
    add(out, splash(rng) * 1.3, LEAP_AT)
    add(out, yelp() * .3, LEAP_AT)
    for i, at in enumerate((1.95, 2.12, 2.3, 2.55)):
        add(out, drop(900 + i * 130) * .22, at)
    add(out, block(620) * .5, TITLE_AT)
    add(out, block(465) * .5, TITLE_AT + .16)
    return out * np.clip((SEC - t) / .4, 0, 1)


# 名前: (乱数の種, 作り方, いちばん大きい所の音量)
BATHS = {'cozy': (187, cozy, .24), 'hot': (181, hot, .3)}

if __name__ == '__main__':
    rows = []
    with tempfile.TemporaryDirectory() as temp:
        for name, (seed, make, volume) in BATHS.items():
            raw = make(np.random.default_rng(seed))
            version = encode(Path(temp), f'bath_{name}', raw / np.abs(raw).max() * PEAK)
            rows.append(f"  rest_{name}: {{ src: 'sound/bath_{name}.m4a?v={version}', volume: {volume / PEAK:.3f} }},")
    (ROOT / 'js/bath_data.js').write_text(
        '// 休養の差し込みの音の場所と音量（自動生成。手で直さない。tools/sound/bath.py で作り直す）\n'
        'export const BATH_SOUNDS = {\n' + '\n'.join(rows) + '\n};\n', encoding='utf-8')
