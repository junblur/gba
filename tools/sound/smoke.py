"""一服の画面の音を計算で作る。sound/smoke.m4a と js/smoke_data.js を書き出す。

録音は使わない。下の時刻（秒）は、絵の動き（style.css の .sm-*）と同じにする。
使い方（Mac。numpy が要る）: python3 tools/sound/smoke.py
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, band, encode

SEED = 191
LENGTH = 6.3
TAPS, PULL = (.45, .85), 1.2                       # 箱をたたく・煙草を抜く
LID, MISS, FIRE, CATCH = 2.0, 2.35, 2.8, 3.4       # ふたが開く・火花だけ・火が付く・煙草に火が移る
INHALE, EXHALE = 4.0, 4.7
VOLUME = .34


def times(seconds):
    return np.arange(int(seconds * SR)) / SR


def noise(rng, low, high, seconds, slope=-1.0):
    return band(rng, low, high, slope)[:int(seconds * SR)]


def tap(rng):
    """指で紙の箱をたたく。"""
    t = times(.16)
    return np.sin(2 * np.pi * 190 * t) * np.exp(-t / .022) + noise(rng, 300, 2600, .16) * np.exp(-t / .012) * .4


def pull(rng):
    """紙から煙草を抜く、かすれた音。"""
    t = times(.4)
    return noise(rng, 1800, 7000, .4) * np.sin(np.pi * t / .4) ** 2 * .16


def lid(rng):
    """真鍮のふたが開く「カチン」。"""
    t = times(.5)
    ring = sum(np.sin(2 * np.pi * f * t + rng.random()) * level * np.exp(-t / fade) for f, level, fade in ((2380, 1, .07), (3910, .7, .05), (6120, .4, .03)))
    return ring * .5 + rng.standard_normal(len(t)) * np.exp(-t / .002) * .6


def strike(rng):
    """やすりを回す「シュッ」。"""
    t = times(.17)
    teeth = .55 + .45 * np.sign(np.sin(2 * np.pi * 95 * t))
    return noise(rng, 2200, 9000, .17) * teeth * np.clip(t / .01, 0, 1) * np.exp(-t / .055) * .6


def fire(rng):
    """火が付く「ボッ」と、小さく燃える音。"""
    t = times(1.0)
    puff = noise(rng, 90, 700, 1.0, -1.2) * np.clip(t / .02, 0, 1) * np.exp(-t / .09)
    burn = noise(rng, 200, 1300, 1.0, -1.4) * np.clip(t / .1, 0, 1) * np.clip((1.0 - t) / .15, 0, 1) * .10
    return puff * .8 + burn


def crackle(rng, seconds, count, loud):
    """葉が燃えて、ちりちり鳴る。"""
    out, t = np.zeros(int(seconds * SR)), times(.008)
    for at in rng.uniform(0, seconds - .02, count):
        first = int(at * SR)
        out[first:first + len(t)] += rng.standard_normal(len(t)) * np.exp(-t / .0015) * rng.uniform(.3, 1) * loud
    return out


def breath(rng, seconds, low, high, loud):
    t = times(seconds)
    return noise(rng, low, high, seconds, -1.3) * np.sin(np.pi * np.clip(t / seconds, 0, 1) ** .6) ** 1.5 * loud


def scene(rng):
    out = np.zeros(int(LENGTH * SR))
    cues = [(TAPS[0], tap(rng) * .8), (TAPS[1], tap(rng)), (PULL, pull(rng)), (LID, lid(rng)), (MISS, strike(rng)), (FIRE, strike(rng)),
            (FIRE + .06, fire(rng)), (CATCH, crackle(rng, .35, 14, .16)), (INHALE, crackle(rng, .5, 22, .12)),
            (INHALE, breath(rng, .55, 900, 4200, .07)), (EXHALE, breath(rng, 1.4, 350, 2600, .22))]
    for at, sound in cues:
        first = int(at * SR)
        out[first:first + len(sound)] += sound[:len(out) - first]
    return out


if __name__ == '__main__':
    sound = scene(np.random.default_rng(SEED))
    with tempfile.TemporaryDirectory() as temp:
        version = encode(Path(temp), 'smoke', sound / np.abs(sound).max() * .9)
    (ROOT / 'js/smoke_data.js').write_text(
        '// 一服の音の場所と音量（自動生成。手で直さない。tools/sound/smoke.py で作り直す）\n'
        f"export const SMOKE_SOUNDS = {{\n  smoke: {{ src: 'sound/smoke.m4a?v={version}', volume: {VOLUME / .9:.3f} }},\n}};\n", encoding='utf-8')
    print(round(len(sound) / SR, 2), '秒')
