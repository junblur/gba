"""爆撃が来たときの差し込みのサイレンを計算で作る（録音や、ほかの作品の音は使わない）。sound/ の音と js/alarm_data.js を書き出す。

使い方（Mac。numpy が要る）: python3 tools/sound/alarm.py
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, encode

HARMONICS = ((1, 1), (2, .62), (3, .42), (4, .2), (5, .16), (6, .08))  # 環境音の空襲警報と同じ音色
CRANK_HZ = 7  # 手で回すむら


def horn(seconds, points):
    """手回しのサイレン。points は（秒, 高さHz, 大きさ）。"""
    t = np.arange(int(seconds * SR)) / SR
    at, pitch, loud = zip(*points)
    wobble = 1 + .012 * np.sin(2 * np.pi * CRANK_HZ * t)
    phase = 2 * np.pi * np.cumsum(np.interp(t, at, pitch) * wobble) / SR
    return sum(np.sin(k * phase) * level for k, level in HARMONICS) * np.interp(t, at, loud)


def field(rng, sound):
    """野外の短い響き。"""
    t = np.arange(int(.35 * SR)) / SR
    tail = rng.standard_normal(len(t)) * np.exp(-t / .12)
    size = len(sound) + len(tail)
    wet = np.fft.irfft(np.fft.rfft(sound, size) * np.fft.rfft(tail / np.sqrt((tail ** 2).sum()), size), size)[:len(sound)]
    return sound + .25 * wet


def bomb(rng):
    return field(rng, horn(2.7, ((0, 190, 0), (.12, 240, .7), (.9, 520, 1), (1.6, 540, 1), (2.7, 300, 0))))


def raid(rng):
    """2台が、ずれて重なる。"""
    late = horn(2.9, ((0, 160, 0), (.3, 180, 0), (.5, 230, .6), (1.3, 455, .8), (1.9, 470, .8), (2.9, 260, 0)))
    first = horn(2.9, ((0, 190, 0), (.12, 240, .7), (.9, 520, 1), (1.8, 540, 1), (2.9, 300, 0)))
    return field(rng, first + late)


def wave(rng):
    return field(rng, horn(1.5, ((0, 420, 0), (.08, 460, .9), (.45, 560, 1), (.8, 540, .9), (1.5, 330, 0))))


# 名前: (乱数の種, 作り方, いちばん大きい所の音量)
ALARMS = {'bomb': (151, bomb, .24), 'raid': (157, raid, .28), 'wave': (163, wave, .22)}

if __name__ == '__main__':
    rows = []
    with tempfile.TemporaryDirectory() as temp:
        for name, (seed, make, volume) in ALARMS.items():
            raw = make(np.random.default_rng(seed))
            version = encode(Path(temp), f'alarm_{name}', raw / np.abs(raw).max() * .9)
            rows.append(f"  {name}: {{ src: 'sound/alarm_{name}.m4a?v={version}', volume: {volume / .9:.3f} }},")
    (ROOT / 'js/alarm_data.js').write_text(
        '// 爆撃が来たときのサイレンの場所と音量（自動生成。手で直さない。tools/sound/alarm.py で作り直す）\n'
        'export const ALARM_SOUNDS = {\n' + '\n'.join(rows) + '\n};\n', encoding='utf-8')
