"""賭場のサイコロが、丼の中で転がって止まる音を計算で作る。sound/dice.m4a と js/dice_data.js を書き出す。

録音は使わない。長さは、絵のサイコロが止まるまで（js/ui_den.js の ROLL_MS）に合わせる。
使い方（Mac。numpy が要る）: python3 tools/sound/dice.py
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, encode

SEED = 173
ROLL_SEC = 1.7  # 最後のひと当たりが、この少し前になる
TAIL_SEC = .5
VOLUME = .34
BOWL = ((2150, 1, .085), (3480, .7, .06), (5230, .5, .04), (7100, .3, .025))  # 瀬戸物の響き（高さ・大きさ・消える速さ）


def tap(rng, loud, tune):
    """サイコロが丼に1回当たる音。硬い角の「カッ」と、瀬戸物の「チン」。"""
    t = np.arange(int(.32 * SR)) / SR
    ring = sum(np.sin(2 * np.pi * pitch * tune * t + rng.random()) * level * np.exp(-t / fade) for pitch, level, fade in BOWL)
    click = rng.standard_normal(len(t)) * np.exp(-t / .0022) * .9
    body = np.sin(2 * np.pi * 820 * tune * t) * np.exp(-t / .012) * .8
    return (ring * .42 + click + body) * loud


def bounces(rng, start, end, first_gap):
    """跳ねる時刻と強さ。はじめは大きく間をあけ、だんだん細かく小さくなる。"""
    at, gap, loud, hits = start, first_gap, 1.0, []
    while at < end:
        hits.append((at, loud))
        at += gap * rng.uniform(.8, 1.2)
        gap, loud = max(gap * .87, .035), max(loud * .9, .22)
    return hits


def roll(rng):
    out = np.zeros(int((ROLL_SEC + TAIL_SEC) * SR))
    for tune, start, end, gap in ((1, .02, 1.42, .19), (1.07, .09, 1.55, .16)):  # 2つのサイコロ
        hits = bounces(rng, start, end, gap) + [(end + .03, .5)]  # 最後に、ことんと座る
        for at, loud in hits:
            sound = tap(rng, loud * rng.uniform(.75, 1), tune * rng.uniform(.985, 1.015))
            first = int(at * SR)
            out[first:first + len(sound)] += sound[:len(out) - first]
    return out * np.clip((len(out) - np.arange(len(out))) / (.1 * SR), 0, 1)


if __name__ == '__main__':
    sound = roll(np.random.default_rng(SEED))
    with tempfile.TemporaryDirectory() as temp:
        version = encode(Path(temp), 'dice', sound / np.abs(sound).max() * .9)
    (ROOT / 'js/dice_data.js').write_text(
        '// 賭場のサイコロの音の場所と音量（自動生成。手で直さない。tools/sound/dice.py で作り直す）\n'
        f"export const DICE_SOUNDS = {{\n  roll: {{ src: 'sound/dice.m4a?v={version}', volume: {VOLUME / .9:.3f} }},\n}};\n", encoding='utf-8')
    print(round(len(sound) / SR, 2), '秒', '最大で鳴る時刻', round(np.abs(sound).argmax() / SR, 2))
