"""北方の「吹雪の銃声」の音を計算で作る（録音や、ほかの作品の音は使わない）。sound/gun_*.m4a と js/gunfire_data.js を書き出す。

使い方（Mac。numpy が要る）: python3 tools/sound/gunfire.py
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, encode
from tank import PEAK, snap, times
from well import add, creak, noise


def gun(rng, out, at, loud=1.0, echo=.3):
    """遠くの銃声。乾いた破裂音のあと、谷に3回こだまする。"""
    t = times(.5)
    crack = noise(rng, .5, 700, 5200) * np.exp(-t / .022)
    body = noise(rng, .5, 180, 1100) * np.exp(-t / .07) * .8
    shot = np.tanh((crack + body) * 1.6) * np.minimum(1, t / .001)
    add(out, shot * loud, at)
    tail = times(.9)
    for i, wait in enumerate((.24, .52, .88)):
        rumble = noise(rng, .9, 150, 900 - 200 * i) * np.minimum(1, tail / .03) * np.exp(-tail / .2)
        add(out, rumble * loud * echo * .62 ** i, at + wait)


def thud(rng, out, at, loud, low=110, high=700):
    """重い物や雪が当たる、こもった音。"""
    t = times(.4)
    add(out, (np.sin(2 * np.pi * (150 - 90 * t) * t) * .7 + noise(rng, .4, low, high)) * np.exp(-t * 13) * loud, at)


def shot(rng):
    out = np.zeros(int(2.6 * SR))
    gun(rng, out, .03, echo=.42)
    return out


def volley(rng):
    out = np.zeros(int(3.0 * SR))
    for at, loud in ((.03, .7), (.42, .8), (1.0, 1)):
        gun(rng, out, at, loud)
    return out


def sack(rng):
    """2発撃たれ、1発が米俵に刺さる。"""
    out = np.zeros(int(2.6 * SR))
    gun(rng, out, .03, .9)
    gun(rng, out, .45, 1)
    thud(rng, out, 1.25, .75)
    t = times(.7)
    add(out, noise(rng, .7, 2200, 7000) * np.exp(-t * 6) * np.minimum(1, t / .05) * .16, 1.32)  # 米がこぼれる
    return out


def snow(rng):
    """雪玉が当たり、木の上から落ちる。"""
    out = np.zeros(int(1.9 * SR))
    t = times(.3)
    add(out, noise(rng, .3, 500, 3200) * np.exp(-t * 20), .03)
    thud(rng, out, .85, 1)
    add(out, noise(rng, .7, 900, 4200) * np.exp(-times(.7) * 5) * .3, .9)
    return out


def crack(rng):
    """氷がきしみ、細かく割れていく。"""
    out = np.zeros(int(2.0 * SR))
    add(out, creak(rng, .7, 240) * .3, .05)
    for at, pitch in ((.1, 900), (.75, 1200), (.95, 1050), (1.08, 1400), (1.17, 1250)):
        add(out, snap(rng, pitch) * rng.uniform(.6, 1), at)
    return out


def ice(rng):
    """氷が割れて、水に落ちる。"""
    out = np.zeros(int(2.4 * SR))
    for at in (.03, .08, .16):
        add(out, snap(rng, rng.uniform(700, 1500)) * 1.2, at)
    for at in .05 + rng.exponential(.16, 26):
        pitch, t = rng.uniform(1800, 4600), times(.12)
        add(out, np.sin(2 * np.pi * pitch * t) * np.exp(-t * 40) * rng.uniform(.08, .28), min(at, 1.2))
    t = times(1.4)
    add(out, noise(rng, 1.4, 300, 2400) * np.minimum(1, t / .03) * np.exp(-t * 3.6) * 1.1, .22)
    return out


# 名前: (乱数の種, 作り方, いちばん大きい所の音量)
GUNFIRE = {
    'shot': (301, shot, .5), 'volley': (302, volley, .5), 'sack': (303, sack, .48),
    'snow': (304, snow, .4), 'crack': (305, crack, .3), 'ice': (306, ice, .5),
}

if __name__ == '__main__':
    rows = []
    with tempfile.TemporaryDirectory() as temp:
        for name, (seed, make, volume) in GUNFIRE.items():
            raw = make(np.random.default_rng(seed))
            version = encode(Path(temp), f'gun_{name}', raw / np.abs(raw).max() * PEAK)
            rows.append(f"  {name}: {{ src: 'sound/gun_{name}.m4a?v={version}', volume: {volume / PEAK:.3f} }},")
    (ROOT / 'js/gunfire_data.js').write_text(
        '// 「吹雪の銃声」の音の場所と音量（自動生成。手で直さない。tools/sound/gunfire.py で作り直す）\n'
        'export const GUNFIRE_SOUNDS = {\n' + '\n'.join(rows) + '\n};\n', encoding='utf-8')
