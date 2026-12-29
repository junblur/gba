"""船の差し込みの音を計算で作る（録音や、ほかの作品の音は使わない）。sound/voyage_*.m4a と js/voyage_data.js を書き出す。

使い方（Mac。numpy が要る）: python3 tools/sound/voyage.py
時刻は js/voyage.js の VOYAGE_MS・STRANDED_MS と、style.css の vo* の動きにそろえる
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, encode
from bath import times
from well import add, noise

SAIL_SEC, STRANDED_SEC = 2.6, 4.0
HORN_AT = .18
FAR_HORN_AT, FAR_HORN_AGAIN_AT = .7, 2.2           # 沖に船が見えたころと、通り過ぎるころ
THUMP_SEC = .19                                     # 焼玉エンジンの「トン、トン」の間
PEAK = .9


def horn(seconds, pitch=138):
    """汽笛「ボーッ」。少しずれた2つの低い音を重ねる。"""
    t = times(seconds)
    tone = sum(np.sin(2 * np.pi * pitch * ratio * k * t + k) / k ** 1.25 for ratio in (1, 1.26) for k in range(1, 8))
    swell = np.minimum(1, t / .09) * np.clip((seconds - t) / .22, 0, 1)
    return tone * swell * (1 + .05 * np.sin(2 * np.pi * 5.5 * t))


def surf(rng, seconds, every, loud):
    """船べりや桟橋に寄せる波。"""
    out = np.zeros(int(seconds * SR))
    for at in np.arange(-.3, seconds, every):
        length = every * 1.5
        t = times(length)
        wash = noise(rng, length, 260, 2400) * np.sin(np.pi * t / length) ** 2
        add(out, (wash if at >= 0 else wash[int(-at * SR):]) * loud, max(0, at))
    return out


def engine(rng, seconds):
    out = np.zeros(int(seconds * SR))
    for i, at in enumerate(np.arange(.02, seconds - .1, THUMP_SEC)):
        t = times(.13)
        thump = np.sin(2 * np.pi * (112 + 40 * np.exp(-t * 60)) * t) * np.exp(-t * 34) + noise(rng, .13, 180, 700) * np.exp(-t * 50) * .5
        add(out, thump * (1 if i % 2 == 0 else .7), at)
    return out


def sail(rng):
    t = times(SAIL_SEC)
    out = surf(rng, SAIL_SEC, .8, .5) + engine(rng, SAIL_SEC) * .55
    add(out, horn(1.15) * .34, HORN_AT)
    return out * np.minimum(1, t / .05) * np.clip((SAIL_SEC - t) / .45, 0, 1)


def stranded(rng):
    """静かな波と、遠い汽笛。2回目は、さらに遠ざかる。"""
    t = times(STRANDED_SEC)
    out = surf(rng, STRANDED_SEC, 1.3, .55)
    add(out, horn(.8, 176) * .13, FAR_HORN_AT)
    add(out, horn(.9, 170) * .055, FAR_HORN_AGAIN_AT)
    return out * np.minimum(1, t / .2) * np.clip((STRANDED_SEC - t) / .7, 0, 1)


# 名前: (乱数の種, 作り方, いちばん大きい所の音量)
VOYAGES = {'sail': (211, sail, .3), 'stranded': (223, stranded, .22)}

if __name__ == '__main__':
    rows = []
    with tempfile.TemporaryDirectory() as temp:
        for name, (seed, make, volume) in VOYAGES.items():
            raw = make(np.random.default_rng(seed))
            version = encode(Path(temp), f'voyage_{name}', raw / np.abs(raw).max() * PEAK)
            rows.append(f"  {name}: {{ src: 'sound/voyage_{name}.m4a?v={version}', volume: {volume / PEAK:.3f} }},")
    (ROOT / 'js/voyage_data.js').write_text(
        '// 船の差し込みの音の場所と音量（自動生成。手で直さない。tools/sound/voyage.py で作り直す）\n'
        'export const VOYAGE_SOUNDS = {\n' + '\n'.join(rows) + '\n};\n', encoding='utf-8')
