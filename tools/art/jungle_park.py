#!/usr/bin/env python3
"""密林の奥の球場の、打席の画面の遠景を描き、js/jungle_park_art.js に書く。

使い方: python3 tools/art/jungle_park.py
空は見えない。奥ほど霧で白い緑にかすみ、枝のすき間から日の光がさしこむ。sky は動かない奥の木立と光、trees は風で揺れる葉・つる・シダ。
柵の上の線（js/duel_view.js の FENCE_Y）から下は、柵に隠れる。
"""
import json
import math
import os

from PIL import Image

from front_brush import Brush, ramp, rgb
from jungle_life import GLIDER, HORNBILL, ORANGUTAN, RAFFLESIA, sprite, stick
from snow_park import H, KEY, W, encode

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'js', 'jungle_park_art.js'))
MIST = ramp('#2c5a46', '#3f7452', '#5d9263', '#86b478', '#aed08c')
FAR = ramp('#4f8660', '#5f966a', '#74a874', '#8fbd80')
MID = ramp('#1f4a38', '#2c6042', '#3f7c4a', '#63a052')
NEAR = ramp('#12332a', '#1b4a34', '#2d6a3c', '#55983f')
BARK = ramp('#2a2a26', '#433c30', '#62543e', '#86744f')
FAR_BARK = ramp('#466f58', '#4f7a5f', '#5d8868', '#6d9872')
LIGHT = rgb('#f2f6b4')
IVY_ABOVE, IVY_ROWS = 9, 32           # 柵の線より上へ出る高さと、ツタの絵の高さ


def giant(b, x, width, bark, root=10):
    """天までとどく太い木。根元は、板のように広がる。"""
    for y in range(-2, H + 6):
        spread = max(0, y - (H - 16)) / 16
        half = width * (1 + root / 10 * spread ** 2)
        for k in range(int(-half), int(half) + 1):
            u = k / (half + .01)
            tone = bark[3] if u < -.62 else bark[2] if u < -.15 else bark[1] if u < .5 else bark[0]
            if (k * 5 + int(3 * math.sin(y / 9 + k))) % 11 == 0:
                tone = bark[max(0, bark.index(tone) - 1)]
            b.put(x + k + 1.5 * math.sin(y / 23 + x), y, tone)


def vine(b, x0, x1, y, sag, tones):
    """木から木へ渡るつる。"""
    for i in range(int(x1 - x0)):
        t = i / (x1 - x0)
        yy = y + sag * 4 * t * (1 - t)
        b.put(x0 + i, yy, tones[1])
        b.put(x0 + i, yy + 1, tones[0])
        if i % 7 == 3:
            b.leaf(x0 + i, yy + 2, 3, 1.3, tones[3])


def sky():
    b = Brush(71)
    r = b.random
    b.gradient(0, H, MIST)
    for x in range(-6, W + 12, 9):      # 奥の細い木立。高い木の下は日が届かず、下草は少ない
        b.trunk(x + r.randint(-3, 3), H + 4, H + 8, r.randint(-5, 5), r.uniform(1, 2.2), FAR_BARK, ring=13)
    for x in range(-8, W + 16, 15):
        b.bush(x + 4, 6 + r.randint(-4, 6), 17, 11, FAR, 70, 4)
    for x, wide in ((8, 9), (76, 7), (170, 10), (232, 7), (292, 11)):     # フタバガキの巨木
        giant(b, x, wide, BARK)
    for top, lean, wide in ((96, 34, 9), (120, 38, 15), (190, 30, 9), (246, 26, 11), (26, 30, 10)):     # さしこむ日の光
        for y in range(H):
            t = y / H
            left = top + lean * t
            for x in range(int(left), int(left + wide * (1 + .6 * t))):
                b.blend(x, y, LIGHT, .34 - .12 * t)
    for x in range(-8, W + 16, 12):     # 切り開いた所のふちだけは、日が当たって、やぶになる
        b.bush(x, 68 + r.randint(-2, 3), 13, 9 + r.randint(0, 4), MID, 80, 5)
    b.draw.line([(140, 61), (184, 56)], fill=BARK[0], width=3)      # 鳥のとまる枝
    b.draw.line([(140, 60), (184, 55)], fill=BARK[2])
    stick(b.image, HORNBILL, 142, 43)
    stick(b.image, ORANGUTAN, 24, 31)
    stick(b.image, ORANGUTAN[:20], 248, 30, flip=True)
    return b.image.crop((0, 0, W, H))


def trees():
    b = Brush(72)
    b.image.paste(KEY, (0, 0, *b.image.size))
    r = b.random
    for x in range(-10, W + 18, 17):    # 頭の上をおおう葉
        b.bush(x, -2 + r.randint(-3, 3), 17, 10 + r.randint(0, 6), NEAR, 90, 6)
    for x0, x1, y, sag in ((-10, 76, 24, 9), (76, 170, 16, 14), (170, 232, 20, 13), (232, 330, 24, 9)):     # 猿のつかまるつる
        vine(b, x0, x1, y, sag, NEAR)
    for x, long in ((60, 26), (92, 34), (112, 24), (196, 40), (214, 30), (276, 36), (306, 28), (4, 34)):     # 垂れたつる
        for y in range(6, 6 + long):
            b.put(x + 1.6 * math.sin(y / 6 + x), y, NEAR[2])
            b.put(x + 1 + 1.6 * math.sin(y / 6 + x), y, NEAR[0])
            if y % 4 == 0:
                b.leaf(x + 1.6 * math.sin(y / 6 + x), y, 4, .6 if y % 8 else 2.5, NEAR[3])
    return b.image.crop((0, 0, W, H))


def ivy():
    """柵をおおう、つる・ツタ・シダ。ところどころに板がのぞき、足元に大きな花が咲く。上の端が、柵の線より IVY_ABOVE だけ高い。"""
    b = Brush(73)
    b.image.paste(KEY, (0, 0, *b.image.size))
    r = b.random
    for x in range(-6, W + 12, 7):
        if (x // 7) % 9 in (3, 4):     # 板ののぞく所
            b.bush(x, 9 + r.randint(0, 2), 7, 4, NEAR, 26, 4)
            continue
        for y in (11, 18, 25):
            b.bush(x + r.randint(-2, 2), y + r.randint(-2, 2), 8, 6, (NEAR, MID)[r.random() < .35], 34, 5)
    for i in range(13):     # からみ合うつる
        x = i * 26 + r.randint(-6, 6)
        vine(b, x, x + 34, 9 + r.randint(0, 5), r.randint(2, 4), NEAR)
    for i, x in enumerate(range(6, W, 29)):
        b.fern(x + r.randint(-5, 5), 30, 13 + i % 3 * 3, MID if i % 2 else NEAR, i)
    for x in (34, 172, 262):
        stick(b.image, RAFFLESIA, x, 18)
    for i in range(24):     # 小さな花
        x, y = r.randint(2, W - 3), r.randint(8, 22)
        b.put(x, y, rgb('#f6d26a')); b.put(x + 1, y, rgb('#f29a8c' if i % 2 else '#fbf3d0'))
    return b.image.crop((0, 0, W, IVY_ROWS))


def glider():
    im = sprite(GLIDER)
    out = Image.new('RGB', im.size, KEY)
    out.paste(im, (0, 0), im)
    return out


def main():
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/jungle_park.py）。手で直さない。\nexport const JUNGLE_PARK_ART = {\n')
        for name, im in (('sky', sky()), ('trees', trees()), ('ivy', ivy()), ('glider', glider())):
            f.write(f'  {name}: {json.dumps(encode(im), separators=(",", ":"))},\n')
        f.write('};\n')


if __name__ == '__main__':
    main()
