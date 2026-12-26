"""任務へ出るときのラッパを計算で作る。sound/bugle_*.m4a と js/bugle_data.js を書き出す。

節は、このゲームのために新しく作ったもの。実在のラッパ譜は使わない。
軍隊ラッパと同じく、管を替えずに出せる音（ソ・ド・ミ・ソ・ド）だけを使う。
使い方（Mac。numpy が要る）: python3 tools/sound/bugle.py
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, band, encode

LOW, DO, MI, SO, HIGH = 294, 392, 494, 588, 784  # ト長調の自然倍音（Hz）
TAIL_SEC = .7  # 響きの残り

# 音の高さと長さ（秒）。安全はのんびり、普通はきりっと、危険は速く高く
CALLS = {
    'safe': ((DO, .34), (LOW, .22), (MI, .40), (DO, .22), (MI, .22), (DO, .70)),
    'normal': ((DO, .13), (DO, .13), (MI, .26), (DO, .13), (MI, .13), (SO, .38), (MI, .15), (SO, .75)),
    'danger': ((SO, .085), (SO, .085), (SO, .17), (MI, .085), (SO, .085), (HIGH, .30), (SO, .085), (SO, .085), (SO, .17), (MI, .12), (SO, .12), (HIGH, .62)),
}
VOLUMES = {'safe': .26, 'normal': .30, 'danger': .32}
SEEDS = {'safe': 151, 'normal': 157, 'danger': 163}


def tone(rng, pitch, seconds, tune):
    """ラッパの1音。吹き始めは少し低く、鳴り出すと明るくなり、長い音は最後に少しふるえる。"""
    t = np.arange(int((seconds + .05) * SR)) / SR
    scoop = 1 - .035 * np.exp(-t / .018)
    vibrato = 1 + .005 * np.sin(2 * np.pi * 5.4 * t) * np.clip((t - .25) / .25, 0, 1)
    phase = 2 * np.pi * np.cumsum(pitch * tune * scoop * vibrato) / SR
    bright = .55 + .45 * np.exp(-((t - .05) / .09) ** 2)
    sound = np.zeros(len(t))
    for k in range(1, 15):
        if pitch * k < SR * .45:
            formant = np.exp(-((pitch * k - 1300) / 1500) ** 2) + .12  # ラッパの筒でよく響く高さ
            sound += np.sin(k * phase + rng.random() * .4) * formant * bright ** (k / 4)
    held = seconds * .9
    envelope = np.clip(t / .014, 0, 1) * (1 - .22 * np.clip(t / max(held, .01), 0, 1)) * np.clip((held + .045 - t) / .045, 0, 1)
    breath = band(rng, 900, 4200, -1)[:len(t)] * np.exp(-t / .02) * .10
    return (sound / 3 + breath) * envelope


def drum(rng, seconds):
    """小太鼓。刻みながら、だんだん強く打つ。"""
    count = int((seconds + TAIL_SEC) * SR)
    out, noise = np.zeros(count), band(rng, 700, 6500, -.4)
    at, step = 0.0, 0
    while at < seconds - .5:
        t = np.arange(int(.09 * SR)) / SR
        loud = (1 if step % 4 == 0 else .5) * (.5 + .5 * at / seconds)
        hit = (np.roll(noise, -int(at * SR) - step)[:len(t)] * np.exp(-t / .022) * .5 + np.sin(2 * np.pi * 210 * t) * np.exp(-t / .03) * .7) * loud
        start = int(at * SR)
        out[start:start + len(t)] += hit
        at, step = at + .085, step + 1
    return out


def hall(rng, sound):
    """野外の営庭のような、短い響き。"""
    t = np.arange(int(TAIL_SEC * SR)) / SR
    tail = rng.standard_normal(len(t)) * np.exp(-t / .16)
    size = len(sound) + len(tail)
    wet = np.fft.irfft(np.fft.rfft(sound, size) * np.fft.rfft(tail / np.sqrt((tail ** 2).sum()), size), size)[:len(sound)]
    return sound + .28 * wet


def call(rng, name):
    seconds = sum(length for _, length in CALLS[name])
    out = np.zeros(int((seconds + TAIL_SEC) * SR))
    for tune, late, loud in ((1, 0, 1), (1.004, .012, .45)):  # 2人で吹く。少しずれて、厚みが出る
        at = late
        for pitch, length in CALLS[name]:
            note = tone(rng, pitch, length, tune) * loud
            start = int(at * SR)
            out[start:start + len(note)] += note
            at += length
    if name == 'danger':
        out += drum(rng, seconds) * .55
    out = hall(rng, out)
    return out * np.clip((len(out) - np.arange(len(out))) / (.2 * SR), 0, 1)


if __name__ == '__main__':
    rows = []
    with tempfile.TemporaryDirectory() as temp:
        for name, volume in VOLUMES.items():
            sound = call(np.random.default_rng(SEEDS[name]), name)
            version = encode(Path(temp), f'bugle_{name}', sound / np.abs(sound).max() * .9)
            rows.append(f"  {name}: {{ src: 'sound/bugle_{name}.m4a?v={version}', volume: {volume / .9:.3f} }},")
            print(name, round(len(sound) / SR, 2), '秒')
    (ROOT / 'js/bugle_data.js').write_text(
        '// 任務へ出るときのラッパの場所と音量（自動生成。手で直さない。tools/sound/bugle.py で作り直す）\n'
        'export const BUGLE_SOUNDS = {\n' + '\n'.join(rows) + '\n};\n', encoding='utf-8')
