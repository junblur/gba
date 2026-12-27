"""轟の戦車の音を計算で作る（録音や、ほかの作品の音は使わない）。sound/tank_*.m4a と js/tank_data.js を書き出す。

使い方（Mac。numpy が要る）: python3 tools/sound/tank.py
時刻は style.css の tk-tank-*（来る0.9秒・壊れる0.5秒・沈む1.4秒と0.7秒・浮く1.2秒）にそろえる。
電話の小さなスピーカーは低い音が出ないので、どの音にも200Hzより上の成分を入れる
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, encode
from well import add, drop, noise

PEAK = .9
IDLE_SEC, MARGIN_SEC = 4, 1  # エンジンは4秒でひと回り。圧縮のすき間を避けて、前後に1秒ずつ余分に入れる
IDLE_BEATS = 28              # 4秒の間の「ドッ」の数
STOP_AT = .9                 # 戦車が止まる


def times(seconds):
    return np.arange(int(seconds * SR)) / SR


def puff(rng, loud=1.0, pitch=74):
    """エンジンの「ドッ」1回。"""
    t = times(.17)
    body = sum(np.sin(2 * np.pi * pitch * k * t) / k ** .6 for k in (1, 2, 3, 5)) * np.exp(-t * 24)
    return (body + noise(rng, .17, 180, 1100) * np.exp(-t * 38) * 1.3) * np.minimum(1, t / .003) * loud


def engine(rng, out, start, end, rate, loud):
    """start〜end 秒のエンジン。rate（1秒の回数）と loud（音量）は、始めから終わりまでの点で書く。"""
    at = start
    while at < end:
        x = (at - start) / (end - start)
        beat = np.interp(x, np.linspace(0, 1, len(rate)), rate)
        size = np.interp(x, np.linspace(0, 1, len(loud)), loud)
        add(out, puff(rng, size * rng.uniform(.8, 1), 62 + beat * 1.6), at)
        at += rng.uniform(.95, 1.05) / beat


def track(rng, out, start, end, loud):
    """履帯の「キュラキュラ」。板の当たる音と、短いきしみ。"""
    for i, at in enumerate(np.arange(start, end, .085)):
        size = loud * np.interp(at, (start, end), (.4, 1))
        t = times(.07)
        pitch = (1500, 1950, 1700)[i % 3] * rng.uniform(.97, 1.03)
        squeak = np.sin(2 * np.pi * (pitch * t + pitch * 1.2 * t ** 2)) * np.sin(np.pi * t / .07) ** 2 * .3
        clack = noise(rng, .07, 500, 2600) * np.exp(-t * 70)
        add(out, (squeak + clack) * size, at)


def clang(pitch, seconds=.7):
    """鉄の「ガコン」。"""
    t = times(seconds)
    parts = ((1, 1, 9), (2.32, .6, 13), (3.87, .4, 18), (5.6, .25, 26))
    return sum(a * np.sin(2 * np.pi * pitch * k * t) * np.exp(-t * d) for k, a, d in parts) * np.minimum(1, t / .002)


def boom(rng, seconds=1.8, size=1.0):
    """爆発の「ドゴォン」。"""
    t = times(seconds)
    crack = noise(rng, seconds, 500, 5000) * np.exp(-t / .07)
    body = noise(rng, seconds, 110, 900) * np.exp(-t / (.4 * size)) * 1.8
    thump = np.sin(2 * np.pi * np.cumsum(55 + 90 * np.exp(-t / .09)) / SR) * np.exp(-t / .32) * 1.2
    return np.tanh((crack + body + thump) * 1.3) * np.clip((seconds - t) / .3, 0, 1)


def splash(rng, seconds=1.3):
    t = times(seconds)
    body = noise(rng, seconds, 300, 2400) * np.minimum(1, t / .02) * np.exp(-t * 4)
    return body * 1.3 + noise(rng, seconds, 2500, 8000) * np.minimum(1, t / .06) * np.exp(-t * 6) * .6


def snap(rng, pitch):
    """板や枝の折れる音。"""
    t = times(.16)
    return noise(rng, .16, 700, 4500) * np.exp(-t * 55) + np.sin(2 * np.pi * pitch * t) * np.exp(-t * 45) * .7


def fire(rng, out, start, end, loud):
    """燃える音。はぜる音と、低い炎。"""
    t = times(end - start)
    add(out, noise(rng, end - start, 150, 800) * np.clip(t / .3, 0, 1) * np.clip((end - start - t) / 1.2, 0, 1) * loud * .5, start)
    for at in rng.uniform(start, end - .3, int((end - start) * 13)):
        fade = np.clip((end - at) / 1.2, 0, 1)
        add(out, noise(rng, .05, 1400, 6000) * np.exp(-times(.05) / rng.uniform(.006, .02)) * loud * rng.uniform(.4, 1) * fade, at)


def bubbles(rng, out, spots, loud):
    for at in spots:
        add(out, drop(rng.uniform(260, 520)) * loud * rng.uniform(.6, 1), at)


def rumble(rng, seconds, begin, finish):
    """近づく地ひびき。石がカタカタ鳴り、だんだん大きくなる。"""
    out = np.zeros(int(seconds * SR))
    t = times(seconds)
    swell = begin + (finish - begin) * (t / seconds) ** 1.6
    shake = .7 + .3 * np.sin(2 * np.pi * 7 * t)
    out += noise(rng, seconds, 70, 420) * swell * shake * 1.2
    engine(rng, out, 0, seconds - .2, (8, 9), (begin * .5, finish * .6))
    for at in rng.uniform(.3, seconds - .1, int(seconds * 9)):
        add(out, noise(rng, .03, 1800, 5000) * np.exp(-times(.03) * 160) * np.interp(at, (0, seconds), (begin, finish)) * .3, at)
    return out * np.clip(t / .5, 0, 1) * np.clip((seconds - t) / .5, 0, 1)


def far(rng):
    return rumble(rng, 4, .15, .7)


def near(rng):
    out = rumble(rng, 3, .5, 1)
    track(rng, out, .6, 2.5, .22)
    return out


def come(rng):
    """参上。キュラキュラと走ってきて、ガコンと止まる。"""
    out = np.zeros(int(2.4 * SR))
    engine(rng, out, 0, 2.1, (15, 13, 9, 7), (.7, 1, .7, .15))
    track(rng, out, 0, STOP_AT, .8)
    add(out, clang(150) * .9, STOP_AT)
    add(out, noise(rng, .5, 1500, 6000) * np.exp(-times(.5) * 7) * .3, STOP_AT + .1)  # 空気の抜ける音
    return out


def bridge(rng):
    out = np.zeros(int(3.4 * SR))
    for at, pitch in ((0, 420), (.09, 330), (.2, 380), (.29, 260), (.42, 300), (.5, 200)):
        add(out, snap(rng, pitch), at)
    add(out, splash(rng, 1.6) * 1.3, .72)
    add(out, boom(rng, .8, .5) * .45, .72)
    bubbles(rng, out, (1.7, 1.95, 2.15, 2.5, 2.8), .3)
    return out


def shell(rng):
    """砲弾が、風を切って後ろに落ちる。"""
    out = np.zeros(int(2.9 * SR))
    t = times(.8)
    phase = 2 * np.pi * np.cumsum(np.interp(t, (0, .8), (1700, 800))) / SR
    add(out, np.sin(phase) * (.1 + .3 * t / .8) * np.clip(t / .08, 0, 1), 0)
    add(out, boom(rng, 2), .8)
    return out


def blaze(rng):
    out = np.zeros(int(4.2 * SR))
    add(out, boom(rng, 2), 0)
    fire(rng, out, .5, 4.2, .4)
    return out


def struck(rng):
    """砲弾の直撃。鉄に当たる音が先に立つ。"""
    out = np.zeros(int(4.4 * SR))
    add(out, clang(210, 1.1) * .9, 0)
    add(out, boom(rng, 2.2, 1.3), .05)
    fire(rng, out, .7, 4.4, .4)
    return out


def tree(rng):
    out = np.zeros(int(2.8 * SR))
    add(out, boom(rng, 1.1, .6), 0)
    add(out, clang(120) * .6, .02)
    for at, pitch in ((.12, 300), (.3, 240), (.5, 360)):
        add(out, snap(rng, pitch) * .7, at)
    for at in (.55, .8, 1.02, 1.35, 1.7):  # 落ちてくる葉
        t = times(.5)
        add(out, noise(rng, .5, 2200, 7000) * np.sin(np.pi * t / .5) ** 2 * .7 * np.interp(at, (.5, 1.8), (1, .4)), at)
    return out


def mud(rng):
    """泥に沈む「ズブズブ」。最後に泡がひとつ。"""
    out = np.zeros(int(3 * SR))
    engine(rng, out, 0, 1.2, (11, 7, 4), (.6, .4, .1))
    for i, at in enumerate((0, .27, .52, .78, 1.02, 1.24)):
        t = times(.3)
        suck = noise(rng, .3, 170, 900) * np.sin(np.pi * t / .3) ** 1.5
        wet = np.sin(2 * np.pi * np.cumsum(260 - 420 * t - i * 12) / SR) * np.sin(np.pi * t / .3) ** 2 * .5
        add(out, suck + wet, at)
    bubbles(rng, out, (1.6, 1.72), .3)
    add(out, drop(230) * .7, 2.3)
    return out


def stall(rng):
    """ボンッと煙を噴いて、プスン、プスンと止まる。"""
    out = np.zeros(int(3.2 * SR))
    add(out, boom(rng, .7, .4), 0)
    for at, loud in ((.55, .7), (.85, .6), (1.3, .5), (1.95, .4)):
        t = times(.22)
        add(out, puff(rng, loud, 60), at)
        add(out, noise(rng, .22, 900, 4000) * np.exp(-t * 16) * loud * .5, at + .05)
    t = times(1)
    add(out, noise(rng, 1, 2500, 7000) * np.sin(np.pi * t) ** 2 * .16, 2.1)
    return out


def start(rng):
    """エンジンをかけて、ふかす。"""
    out = np.zeros(int(2.3 * SR))
    for at in (0, .16, .32):
        add(out, clang(300, .12) * .35, at)
    engine(rng, out, .5, 2.2, (6, 14, 16, 8), (.7, 1, .9, .2))
    return out


def fly(rng):
    """ゴゴゴと走り、浮いた瞬間に静かになって、風だけが抜ける。"""
    out = np.zeros(int(2.4 * SR))
    engine(rng, out, 0, .62, (13, 20), (.8, 1))
    track(rng, out, 0, .62, .6)
    t = times(1.5)
    add(out, noise(rng, 1.5, 500, 2200) * np.sin(np.pi * t / 1.5) ** 2 * .35, .65)
    return out


def land(rng):
    out = np.zeros(int(1.8 * SR))
    add(out, boom(rng, 1, .5), 0)
    add(out, clang(130) * .8, .02)
    for at in (.28, .42):  # 板がカタカタ鳴る
        add(out, snap(rng, 520) * .35, at)
    return out


def crack(rng):
    """坂を下る途中で、板が鳴る。"""
    out = np.zeros(int(1.9 * SR))
    engine(rng, out, 0, 1.6, (12, 18, 16), (.7, .9, .4))
    track(rng, out, 0, 1.4, .5)
    add(out, snap(rng, 340) * 1.6, .85)
    return out


def pond(rng):
    out = np.zeros(int(3 * SR))
    add(out, splash(rng, 1.9) * 1.4, 0)
    add(out, boom(rng, .7, .4) * .4, 0)
    bubbles(rng, out, (1.1, 1.35, 1.5, 1.9, 2.4), .35)
    return out


def idle(rng):
    """止まっている間の「ドッドッドッ」。1周で元に戻る。"""
    size = IDLE_SEC * SR
    ring = np.zeros(size)
    for i in range(IDLE_BEATS):
        spot = int((i + rng.uniform(-.06, .06)) * size / IDLE_BEATS)
        sound = puff(rng, (1, .72, .85, .66)[i % 4] * rng.uniform(.92, 1))
        np.add.at(ring, (spot + np.arange(len(sound))) % size, sound)
    margin = MARGIN_SEC * SR
    return np.concatenate((ring[-margin:], ring, ring[:margin]))


# 名前: (乱数の種, 作り方, いちばん大きい所の音量)
TANKS = {
    'far': (201, far, .3), 'near': (202, near, .36), 'come': (203, come, .4), 'idle': (204, idle, .18),
    'bridge': (205, bridge, .5), 'shell': (206, shell, .42), 'blaze': (207, blaze, .55), 'tree': (208, tree, .55),
    'mud': (209, mud, .42), 'struck': (210, struck, .58), 'stall': (211, stall, .48), 'start': (212, start, .36),
    'fly': (213, fly, .4), 'land': (214, land, .5), 'crack': (215, crack, .42), 'pond': (216, pond, .48),
}

if __name__ == '__main__':
    rows = []
    with tempfile.TemporaryDirectory() as temp:
        for name, (seed, make, volume) in TANKS.items():
            raw = make(np.random.default_rng(seed))
            version = encode(Path(temp), f'tank_{name}', raw / np.abs(raw).max() * PEAK)
            rows.append(f"  {name}: {{ src: 'sound/tank_{name}.m4a?v={version}', volume: {volume / PEAK:.3f} }},")
    (ROOT / 'js/tank_data.js').write_text(
        '// 戦車の音の場所と音量（自動生成。手で直さない。tools/sound/tank.py で作り直す）\n'
        f'export const IDLE_LOOP = {{ startSec: {MARGIN_SEC}, endSec: {MARGIN_SEC + IDLE_SEC} }}; // エンジンの音をくり返す範囲\n'
        'export const TANK_SOUNDS = {\n' + '\n'.join(rows) + '\n};\n', encoding='utf-8')
