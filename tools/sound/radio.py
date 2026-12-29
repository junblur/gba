"""南方の話「大本営発表のラジオ」の音を計算で作る（録音や、ほかの作品の音は使わない）。sound/radio_*.m4a と js/radio_data.js を書き出す。

使い方（Mac。numpy が要る）: python3 tools/sound/radio.py
放送の声は作らない（文だけで見せる）。
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, encode
from bomb_effects import flyby
from tank import PEAK, boom, times
from well import add, noise


def hiss(rng, seconds):
    """ラジオの雑音。サーッという音が、細かくとぎれる。"""
    t = times(seconds)
    flutter = np.interp(t, np.arange(0, seconds + .1, .07), rng.uniform(.35, 1, len(np.arange(0, seconds + .1, .07))))
    return noise(rng, seconds, 700, 4200)[:len(t)] * flutter


def fade(sound, rise, fall):
    t = np.arange(len(sound)) / SR
    return sound * np.clip(t / rise, 0, 1) * np.clip((t[-1] - t) / fall, 0, 1)


def static(rng):
    """局を探す「ピュウウ」と、パチパチはじける雑音。"""
    seconds = 1.9
    t = times(seconds)
    out = hiss(rng, seconds) * .8
    pitch = np.interp(t, (0, .25, .6, .95), (2300, 900, 1500, 620))
    out += np.sin(2 * np.pi * np.cumsum(pitch) / SR) * .3 * np.clip(1 - t / .95, 0, 1) ** .6
    for at in rng.uniform(.05, seconds - .2, 22):
        add(out, noise(rng, .03, 1200, 5000) * np.exp(-times(.03) * 160) * rng.uniform(.4, 1.1), at)
    return fade(out, .02, .6)


def game(rng):
    """雑音の向こうの野球。カーンと打つ音のあと、大勢の歓声がわく。"""
    seconds = 4.2
    t = times(seconds)
    out = hiss(rng, seconds) * .22
    hit = times(.35)
    add(out, sum(np.sin(2 * np.pi * f * hit) * loud * np.exp(-hit * slow) for f, loud, slow in ((1180, 1, 22), (1890, .6, 30), (2760, .35, 44))) * .9, .75)
    add(out, noise(rng, .05, 900, 4000) * np.exp(-times(.05) * 90) * .8, .75)
    swell = np.interp(t, (0, .8, 1.5, 2.6, seconds), (.12, .14, 1, .8, .3))
    for low, high, loud in ((420, 900, .8), (900, 1900, .6), (1900, 3200, .25)):
        wave = np.interp(t, np.arange(0, seconds + .2, .16), rng.uniform(.7, 1, len(np.arange(0, seconds + .2, .16))))
        out += noise(rng, seconds, low, high)[:len(t)] * loud * wave * swell
    return fade(out, .05, 1.0)


def plane(rng):
    """敵機が、頭の上を低く通り過ぎる。"""
    return flyby(rng)


def bomb(rng):
    """少し離れた広場に落ちた爆弾。"""
    out = np.zeros(int(2.8 * SR))
    add(out, boom(rng, 2.4, 1.1), .05)
    return fade(out, .005, .8)


# 名前: (乱数の種, 作り方, いちばん大きい所の音量)
RADIO = {'static': (411, static, .2), 'game': (412, game, .28), 'plane': (413, plane, .28), 'bomb': (414, bomb, .42)}

if __name__ == '__main__':
    rows = []
    with tempfile.TemporaryDirectory() as temp:
        for name, (seed, make, volume) in RADIO.items():
            raw = make(np.random.default_rng(seed))
            version = encode(Path(temp), f'radio_{name}', raw / np.abs(raw).max() * PEAK)
            rows.append(f"  {name}: {{ src: 'sound/radio_{name}.m4a?v={version}', volume: {volume / PEAK:.3f} }},")
            print(name, round(len(raw) / SR, 2), 'rms', round(float((raw / np.abs(raw).max()).std()), 3))
    (ROOT / 'js/radio_data.js').write_text(
        '// ラジオの雑音・野球の中継・敵機・爆弾の音の場所と音量（自動生成。手で直さない。tools/sound/radio.py で作り直す）\n'
        'export const RADIO_SOUNDS = {\n' + '\n'.join(rows) + '\n};\n', encoding='utf-8')
