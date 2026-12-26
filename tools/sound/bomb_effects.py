"""爆撃の画面の効果音を計算で作る（録音や、ほかの作品の音は使わない）。sound/ の音と js/bomb_sound_data.js を書き出す。

使い方（Mac。numpy が要る）: python3 tools/sound/bomb_effects.py
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, band, encode

FALL_SEC = 1.1  # 落ちる音の長さ。js/ui_bomb.js の FALL_TIME と同じ


def times(seconds):
    return np.arange(int(seconds * SR)) / SR


def flyby(rng):
    """敵機が1機、低空を右から左へ横切る。真上（1.3秒）で、いちばん大きく、過ぎると低くなる。"""
    t = times(3.4)
    away = (t - 1.3) / .55
    near = 1 / (1 + away ** 2)
    pitch = 104 * (1 - .13 * away / np.sqrt(1 + away ** 2))
    phase = 2 * np.pi * np.cumsum(pitch) / SR
    engine = sum(np.sin(k * phase * wobble + rng.random() * 6) / k ** .75 for wobble in (1, 1.013) for k in range(1, 12))
    wash = band(rng, 250, 1800, -1)[:len(t)] * .3
    edges = np.clip(t / .3, 0, 1) * np.clip((3.4 - t) / .8, 0, 1)
    return (engine + wash) * (near + .06) * edges


def blast(rng):
    """爆弾が風を切って落ち（1.1秒）、爆発して、土くれが降る。"""
    t = times(FALL_SEC + 3.6)
    fall = t < FALL_SEC
    pitch = np.interp(t, (0, FALL_SEC), (1850, 720))
    phase = 2 * np.pi * np.cumsum(pitch) / SR
    whistle = (np.sin(phase) + .3 * np.sin(2 * phase)) * (.12 + .5 * (t / FALL_SEC) ** 2) * np.clip(t / .08, 0, 1) * fall
    after = np.clip(t - FALL_SEC, 0, None)
    hit = (t >= FALL_SEC) * np.clip(after / .004, 0, 1)
    crack = band(rng, 500, 5000, -.6)[:len(t)] * np.exp(-after / .07) * 1.1
    body = band(rng, 90, 900, -1.2)[:len(t)] * np.exp(-after / .42) * 1.2  # 小さなスピーカーでも聞こえる高さ
    thump = np.sin(2 * np.pi * np.cumsum(48 + 70 * np.exp(-after / .09)) / SR) * np.exp(-after / .35) * 1.6
    rumble = band(rng, 50, 300, -1.4)[:len(t)] * np.exp(-after / 1.1) * .5
    burst = np.tanh((crack + body + thump + rumble) * hit * 1.2)
    dirt = np.zeros(len(t))
    for start in FALL_SEC + .35 + rng.exponential(.38, 140):  # 降ってくる土くれ
        at, bit = int(start * SR), times(.03)
        if at + len(bit) < len(t):
            dirt[at:at + len(bit)] += np.convolve(rng.standard_normal(len(bit)), np.ones(9) / 3, 'same') * np.exp(-bit / .008) * rng.uniform(.01, .06)
    return (whistle * .55 + burst + dirt) * np.clip((t[-1] - t) / .5, 0, 1)


# 名前: (乱数の種, 作り方, いちばん大きい所の音量)
EFFECTS = {'flyby': (131, flyby, .30), 'blast': (137, blast, .62)}

if __name__ == '__main__':
    rows = []
    with tempfile.TemporaryDirectory() as temp:
        for name, (seed, make, volume) in EFFECTS.items():
            raw = make(np.random.default_rng(seed))
            version = encode(Path(temp), name, raw / np.abs(raw).max() * .9)
            rows.append(f"  {name}: {{ src: 'sound/{name}.m4a?v={version}', volume: {volume / .9:.3f} }},")
    (ROOT / 'js/bomb_sound_data.js').write_text(
        '// 爆撃の効果音の場所と音量（自動生成。手で直さない。tools/sound/bomb_effects.py で作り直す）\n'
        'export const BOMB_SOUNDS = {\n' + '\n'.join(rows) + '\n};\n', encoding='utf-8')
