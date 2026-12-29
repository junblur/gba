"""賭場へ入るときの差し込みの音を計算で作る（録音や、ほかの作品の音は使わない）。sound/well.m4a と js/well_data.js を書き出す。

使い方（Mac。numpy が要る）: python3 tools/sound/well.py
時刻は js/descent.js の DESCENT_MS と、style.css の we* の動きにそろえる
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, encode

SEC = 5.3                                       # 差し込みは4.8秒。余韻は次の画面にかかる
OUT_AT, TITLE_AT, EYES_AT = 2.31, 2.9, 2.99     # 提灯が消える・題字・目が光る
MASKS_AT = (2.48, 2.58, 2.69, 2.79)
OPEN_AT, OPEN_SEC = 3.65, .85                   # 紅い幕が開き始める・開き切るまで
PEAK = .9


def add(out, sound, at):
    start = int(at * SR)
    sound = sound[:len(out) - start]
    out[start:start + len(sound)] += sound


def noise(rng, seconds, low, high):
    size = int(seconds * SR)
    freq = np.fft.rfftfreq(size, 1 / SR)
    shape = np.exp(-(np.log(np.maximum(freq, 1) / np.sqrt(low * high)) / np.log(high / low) * 2) ** 2)
    sound = np.fft.irfft(np.fft.rfft(rng.standard_normal(size)) * shape, size)
    return sound / np.abs(sound).max()


def creak(rng, seconds, pitch):
    """縄と滑車のきしみ。細かく引っかかりながら、高さが上がって下がる。"""
    t = np.arange(int(seconds * SR)) / SR
    phase = 2 * np.pi * np.cumsum(pitch * (1 + .22 * np.sin(np.pi * t / seconds))) / SR
    grip = np.maximum(0, np.sin(2 * np.pi * 27 * t + rng.uniform(0, 6))) ** 2
    return (np.sin(phase) + .5 * np.sin(2.01 * phase) + .3 * np.sin(3.98 * phase)) * (.25 + grip) * np.sin(np.pi * t / seconds)


def drop(pitch):
    t = np.arange(int(.14 * SR)) / SR
    return np.sin(2 * np.pi * pitch * (t + 2.2 * t ** 2)) * np.exp(-t * 34)


def drum(pitch):
    t = np.arange(int(.9 * SR)) / SR
    return np.sin(2 * np.pi * (pitch * t + 2.4 * (1 - np.exp(-t * 26)))) * np.exp(-t * 5.5)


def clack():
    """面が浮かぶときの、乾いた木の音。"""
    t = np.arange(int(.09 * SR)) / SR
    return (np.sin(2 * np.pi * 830 * t) + .6 * np.sin(2 * np.pi * 1310 * t)) * np.exp(-t * 70)


def cloth(rng):
    """重い布が、左右へ引かれてこすれる音。出だしは引っかかり、開き切ると、ふわりと止まる。"""
    t = np.arange(int((OPEN_SEC + .3) * SR)) / SR
    pull = np.interp(t, (0, .06, .2, .3, .6, OPEN_SEC, OPEN_SEC + .3), (0, .5, .32, .8, 1, .55, 0))
    folds = .62 + .38 * np.sin(2 * np.pi * (7 * t + 5 * t ** 2)) ** 2   # ひだが、順に送られる
    seconds = len(t) / SR
    rustle = noise(rng, seconds, 900, 5200) + .55 * noise(rng, seconds, 240, 900)
    thump = np.sin(2 * np.pi * 70 * t) * np.exp(-t * 16)
    return rustle * pull * folds + thump * .5


def hollow(rng, sound):
    """井戸の中の、こもった長い響き。"""
    t = np.arange(int(1.3 * SR)) / SR
    tail = rng.standard_normal(len(t)) * np.exp(-t / .36)
    tail = np.convolve(tail, np.ones(14) / 14, 'same')
    size = len(sound) + len(tail)
    wet = np.fft.irfft(np.fft.rfft(sound, size) * np.fft.rfft(tail / np.sqrt((tail ** 2).sum()), size), size)[:len(sound)]
    return sound + .55 * wet


def well(rng):
    t = np.arange(int(SEC * SR)) / SR
    near, out = np.zeros(len(t)), np.zeros(len(t))
    for at, seconds, pitch, loud in ((.38, .42, 236, .3), (.95, .5, 205, .26), (1.55, .46, 188, .22), (2.0, .28, 214, .16)):
        add(near, creak(rng, seconds, pitch) * loud, at)
    for at, pitch, loud in ((1.2, 1010, .4), (1.82, 860, .5), (2.4, 1120, .3)):
        add(near, drop(pitch) * loud, at)
    add(near, noise(rng, .22, 300, 1600) * np.exp(-np.arange(int(.22 * SR)) / SR * 16) * .5, OUT_AT)  # 灯りが吹き消える
    for i, at in enumerate(MASKS_AT):
        add(near, clack() * (.34 + i * .05), at)
    add(near, drum(48) * 1.1, TITLE_AT)
    add(near, cloth(rng) * .85, OPEN_AT)
    out += hollow(rng, near)
    wind = noise(rng, SEC, 180, 700) * (.10 + .05 * np.sin(2 * np.pi * .7 * t)) * np.clip(1.5 - t, .25, 1)
    deep = np.clip((t - .6) / 1.7, 0, 1)
    moan = np.sin(2 * np.pi * (92 * t - 7 * t ** 2)) + .7 * np.sin(2 * np.pi * (97.5 * t - 7 * t ** 2))
    glare = np.where(t > EYES_AT, np.sin(2 * np.pi * 466 * t) + np.sin(2 * np.pi * 494 * t), 0) * np.exp(-np.maximum(0, t - EYES_AT) * 3.2)
    calm = np.clip((OPEN_AT + .6 - t) / .8, 0, 1)   # 幕が開くと、うなりがやんで静かになる
    return (out + wind * np.maximum(calm, .3) + moan * deep * calm * .15 + glare * .07) * np.clip((SEC - t) / .5, 0, 1) * np.clip(t / .05, 0, 1)


if __name__ == '__main__':
    sound = well(np.random.default_rng(171))
    with tempfile.TemporaryDirectory() as temp:
        version = encode(Path(temp), 'well', sound / np.abs(sound).max() * PEAK)
    (ROOT / 'js/well_data.js').write_text(
        '// 賭場へ入るときの音の場所と音量（自動生成。手で直さない。tools/sound/well.py で作り直す）\n'
        f"export const WELL_SOUNDS = {{\n  well: {{ src: 'sound/well.m4a?v={version}', volume: {.34 / PEAK:.3f} }},\n}};\n", encoding='utf-8')
    print('最大で鳴る時刻', round(np.abs(sound).argmax() / SR, 2))
