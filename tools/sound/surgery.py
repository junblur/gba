"""軍医の孤島の手術の音を計算で作る。sound/surgery_*.m4a と js/surgery_data.js を書き出す。

録音は使わない。拇印の「ペタッ」と、戸が閉まって「トン・テン・カン」と直す音（安全・普通・危険）。
時刻は js/surgery.js の SURGERY_MS・SHUT_MS・HUSH_MS・HITS_PER_SEC と、style.css の ccPress・suHammer にそろえる（tests/surgery.test.js が確かめる）。
使い方（Mac。numpy が要る）: python3 tools/sound/surgery.py
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, band, encode

SEED = 307
TOTAL_SEC = {'safe': 2.4, 'normal': 2.8, 'danger': 3.6}
HITS_PER_SEC = {'safe': 2, 'normal': 3, 'danger': 5}
SHUT_SEC, HUSH_SEC = .35, .55
STRIKE = .55      # スパナの1振りの中で、当たる所
PRESS_SEC = .2    # 拇印が紙に付く時刻
VOLUME = {'thumb': .4, 'safe': .3, 'normal': .32, 'danger': .36}
# 高さの並び・消える速さ・木の響きの強さ。木、薄い鉄、厚い鉄の順にくり返す
TOOLS = (((330, 760), .035, .8), ((880, 2210), .06, .35), ((1560, 3720, 5230), .13, .1))


def fade_out(sound):
    t = np.arange(len(sound)) / SR
    return sound * np.clip(t / .001, 0, 1) * np.clip((t[-1] - t) / .02, 0, 1)


def strike(rng, tool):
    pitches, fade, wood = tool
    t = np.arange(int(.32 * SR)) / SR
    ring = sum(np.sin(2 * np.pi * f * t) / (i + 1) * np.exp(-t / (fade / (i + 1) ** .5)) for i, f in enumerate(pitches))
    thump = np.sin(2 * np.pi * 170 * t) * np.exp(-t / .03) * wood
    return fade_out(ring + thump + band(rng, 800, 6000)[:len(t)] * np.exp(-t / .004) * .3)


def door(rng):
    """戸がすべって、ぴしゃりと閉まる音"""
    slide = band(rng, 200, 1100, -1)[:int(SHUT_SEC * SR)] * np.linspace(.05, .25, int(SHUT_SEC * SR))
    t = np.arange(int(.25 * SR)) / SR
    shut = (np.sin(2 * np.pi * 120 * t) + .5 * np.sin(2 * np.pi * 410 * t)) * np.exp(-t / .045)
    return np.concatenate([slide, fade_out(shut)])


def ratchet(rng):
    """歯車が1つ進む「カチ」"""
    t = np.arange(int(.03 * SR)) / SR
    return fade_out((np.sin(2 * np.pi * 2900 * t) + band(rng, 1500, 7000)[:len(t)] * .4) * np.exp(-t / .004))


def place(track, at, sound):
    start = int(at * SR)
    part = sound[:len(track) - start]
    track[start:start + len(part)] += part


def surgery(rng, name):
    total = TOTAL_SEC[name]
    work = total - SHUT_SEC - HUSH_SEC
    # js の Math.round と同じ丸め方
    hits = int(work * HITS_PER_SEC[name] + .5)
    each = work / hits
    track = np.zeros(int(total * SR))
    place(track, 0, door(rng))
    for i in range(hits):
        at = SHUT_SEC + each * i
        for step in range(4):
            place(track, at + each * step / 4, ratchet(rng) * .16)
        place(track, at + each * STRIKE, strike(rng, TOOLS[i % len(TOOLS)]) * rng.uniform(.85, 1))
    return track


def thumb(rng):
    """指が紙に付く、やわらかい「ペタッ」"""
    t = np.arange(int(.14 * SR)) / SR
    pat = np.sin(2 * np.pi * (150 + 130 * np.exp(-t / .012)) * t) * np.exp(-t / .022)
    skin = band(rng, 700, 3200, -1)[:len(t)] * np.exp(-t / .012) * .45
    return np.concatenate([np.zeros(int(PRESS_SEC * SR)), fade_out(pat + skin)])


if __name__ == '__main__':
    rng = np.random.default_rng(SEED)
    lines = []
    with tempfile.TemporaryDirectory() as temp:
        for name, volume in VOLUME.items():
            sound = thumb(rng) if name == 'thumb' else surgery(rng, name)
            version = encode(Path(temp), f'surgery_{name}', sound / np.abs(sound).max() * .9)
            key = name if name == 'thumb' else f'surgery_{name}'
            lines.append(f"  {key}: {{ src: 'sound/surgery_{name}.m4a?v={version}', volume: {volume / .9:.3f} }},\n")
    (ROOT / 'js/surgery_data.js').write_text(
        '// 手術の音の場所と音量（自動生成。手で直さない。tools/sound/surgery.py で作り直す）\n'
        f"export const SURGERY_SOUNDS = {{\n{''.join(lines)}}};\n", encoding='utf-8')
