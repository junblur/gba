"""交換所の音を計算で作る。sound/store_*.m4a と js/store_data.js を書き出す。録音は使わない。

時刻は、画面の動き（style.css の exDoorL・exPay・exStamp・exOpen・exShine）に合わせる。
使い方（Mac。numpy が要る）: python3 tools/sound/store.py
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, encode
from dice import PEAK, add, bell, clapper, fade_end

SEED = 80
STAMP_AT = .62  # 判が紙に着く時刻


def smooth(sound, width):
    return np.convolve(sound, np.ones(width) / width, 'same')


def swish(rng, sec, loud):
    """紙がすれる「シュッ」。"""
    t = np.arange(int(sec * SR)) / SR
    noise = rng.standard_normal(len(t))
    return (noise - smooth(noise, 12)) * np.sin(np.pi * t / sec) ** 2 * loud


def thud(rng, loud, pitch=95):
    """木に当たる「トン」。"""
    t = np.arange(int(.3 * SR)) / SR
    body = np.sin(2 * np.pi * pitch * t) * np.exp(-t / .05) + .5 * np.sin(2 * np.pi * pitch * 2.7 * t) * np.exp(-t / .025)
    return (body + smooth(rng.standard_normal(len(t)), 8) * np.exp(-t / .01)) * loud


def door(rng):
    """引き戸の「ガラガラ、トン」と、灯りがともる「チリン」。"""
    out = np.zeros(int(1.9 * SR))
    for at in np.arange(.45, 1.0, .052):
        add(out, thud(rng, .3 * rng.uniform(.6, 1), rng.uniform(150, 190)), at)
    t = np.arange(int(.6 * SR)) / SR
    add(out, smooth(rng.standard_normal(len(t)), 30) * np.sin(np.pi * t / .6) * 1.6, .45)
    add(out, thud(rng, .9), 1.04)
    add(out, bell(1760, .22, .8), 1.12)
    return fade_end(out)


def buy(rng):
    """札が台へすべり、判が「ポン」。最後に、品を受け取る小さな鈴。"""
    out = np.zeros(int(1.5 * SR))
    add(out, swish(rng, .38, .5), .03)
    add(out, thud(rng, 1, 120), STAMP_AT)
    add(out, clapper(rng, .25), STAMP_AT)
    add(out, bell(1568, .22, .7), .9)
    return fade_end(out)


def book(rng):
    """札と判のあと、封のひもが切れ、鈴が駆け上がる。"""
    out = np.zeros(int(2.4 * SR))
    add(out, swish(rng, .38, .5), .03)
    add(out, thud(rng, 1, 120), STAMP_AT)
    add(out, swish(rng, .16, .8), .74)
    for index, pitch in enumerate((1175, 1397, 1568, 1760, 2349)):
        add(out, bell(pitch, .26, 1.4), .82 + index * .08)
    return fade_end(out, .4)


# 名前: (ファイル, 作り方, 音量)
SOUNDS = {'door': ('store_door', door, .3), 'buy': ('store_buy', buy, .32), 'book': ('store_book', book, .36)}

if __name__ == '__main__':
    lines = []
    with tempfile.TemporaryDirectory() as temp:
        for name, (file, make, volume) in SOUNDS.items():
            sound = make(np.random.default_rng(SEED))
            version = encode(Path(temp), file, sound / np.abs(sound).max() * PEAK)
            lines.append(f"  {name}: {{ src: 'sound/{file}.m4a?v={version}', volume: {volume / PEAK:.3f} }},\n")
            print(name, round(len(sound) / SR, 2), '秒', '最大で鳴る時刻', round(np.abs(sound).argmax() / SR, 2))
    (ROOT / 'js/store_data.js').write_text(
        '// 交換所の音の場所と音量（自動生成。手で直さない。tools/sound/store.py で作り直す）\n'
        f"export const STORE_SOUNDS = {{\n{''.join(lines)}}};\n", encoding='utf-8')
