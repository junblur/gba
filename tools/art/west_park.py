#!/usr/bin/env python3
"""西方の球場（夕焼けの密林）の、打席の画面の遠景を描き、js/west_park_art.js に書く。

使い方: python3 tools/art/west_park.py
筆と色は、西方の景色（fronts.py の west）と同じ。sky は動かない空・山・金色の仏塔、trees は風で揺れる木と竹。
柵の上の線（js/duel_view.js の FENCE_Y）から下は、柵に隠れる。
"""
import json
import os

from front_brush import Brush, ramp, rgb
from fronts import bamboo, pagoda
from snow_park import H, KEY, W, encode

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'js', 'west_park_art.js'))
FAR = ramp('#8c7a78', '#9c8a7e', '#b09a84', '#cbb08c')
MID = ramp('#4f5a42', '#65694a', '#817c50', '#ab9a5c')
NEAR = ramp('#33402f', '#475438', '#667044', '#978f52')
HAZE = rgb('#fbd8a8')


def sky():
    b = Brush(41)
    r = b.random
    b.gradient(0, H, ramp('#7f8fbe', '#a596b8', '#cc9fa6', '#e8ad8f', '#f6c488', '#fde0a2'))
    for cloud in ((112, 15, .85), (208, 9, .8), (296, 19, .7)):
        b.cloud(*cloud, tones=('#c08c98', '#f0b898', '#ffdcac'))
    b.ridge(58, 24, *ramp('#c39a94', '#d8ae98'), 23)
    b.mist(55, 5, HAZE, 1)
    b.ridge(64, 14, *ramp('#a28784', '#bb9c88'), 31)
    pagoda(b, 58, 56, .95)
    for x in range(-8, W + 16, 14):
        b.bush(x, 68 + r.randint(-2, 2), 14, 9 + r.randint(0, 3), FAR, 60, 4)
    b.mist(63, 4, HAZE, 3, .5)
    return b.image.crop((0, 0, W, H))


def trees():
    b = Brush(42)
    b.image.paste(KEY, (0, 0, *b.image.size))
    r = b.random
    for x in range(-8, W + 16, 13):
        b.bush(x, 71 + r.randint(-2, 2), 13, 8 + r.randint(0, 4), MID, 80, 5)
    bark = ramp('#4a4038', '#6a5846', '#8c7354', '#b0946a')
    for x, h, lean, s in ((104, 46, -5, .72), (168, 40, 5, .62), (246, 48, 6, .76)):
        top = b.trunk(x, 72, h, lean, 3.2 * s, bark, ring=9)
        for ox, oy, rx, ry in ((-17, 5, 17, 9), (17, 4, 18, 9), (0, -7, 21, 11), (-6, 2, 15, 9), (9, 1, 14, 8)):
            b.bush(top[0] + ox * s, top[1] + oy * s, rx * s, ry * s, MID, 80, 5)
    stalk = ramp('#3e4a30', '#66703e', '#98984e', '#c9bd6a')
    for i, (x, h, lean) in enumerate(((8, 66, 7), (18, 56, 9), (206, 58, -6), (304, 62, -8), (314, 70, -5))):
        bamboo(b, x, 74, h, lean, 1.5, stalk, NEAR, i)
    return b.image.crop((0, 0, W, H))


def main():
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/west_park.py）。手で直さない。\nexport const WEST_PARK_ART = {\n')
        for name, im in (('sky', sky()), ('trees', trees())):
            f.write(f'  {name}: {json.dumps(encode(im), separators=(",", ":"))},\n')
        f.write('};\n')


if __name__ == '__main__':
    main()
