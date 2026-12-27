"""鷲尾の戦闘機が墜落する音を計算で作る（録音や、ほかの作品の音は使わない）。sound/crash_*.m4a と js/crash_data.js を書き出す。

使い方（Mac。numpy が要る）: python3 tools/sound/crash.py
dive の時刻は、style.css の tk-wreck-*（1.1秒で地面に当たる）にそろえる
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, encode
from tank import PEAK, boom, clang, engine, fire, times
from well import add, noise

HIT_AT = 1.1                    # 地面に当たる
FAR_HIT_AT = 1.3                # 遠くの墜落で、地面に当たる
EMBER_SEC, MARGIN_SEC = 6, 1    # 残り火は6秒でひと回り。圧縮のすき間を避けて、前後に1秒ずつ余分に入れる


def whine(seconds, pitches, loud):
    """落ちてくる機体のうなり。高さと音量は、始めから終わりまでの点で書く。"""
    t = times(seconds)
    x = t / seconds
    phase = 2 * np.pi * np.cumsum(np.interp(x, np.linspace(0, 1, len(pitches)), pitches)) / SR
    voice = sum(np.sin(k * phase) / k ** 1.4 for k in (1, 2, 3, 4))
    return voice * np.interp(x, np.linspace(0, 1, len(loud)), loud) * np.clip(t / .05, 0, 1) * np.clip((seconds - t) / .03, 0, 1)


def scrap(rng, out, spots, loud):
    """部品が落ちて、カランと鳴る。"""
    for at, pitch in spots:
        add(out, clang(pitch, .5) * loud * rng.uniform(.7, 1), at)


def dive(rng):
    """目の前に落ちてくる。咳きこむエンジン → 近づくうなり → 墜落 → 燃える。"""
    out = np.zeros(int(4.8 * SR))
    engine(rng, out, 0, .3, (24, 20), (.7, .6))
    engine(rng, out, .42, .56, (18, 14), (.6, .4))
    add(out, noise(rng, .2, 900, 4000) * np.exp(-times(.2) * 18) * .5, .6)
    add(out, whine(HIT_AT, (620, 900, 1250), (.05, .2, .7)), 0)
    add(out, noise(rng, HIT_AT, 300, 1600) * (times(HIT_AT) / HIT_AT) ** 2 * .7, 0)
    add(out, boom(rng, 2.2, 1.3) * 1.5, HIT_AT)
    add(out, clang(170, 1.1) * 1.0, HIT_AT + .04)
    scrap(rng, out, ((HIT_AT + .45, 520), (HIT_AT + .7, 690), (HIT_AT + 1.05, 430)), .35)
    fire(rng, out, HIT_AT + .6, 4.8, .4)
    return out


def away(rng):
    """遠くで、また落ちた。軽く、少し間の抜けた音にする。"""
    out = np.zeros(int(3.6 * SR))
    add(out, whine(FAR_HIT_AT - .1, (980, 860, 620, 380), (.1, .3, .35, .12)), 0)
    t = times(.5)
    add(out, (np.sin(2 * np.pi * (150 - 60 * t) * t) + noise(rng, .5, 120, 600)) * np.exp(-t * 11) * .9, FAR_HIT_AT)
    scrap(rng, out, ((2.15, 620), (2.33, 760), (2.45, 700)), .22)
    return out


def creak(rng):
    """もう落ちている機体の、鉄のきしみ。"""
    out = np.zeros(int(3.4 * SR))
    for at, seconds, pitch in ((.35, 1.1, 210), (2.0, .8, 170)):
        t = times(seconds)
        phase = 2 * np.pi * np.cumsum(pitch * (1 + .18 * np.sin(np.pi * t / seconds))) / SR
        grip = .3 + np.maximum(0, np.sin(2 * np.pi * 19 * t)) ** 2
        add(out, (np.sin(phase) + .5 * np.sin(2.7 * phase) + .3 * np.sin(5.1 * phase)) * grip * np.sin(np.pi * t / seconds), at)
    return out


def embers(rng):
    """残り火の「パチパチ」。1周で元に戻る。"""
    size = EMBER_SEC * SR
    ring = np.zeros(size)
    for at in rng.uniform(0, EMBER_SEC, 46):
        pop = noise(rng, .05, 1200, 5500) * np.exp(-times(.05) / rng.uniform(.005, .018)) * rng.uniform(.15, 1) ** 1.5
        np.add.at(ring, (int(at * SR) + np.arange(len(pop))) % size, pop)
    t = np.arange(size) / SR
    glow = np.tile(noise(rng, EMBER_SEC / 2, 160, 700), 2)  # 低い炎
    ring += glow * (.10 + .04 * np.sin(2 * np.pi * t / EMBER_SEC * 3))
    margin = MARGIN_SEC * SR
    return np.concatenate((ring[-margin:], ring, ring[:margin]))


# 名前: (乱数の種, 作り方, いちばん大きい所の音量)
CRASHES = {'dive': (231, dive, .6), 'away': (232, away, .3), 'creak': (233, creak, .16), 'embers': (234, embers, .22)}

if __name__ == '__main__':
    rows = []
    with tempfile.TemporaryDirectory() as temp:
        for name, (seed, make, volume) in CRASHES.items():
            raw = make(np.random.default_rng(seed))
            version = encode(Path(temp), f'crash_{name}', raw / np.abs(raw).max() * PEAK)
            rows.append(f"  {name}: {{ src: 'sound/crash_{name}.m4a?v={version}', volume: {volume / PEAK:.3f} }},")
    (ROOT / 'js/crash_data.js').write_text(
        '// 戦闘機が墜落する音の場所と音量（自動生成。手で直さない。tools/sound/crash.py で作り直す）\n'
        f'export const EMBERS_LOOP = {{ startSec: {MARGIN_SEC}, endSec: {MARGIN_SEC + EMBER_SEC} }}; // 残り火の音をくり返す範囲\n'
        'export const CRASH_SOUNDS = {\n' + '\n'.join(rows) + '\n};\n', encoding='utf-8')
