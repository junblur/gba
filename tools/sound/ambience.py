"""環境音を計算で作る（録音や、ほかの作品の音は使わない）。sound/ の音と js/ambience_data.js を書き出す。

雑音も揺れも「1周で元に戻る」形なので、くり返してもつなぎ目が出ない。
圧縮すると頭に短いすき間が付くので、前後に1秒ずつ余分に入れ、くり返す範囲はその内側にする。
使い方（Mac。numpy が要る）: python3 tools/sound/ambience.py
"""
import base64
import hashlib
import re
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

SR, SEC, MARGIN_SEC = 32000, 24, 1
BIT_RATE = 48000
N = SR * SEC
T = np.arange(N) / SR
FREQ = np.fft.rfftfreq(N, 1 / SR)
ROOT = Path(__file__).resolve().parents[2]


def band(rng, low, high, slope=0.0, soft=.25):
    """low〜high Hz の雑音。端はなだらかに落とす。"""
    logf = np.log2(np.maximum(FREQ, 1))
    edge = lambda x: 1 / (1 + np.exp(-np.clip(x / soft, -60, 60)))
    shape = edge(logf - np.log2(low)) * edge(np.log2(high) - logf) * np.maximum(FREQ, 20) ** (slope / 2)
    noise = np.fft.irfft(shape * np.exp(2j * np.pi * rng.random(len(FREQ))), N)
    return noise / noise.std()


def sway(rng, fastest, low=0.0, power=1.0):
    """low〜1 をゆっくり行き来する揺れ。fastest はいちばん速い揺れ（Hz）"""
    count = max(2, int(fastest * SEC))
    k = np.arange(1, count + 1)
    wave_ = sum(np.cos(2 * np.pi * (i * T / SEC + rng.random())) * rng.uniform(.5, 1) / i ** .3 for i in k)
    wave_ = (wave_ - wave_.min()) / np.ptp(wave_)
    return low + (1 - low) * wave_ ** power


def put(track, at, sound):
    """at 秒に音を置く。終わりからはみ出した分は、頭へ回す。"""
    np.add.at(track, (int(at * SR) + np.arange(len(sound))) % N, sound)


def north(rng):
    gust = sway(rng, .3, .25, 1.4)
    roar = band(rng, 70, 320, -1.2) * (.35 + .65 * gust)
    body = band(rng, 280, 900, -1) * gust * .55
    whistle = sum(band(rng, f * .97, f * 1.03, soft=.04) * sway(rng, .35, 0, 3) for f in (520, 640, 790)) * gust * .13
    snow = band(rng, 2500, 6500, -1) * (gust ** 2) * sway(rng, 5, .4) * .10
    return roar + body + whistle + snow


def west(rng):
    leaves = band(rng, 900, 4500, -1.2) * sway(rng, .4, .4) * .14
    ground = band(rng, 90, 350, -1) * .16
    insects = np.zeros(N)
    for pitch, rate, duty, loud, speed in ((4150, 31, .55, .16, .5), (4720, 24, .45, .11, .35), (3480, 17, .4, .07, .28)):
        rate, pitch = round(rate * SEC) / SEC, round(pitch * SEC) / SEC
        pulse = np.clip(np.sin(2 * np.pi * rate * T) - (1 - 2 * duty), 0, None)
        breath = np.clip(sway(rng, speed, -.35), 0, 1) ** .7
        tone = np.sin(2 * np.pi * pitch * T + 1.5 * np.sin(2 * np.pi * 5 * T)) + .5 * band(rng, pitch * .97, pitch * 1.03, soft=.03)
        insects += tone * pulse * breath * loud
    drips = np.zeros(N)
    for _ in range(95):
        t = np.arange(int(.16 * SR)) / SR
        f, loud = rng.uniform(700, 2100), rng.uniform(.1, 1) ** 2 * .75
        plop = np.sin(2 * np.pi * (f * t + f * 1.6 * t ** 2)) * np.exp(-t * rng.uniform(35, 80)) * np.minimum(1, t / .002)
        tap = rng.standard_normal(len(t)) * np.exp(-t * 420) * .3
        put(drips, rng.uniform(0, SEC), (plop + tap) * loud)
    return leaves + ground + insects + drips


def south(rng):
    low, high = band(rng, 60, 420, -1.3), band(rng, 700, 5000, -1.1)
    surge, foam = np.zeros(N), np.zeros(N)
    for start, loud in ((0.5, 1), (8.6, .72), (15.9, .9)):  # 寄せる波は3つ。大きさと間を、少しずつ変える
        t = np.arange(int(11 * SR)) / SR
        rise = np.clip(t / 2.6, 0, 1) ** 2
        put(surge, start, loud * rise * np.exp(-np.clip(t - 2.6, 0, None) / 1.3))
        wash = np.clip((t - 1.4) / 1.5, 0, 1) ** 2
        put(foam, start, loud * wash * np.exp(-np.clip(t - 2.9, 0, None) / 2.2) * np.clip((11 - t) / 2, 0, 1))
    palm = band(rng, 2200, 6500, -.8) * sway(rng, 7, .15, 1.6) * sway(rng, .3, .1, 1.5) * .20
    return low * (.13 + surge * .85) + high * (.045 + foam * .5) + palm


def echo(rng, sound, seconds, wet):
    """奥行きのある響き。はみ出した響きは頭へ回るので、つなぎ目は出ない。"""
    tail = np.zeros(N)
    count = int(seconds * 3 * SR)
    tail[:count] = rng.standard_normal(count) * np.exp(-np.arange(count) / SR * 3 / seconds)
    tail /= np.sqrt((tail ** 2).sum())
    return sound + wet * np.fft.irfft(np.fft.rfft(sound) * np.fft.rfft(tail), N)


def glide(points, seconds):
    """高さ（Hz）を points の順になめらかに動かした、音の位相。"""
    t = np.arange(int(seconds * SR)) / SR
    pitch = np.interp(t / seconds, np.linspace(0, 1, len(points)), points)
    return t, 2 * np.pi * np.cumsum(pitch) / SR


def curse(rng):
    """鬼哭島。ほら穴を抜ける風が、遠くで哭くように鳴る。"""
    wind = band(rng, 60, 260, -1.2) * sway(rng, .25, .45) * .5
    hiss = band(rng, 500, 1800, -1.5) * sway(rng, .3, .2, 1.5) * .10
    cries = np.zeros(N)
    for start, seconds, loud, pitches in ((1.2, 5.6, 1, (210, 285, 262, 190)), (8.4, 4.4, .6, (175, 226, 180)),
                                          (13.6, 6.2, .85, (235, 318, 280, 252, 200)), (20.4, 3.6, .45, (190, 212, 168))):
        t, phase = glide(pitches, seconds)
        phase = phase + .5 * np.sin(2 * np.pi * 4.3 * t)
        voice = np.sin(phase) + .35 * np.sin(2 * phase) + .12 * np.sin(3 * phase)
        breath = np.interp(t, np.linspace(0, seconds, 40), rng.uniform(.6, 1, 40))
        put(cries, start, voice * np.sin(np.pi * t / seconds) ** 2 * breath * loud * .32)
    return wind + hiss + echo(rng, cries, 1.6, 1.1)


def depot(rng):
    """補給基地。天幕の布のはためきと、荷車のきしみ。"""
    air = band(rng, 90, 500, -1) * sway(rng, .3, .4) * .22
    flutter = sway(rng, 9, 0, 2.2) * sway(rng, .45, .06, 1.8)
    canvas = band(rng, 130, 850, -.8) * flutter * 1.5 + band(rng, 1200, 3800, -1) * flutter ** 1.5 * .35
    carts = np.zeros(N)
    for start, loud in ((2.4, 1), (3.5, .7), (11.2, .85), (12.4, 1), (18.9, .6)):
        seconds = rng.uniform(.45, .75)
        t, phase = glide((rng.uniform(55, 75), rng.uniform(95, 130), rng.uniform(60, 85)), seconds)
        rub = np.exp(-((phase / (2 * np.pi)) % 1) * 9) - .11
        wood = rub * (np.sin(2 * np.pi * 640 * t) + .6 * np.sin(2 * np.pi * 1130 * t))
        put(carts, start, wood * np.sin(np.pi * t / seconds) ** 1.2 * loud * .2)
    return air + canvas + echo(rng, carts, .25, .5)


def hq(rng):
    """司令本部。静かな庭の、小鳥。"""
    breeze = band(rng, 200, 1400, -1.4) * sway(rng, .25, .5) * .05
    leaves = band(rng, 2200, 6000, -1) * sway(rng, 3, .3) * sway(rng, .3, .2) * .016
    songs = (((3300, 4300), .09, 4, .13), ((4700, 3900, 4500), .15, 3, .22), ((2700, 3050, 2600), .24, 2, .34))  # 高さ・長さ・回数・間
    birds = np.zeros(N)
    for start, kind, loud in ((.8, 0, .7), (3.9, 1, .5), (7.1, 2, .6), (9.6, 0, .4), (12.7, 1, .7), (16.2, 2, .4), (18.4, 0, .6), (21.3, 1, .4)):
        pitches, seconds, count, gap = songs[kind]
        shift = rng.uniform(.94, 1.06)
        for i in range(count):
            t, phase = glide([f * shift * rng.uniform(.98, 1.02) for f in pitches], seconds)
            put(birds, start + i * gap * rng.uniform(.95, 1.05), np.sin(phase) * np.sin(np.pi * t / seconds) ** 1.5 * loud * rng.uniform(.7, 1) * .3)
    return breeze + leaves + echo(rng, birds, .5, .45)


def karakuri(rng):
    """軍医の孤島。歯車のカチカチと、小さな波。"""
    low, high = band(rng, 80, 420, -1.2), band(rng, 700, 3800, -1.2)
    lap = np.zeros(N)
    for start, loud in ((.6, 1), (5.4, .7), (10.8, .9), (15.3, .65), (19.9, .85)):
        t = np.arange(int(5 * SR)) / SR
        put(lap, start, loud * np.clip(t / 1.3, 0, 1) ** 2 * np.exp(-np.clip(t - 1.3, 0, None) / .9) * np.clip(5 - t, 0, 1))
    sea = low * (.08 + lap * .30) + high * (.02 + lap * .12)
    gears = np.zeros(N)
    t = np.arange(int(.06 * SR)) / SR
    for beat in range(SEC * 2):  # 1秒に2回。高い音と低い音が、交互に鳴る
        pitch = 1750 if beat % 2 else 1320
        click = (np.sin(2 * np.pi * pitch * t) + .5 * np.sin(2 * np.pi * pitch * 2.42 * t)) * np.exp(-t * 130)
        put(gears, beat / 2 + .1, click * rng.uniform(.85, 1) * .22)
    for start in (4.35, 12.85, 19.35):  # ときどき、ぜんまいを巻く
        for i in range(9):
            put(gears, start + i * .075, np.sin(2 * np.pi * 2300 * t) * np.exp(-t * 260) * (.10 + .008 * i))
    return sea + echo(rng, gears, .18, .4)


def looped(frequency):
    """1周でちょうど元に戻る、いちばん近い高さ（Hz）。"""
    return round(frequency * SEC) / SEC


def north_night(rng):
    """北方の夜。弱まった風と、寒さで鳴る木のきしみ。"""
    gust = sway(rng, .2, .3, 1.3)
    wind = band(rng, 70, 300, -1.2) * (.3 + .4 * gust) * .6 + band(rng, 280, 800, -1) * gust * .14
    trees = np.zeros(N)
    for start, loud, pitch in ((2.1, .8, 420), (6.7, .5, 560), (7.3, .7, 510), (13.2, 1, 380), (18.0, .45, 610), (20.6, .7, 450)):
        seconds = rng.uniform(.5, .95)
        t, phase = glide((rng.uniform(22, 30), rng.uniform(48, 70), rng.uniform(26, 36)), seconds)
        rub = np.exp(-((phase / (2 * np.pi)) % 1) * 7) - .14
        wood = rub * (np.sin(2 * np.pi * pitch * t) + .5 * np.sin(2 * np.pi * pitch * 1.83 * t))
        put(trees, start, wood * np.sin(np.pi * t / seconds) * loud * .2)
    return wind + echo(rng, trees, .7, .7)


def depot_night(rng):
    """補給基地の夜。秋の虫と、ときどき揺れる天幕。"""
    air = band(rng, 100, 500, -1.2) * sway(rng, .25, .4) * .09
    canvas = band(rng, 130, 700, -1) * sway(rng, 7, 0, 2.5) * sway(rng, .3, 0, 3) * .25
    insects = np.zeros(N)
    for start in np.arange(.3, SEC, 2.4):  # 鈴虫。ふるえながら、ふくらんで消える
        t, phase = glide((4080, 4120, 4090), 1.7)
        ring = .55 + .45 * np.sin(2 * np.pi * 27 * t)
        put(insects, start + rng.uniform(-.1, .1), np.sin(phase) * ring * np.sin(np.pi * t / 1.7) ** 1.3 * rng.uniform(.6, 1) * .16)
    for start in np.arange(.9, SEC, 1.5):  # こおろぎ。短く、4回ずつ
        for i in range(4):
            t, phase = glide((3250, 3180), .055)
            put(insects, start + i * .085, np.sin(phase) * np.sin(np.pi * t / .055) * rng.uniform(.7, 1) * .10)
    return air + canvas + echo(rng, insects, .4, .3)


def tent(rng):
    """帰還の画面の、天幕の中。布が外の風で、ゆっくりふくらむ。"""
    outside = band(rng, 70, 330, -1.3) * sway(rng, .25, .35) * .4
    billow = sway(rng, 1.6, .05, 1.8) * sway(rng, .3, .3)
    flap = sway(rng, 8, 0, 3) * sway(rng, .4, 0, 2.5)
    cloth = band(rng, 110, 520, -1) * billow * .6 + band(rng, 180, 1100, -1) * flap * .5
    ropes = np.zeros(N)
    for start, loud in ((5.2, .8), (14.6, 1), (21.0, .6)):
        t, phase = glide((36, 58, 40), .6)
        rub = np.exp(-((phase / (2 * np.pi)) % 1) * 8) - .12
        put(ropes, start, rub * np.sin(2 * np.pi * 740 * t) * np.sin(np.pi * t / .6) * loud * .09)
    return outside + cloth + ropes


def horn(rng, top, seconds):
    """手回しと電動のサイレンの声。うなりながら上がり、止めると、ゆっくり下がって消える。"""
    t = np.arange(int(seconds * SR)) / SR
    pitch = np.interp(t, (0, .7, 1.6, 4, 5.6, seconds), (.28, .72, 1, 1, .62, .3)) * top
    phase = 2 * np.pi * np.cumsum(pitch * (1 + .004 * np.sin(2 * np.pi * 5.2 * t))) / SR
    tone = sum(np.sin(k * phase + rng.random() * 6) * level for k, level in ((1, 1), (2, .62), (3, .42), (4, .2), (5, .16), (6, .08)))
    return tone * np.interp(t, (0, .5, 1.6, 4, 5.8, seconds), (0, .35, 1, 1, .3, 0))


def alarm(rng, tops):
    """空襲警報。4秒鳴らして8秒休む決まりを、くり返す。遠くの2台目は、少し遅れて、少し低い。"""
    track = np.zeros(N)
    for start in (.2, 12.2):
        for (top, late, loud) in tops:
            put(track, start + late, horn(rng, top, 7.4) * loud)
    return echo(rng, track, .9, .45)


def siren(rng):
    """大空襲の直前の会話。近くの警報と、夜の風。"""
    wind = band(rng, 90, 420, -1.2) * sway(rng, .3, .4) * .10
    return alarm(rng, ((432, 0, .5), (384, .9, .2))) + wind


def bomb(rng):
    """爆撃。遠くの警報の下で、大編隊のうなりが近づき、遠くで高射砲と爆発が響く。"""
    closing = np.interp(T, (0, 9, 18, SEC), (.4, 1, 1, .4))
    drone = np.zeros(N)
    for _ in range(7):  # 少しずつ高さの違う発動機が重なって、うねる
        base, start = rng.uniform(76, 92), rng.random(9)
        for k in range(1, 10):
            drone += np.sin(2 * np.pi * (looped(base * k) * T + start[k - 1])) / k ** 1.1 * (.6 if k == 1 else 1)
    drone *= sway(rng, 1.4, .7) / drone.std()
    air = band(rng, 120, 900, -1.2) * .35
    booms = np.zeros(N)
    rumble, crack = band(rng, 55, 420, -1.4), band(rng, 300, 1600, -1)
    for start, loud in ((5.6, .7), (6.1, .45), (9.3, 1), (10.4, .5), (17.4, .8), (17.8, .5), (18.3, .4), (21.7, .9)):
        t = np.arange(int(2.4 * SR)) / SR
        at = int(start * SR)
        body = np.roll(rumble, -at)[:len(t)] * np.exp(-t / .5) + np.roll(crack, -at)[:len(t)] * np.exp(-t / .06) * .35
        put(booms, start, body * np.clip(t / .012, 0, 1) * loud * 2.4)
    return (drone + air) * closing * .8 + alarm(rng, ((432, 0, .85), (384, .9, .4))) + echo(rng, booms, .8, .4)


def homeward(rng):
    """結末の夕焼けの道。遠くと近くの、ひぐらし。"""
    breeze = band(rng, 150, 900, -1.3) * sway(rng, .2, .5) * .06
    calls = np.zeros(N)
    for start, loud, pitch in ((.8, 1, 4150), (5.3, .4, 4420), (8.6, .75, 4020), (13.4, .35, 4480), (16.2, .95, 4120), (20.4, .4, 4380)):
        at = 0.0
        for i in range(26):  # かなかなかな……と、だんだん遅く、低く、小さくなる
            t, phase = glide((pitch * (1 - .0035 * i) * 1.02, pitch * (1 - .0035 * i) * .97), .085)
            swell = min(1, (i + 1) / 5) * (1 - i / 26) ** .8
            put(calls, start + at, np.sin(phase) * np.sin(np.pi * t / .085) ** .8 * swell * loud * .22)
            at += .105 + .0028 * i
    return breeze + echo(rng, calls, 1.0, .6)


def den(rng):
    """枯れ井戸の底の賭場。井戸の口を抜ける低い風と、しずく、行灯の芯がはぜる音。"""
    air = band(rng, 60, 240, -1.4) * (.10 + .16 * sway(rng, .3, .2, 1.4)) + band(rng, 240, 900, -1.6) * .03
    drops, wicks = np.zeros(N), np.zeros(N)
    t = np.arange(int(.12 * SR)) / SR
    for start, pitch, loud in ((1.3, 940, 1), (4.9, 1180, .6), (8.2, 880, .9), (11.4, 1060, .7), (15.1, 960, 1), (15.32, 1420, .35), (18.9, 1120, .7), (21.8, 900, .85)):
        put(drops, start, np.sin(2 * np.pi * pitch * (t + 2.2 * t ** 2)) * np.exp(-t * 42) * loud * .5)
    s = np.arange(int(.012 * SR)) / SR
    for start in np.sort(rng.uniform(.3, SEC - .5, 34)):
        put(wicks, start, rng.standard_normal(len(s)) * np.exp(-s * 520) * rng.uniform(.04, .13))
    return air + echo(rng, drops, 1.4, .8) + wicks


def rain(rng):
    """ゲームオーバーの、雨の補給地。降りつづく雨と、天幕と水たまりを打つ粒。"""
    fall = band(rng, 700, 6500, -1) * sway(rng, .3, .7) * .34 + band(rng, 150, 700, -1) * sway(rng, .25, .6) * .16
    canvas, pools = np.zeros(N), np.zeros(N)
    t = np.arange(int(.05 * SR)) / SR
    for start in rng.uniform(0, SEC, 900):  # 天幕の布を打つ、低く短い音
        tap = np.sin(2 * np.pi * rng.uniform(170, 420) * t) + rng.standard_normal(len(t)) * .35
        put(canvas, start, tap * np.exp(-t * rng.uniform(90, 160)) * rng.uniform(.1, 1) ** 2 * .5)
    s = np.arange(int(.14 * SR)) / SR
    for start in rng.uniform(0, SEC, 60):   # 水たまりに落ちるしずく
        f = rng.uniform(650, 1500)
        put(pools, start, np.sin(2 * np.pi * (f * s + f * 1.5 * s ** 2)) * np.exp(-s * rng.uniform(40, 75)) * rng.uniform(.15, 1) ** 2 * .45)
    return fall + canvas + echo(rng, pools, .3, .3)


def west_rain(rng):
    """雨の西方の道。葉を打つ雨と、竹から落ちるしずくと、泥の水たまり。虫も鳥も鳴かない。"""
    fall = band(rng, 600, 6000, -1) * sway(rng, .3, .65) * .34 + band(rng, 120, 600, -1) * sway(rng, .2, .6) * .15
    leaves, pools = np.zeros(N), np.zeros(N)
    t = np.arange(int(.03 * SR)) / SR
    for start in rng.uniform(0, SEC, 1100):  # 葉を打つ、短く乾いた音
        tap = np.sin(2 * np.pi * rng.uniform(700, 1700) * t) * .4 + rng.standard_normal(len(t)) * .5
        put(leaves, start, tap * np.exp(-t * rng.uniform(180, 320)) * rng.uniform(.1, 1) ** 2 * .4)
    s = np.arange(int(.16 * SR)) / SR
    for start in rng.uniform(0, SEC, 85):    # わだちの水たまりに落ちるしずく
        f = rng.uniform(420, 1100)
        put(pools, start, np.sin(2 * np.pi * (f * s + f * 1.5 * s ** 2)) * np.exp(-s * rng.uniform(35, 65)) * rng.uniform(.15, 1) ** 2 * .5)
    return fall + leaves + echo(rng, pools, .4, .3)


def loudness(x):
    """耳の感じ方に合わせた大きさ（A特性）。"""
    f = np.fft.rfftfreq(len(x), 1 / SR) ** 2
    a = 1.2589 * 12194 ** 2 * f ** 2 / ((f + 20.6 ** 2) * np.sqrt((f + 107.7 ** 2) * (f + 737.9 ** 2)) * (f + 12194 ** 2))
    return np.fft.irfft(np.fft.rfft(x) * a, len(x)).std()


def convert(source, target, *options):
    subprocess.run(['afconvert', str(source), str(target), *options], check=True)


def murmur_level(folder):
    """試合のざわめきの大きさ。環境音は、すべてこれにそろえる。"""
    data = re.search(r"murmur: '([^']+)'", (ROOT / 'js/match_sound_data.js').read_text())[1]
    volume = float(re.search(r'MURMUR_VOLUME = ([\d.]+)', (ROOT / 'js/match_sound.js').read_text())[1])
    (folder / 'murmur.mp3').write_bytes(base64.b64decode(data))
    convert(folder / 'murmur.mp3', folder / 'murmur.wav', '-f', 'WAVE', '-d', f'LEI16@{SR}', '-c', '1')
    with wave.open(str(folder / 'murmur.wav')) as f:
        return loudness(np.frombuffer(f.readframes(f.getnframes()), np.int16) / 32768) * volume


def clear_times(data):
    """作った時刻を消す。同じ音なら、いつ作っても同じファイルになる。"""
    result = bytearray(data)
    for box in (b'mvhd', b'tkhd', b'mdhd'):
        at = data.index(box) + 8  # 箱の名前4バイトと、版などの4バイトの次
        result[at:at + 8] = bytes(8)
    return bytes(result)


def save(folder, name, sound):
    margin = SR * MARGIN_SEC
    return encode(folder, name, np.concatenate([sound[-margin:], sound, sound[:margin]]))


def encode(folder, name, sound):
    """sound/ に書き出し、番号を返す。"""
    with wave.open(str(folder / f'{name}.wav'), 'wb') as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes((sound * 32767).astype('<i2').tobytes())
    target = ROOT / f'sound/{name}.m4a'
    convert(folder / f'{name}.wav', target, '-f', 'm4af', '-d', 'aac', '-b', str(BIT_RATE))
    target.write_bytes(clear_times(target.read_bytes()))
    return hashlib.md5(target.read_bytes()).hexdigest()[:8]


# 名前: (乱数の種, 作り方, 音量の倍率)。鳥や歯車のように、間の空く音は、平均でそろえると大きすぎるので下げる
SOUNDS = {
    'north': (11, north, 1),
    'west': (27, west, 1),
    'south': (31, south, 1),
    'curse': (43, curse, 1),
    'depot': (57, depot, 1),
    'hq': (61, hq, .7),
    'karakuri': (71, karakuri, 1),
    'north_night': (83, north_night, .8),
    'depot_night': (97, depot_night, .8),
    'tent': (101, tent, .8),
    'siren': (109, siren, 1),
    'bomb': (113, bomb, 1),
    'homeward': (127, homeward, .8),
    'den': (131, den, .9),
    'rain': (137, rain, .8),
    'west_rain': (139, west_rain, .8),
}

if __name__ == '__main__':
    (ROOT / 'sound').mkdir(exist_ok=True)
    rows = []
    with tempfile.TemporaryDirectory() as temp:
        folder = Path(temp)
        level = murmur_level(folder)
        for name, (seed, make, scale) in SOUNDS.items():
            raw = make(np.random.default_rng(seed))
            sound = raw / np.abs(raw).max() * .8
            version = save(folder, name, sound)
            rows.append(f"  {name}: {{ src: 'sound/{name}.m4a?v={version}', volume: {scale * level / loudness(sound):.3f} }},")
    (ROOT / 'js/ambience_data.js').write_text(
        '// 環境音の場所と音量（自動生成。手で直さない。tools/sound/ambience.py で作り直す）\n'
        f'export const LOOP = {{ startSec: {MARGIN_SEC}, endSec: {MARGIN_SEC + SEC} }}; // くり返す範囲\n'
        'export const AMBIENCE_SOUNDS = {\n' + '\n'.join(rows) + '\n};\n', encoding='utf-8')
