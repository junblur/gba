"""賭場のサイコロが転がる音と、当たり・総取りの音を計算で作る。sound/dice.m4a・den_*.m4a と js/dice_data.js を書き出す。

録音は使わない。サイコロの長さは、絵が止まるまで（js/ui_den.js の FIRST_MS と ROLL_MS）に合わせる。
使い方（Mac。numpy が要る）: python3 tools/sound/dice.py
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, encode

SEED = 173
FIRST_SEC = 1.0  # 1つ目が止まる時刻
ROLL_SEC = 2.6  # 2つ目が止まる時刻（選ぶのを待つ間は数えない）。最後のひと当たりが、この少し前になる
TAIL_SEC = .5
PEAK = .9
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


def add(out, sound, at):
    first = int(at * SR)
    out[first:first + len(sound)] += sound[:len(out) - first]


def fade_end(out, sec=.1):
    return out * np.clip((len(out) - np.arange(len(out))) / (sec * SR), 0, 1)


def tumble(rng, sec, dice):
    """サイコロごとの、高さと「跳ねる時刻と強さ」の並びから、転がる音を作る。"""
    out = np.zeros(int((sec + TAIL_SEC) * SR))
    for tune, hits in dice:
        for at, loud in hits:
            add(out, tap(rng, loud * rng.uniform(.75, 1), tune * rng.uniform(.985, 1.015)), at)
    return fade_end(out)


def roll(rng):
    """2つとも転がり、1つ目が FIRST_SEC で止まる。2つ目は、選ぶのを待つ間、音を立てずに回る。"""
    first = bounces(rng, .02, FIRST_SEC - .14, .19) + [(FIRST_SEC - .05, .7)]
    return tumble(rng, FIRST_SEC, ((1, first), (1.07, bounces(rng, .09, FIRST_SEC, .16))))


def settle(rng):
    """選んだあと。2つ目が、だんだん間をあけて転がり、止まる。"""
    sec = ROLL_SEC - FIRST_SEC
    hits = [(at, .5 - at * .12) for at in (.1, .2, .32, .46, .63, .83, 1.06, 1.3)] + [(sec - .05, .8)]
    return tumble(rng, sec, ((1.07, hits),))


def clapper(rng, loud):
    """拍子木。乾いた木の「チョン」。"""
    t = np.arange(int(.25 * SR)) / SR
    wood = sum(np.sin(2 * np.pi * pitch * t) * level * np.exp(-t / fade) for pitch, level, fade in ((1180, 1, .03), (1890, .7, .02), (2960, .4, .012)))
    return (wood + rng.standard_normal(len(t)) * np.exp(-t / .002) * .5) * loud


def bell(pitch, loud, sec=1.2):
    """小さな鈴の「リーン」。"""
    t = np.arange(int(sec * SR)) / SR
    return sum(np.sin(2 * np.pi * pitch * ratio * t) * level * np.exp(-t / (sec * fade)) for ratio, level, fade in ((1, 1, .28), (2.76, .4, .14), (5.4, .2, .06))) * loud


def drum(rng, loud, pitch=62):
    """大きな太鼓の「ドン」。"""
    t = np.arange(int(.9 * SR)) / SR
    skin = np.sin(2 * np.pi * (pitch * t + 1.6 * (1 - np.exp(-t / .03)))) * np.exp(-t / .22)
    return (skin + rng.standard_normal(len(t)) * np.exp(-t / .008) * .25) * loud


def hit(rng):
    """丙と乙の当たり。拍子木ひとつと、鈴。"""
    out = np.zeros(int(1.3 * SR))
    add(out, clapper(rng, .8), .02)
    for at, pitch in ((.12, 1568), (.22, 2093)):
        add(out, bell(pitch, .35, 1), at)
    return fade_end(out)


def grand(rng):
    """甲と固有の当たり。太鼓と拍子木のあとに、鈴が駆け上がる。"""
    out = np.zeros(int(2.4 * SR))
    add(out, drum(rng, 1), .02)
    for at, loud in ((.02, .7), (.3, .5), (.42, .55), (.52, .6), (.6, .7)):
        add(out, clapper(rng, loud), at)
    add(out, drum(rng, .8), .6)
    for index, pitch in enumerate((1175, 1319, 1568, 1760, 2349)):
        add(out, bell(pitch, .28, 1.5), .3 + index * .075)
    return fade_end(out, .4)


def weak(rng):
    """赤い目。低い太鼓と、にごった鐘。"""
    out = np.zeros(int(1.3 * SR))
    add(out, drum(rng, .7, 52), .02)
    add(out, bell(311, .4, 1) + bell(330, .35, 1), .1)
    return fade_end(out)


def seize(rng):
    """総取り。重い太鼓が2つ鳴り、低い風のうなりが寄ってくる。"""
    out = np.zeros(int(3 * SR))
    for at, loud in ((.02, 1), (.55, .85)):
        add(out, drum(rng, loud, 46), at)
    t = np.arange(len(out)) / SR
    swell = np.clip(t / .9, 0, 1) * np.clip((3 - t) / 1.4, 0, 1)
    moan = np.sin(2 * np.pi * (118 * t + 9 * np.sin(2 * np.pi * .45 * t))) + .6 * np.sin(2 * np.pi * (124.5 * t + 9 * np.sin(2 * np.pi * .45 * t)))
    return fade_end(out + moan * swell * .16, .3)


def pair(rng):
    """ゾロ目の掛け声。拍子木が「チョン、チョン」と鳴り、鈴が2つそろう。"""
    out = np.zeros(int(1.4 * SR))
    for at, loud in ((.02, .7), (.24, .9)):
        add(out, clapper(rng, loud), at)
    for pitch in (1568, 2349):
        add(out, bell(pitch, .3, 1.1), .26)
    return fade_end(out)


def spill(rng):
    """丼のふちで「カチン」と跳ね、板の床を「コツ、コツ、コロロ」と転がる。"""
    out = np.zeros(int(1.4 * SR))
    add(out, tap(rng, 1, 1.12), .1)
    t = np.arange(int(.12 * SR)) / SR
    for at, loud in ((.52, .9), (.74, .6), (.88, .42), (.97, .32), (1.04, .24), (1.1, .18)):
        knock = np.sin(2 * np.pi * rng.uniform(400, 460) * t) * np.exp(-t / .018) + rng.standard_normal(len(t)) * np.exp(-t / .002) * .4
        add(out, knock * loud, at)
    return fade_end(out)


def snack(rng):
    """狐のつまみ食い。「シャク、シャク、シャク」と3口かじり、「ゴクン」と飲む。口の動き（style.css の dn-bite）とそろえる。"""
    out = np.zeros(int(2 * SR))
    for at in (.84, 1.08, 1.32):
        t = np.arange(int(.14 * SR)) / SR
        grains = np.repeat(rng.random(len(t) // 180 + 1), 180)[:len(t)] ** 2
        crunch = np.convolve(rng.standard_normal(len(t)), np.ones(5) / 5, 'same')
        add(out, crunch * grains * np.exp(-t / .05) * 1.4, at)
    t = np.arange(int(.16 * SR)) / SR
    add(out, np.sin(2 * np.pi * (230 * t - 480 * t ** 2)) * np.sin(np.pi * t / .16) ** 2 * .6, 1.62)
    return fade_end(out)


# 名前: (ファイル, 作り方, 音量)
SOUNDS = {
    'roll': ('dice', roll, .34),
    'settle': ('dice_settle', settle, .27),
    'hit': ('den_hit', hit, .3),
    'grand': ('den_grand', grand, .42),
    'weak': ('den_weak', weak, .36),
    'seize': ('den_seize', seize, .46),
    'pair': ('den_pair', pair, .32),
    'spill': ('den_spill', spill, .34),
    'snack': ('den_snack', snack, .34),
}


if __name__ == '__main__':
    lines = []
    with tempfile.TemporaryDirectory() as temp:
        for name, (file, make, volume) in SOUNDS.items():
            sound = make(np.random.default_rng(SEED))
            version = encode(Path(temp), file, sound / np.abs(sound).max() * PEAK)
            lines.append(f"  {name}: {{ src: 'sound/{file}.m4a?v={version}', volume: {volume / PEAK:.3f} }},\n")
            print(name, round(len(sound) / SR, 2), '秒', '最大で鳴る時刻', round(np.abs(sound).argmax() / SR, 2))
    (ROOT / 'js/dice_data.js').write_text(
        '// 賭場のサイコロと、当たり・総取りの音の場所と音量（自動生成。手で直さない。tools/sound/dice.py で作り直す）\n'
        f"export const DICE_SOUNDS = {{\n{''.join(lines)}}};\n", encoding='utf-8')
