#!/usr/bin/env python3
"""第4戦の球場（司令本部の前庭）の、打席の画面の遠景を描き、js/hq_park_art.js に書く。

使い方: python3 tools/art/hq_park.py
石と窓の色は、会話の景色（headquarters.py）と同じ。旗・紋章・文字・白い幕は描かない（幕は、白い球や手袋が見えなくなるため）。
試合中に見えるのは、得点の表示と柵のあいだの細い帯だけなので、1階の窓・柱・丸い木がそこに来るように描く。
sky は動かない空と建物、trees は風で揺れる木。
"""
import json
import os

import headquarters as hq
from front_brush import Brush, ramp, rgb
from snow_park import H, KEY, W, encode

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'js', 'hq_park_art.js'))
TOP = 86                               # 描いた絵の、この行から下を切り出す
LEFT, RIGHT, EAVES = 30, 290, TOP + 24
CENTER = 160
PORCH = 34                             # 車寄せの、中心から端まで
UPPER, LOWER = (TOP + 29, 10), (TOP + 47, 14)     # 窓の上の端と高さ
WINDOWS = (40, 58, 76, 94, 112, 200, 218, 236, 254, 272)
COLUMNS = (-30, -17, 12, 25)           # 車寄せの中心からの位置
FAR = ramp('#7fa79a', '#8fb5a0', '#a4c5a8', '#bbd5b5')
LEAF = ramp('#3f6e54', '#4f8159', '#699a62', '#8db574')
BARK = ramp('#55493c', '#76654c', '#96825e', '#b39f76')
TALL, LOW = 1.1, .72
TREES = ((10, TOP + 80, TALL), (310, TOP + 80, TALL), (49, TOP + 82, LOW), (85, TOP + 82, LOW), (121, TOP + 82, LOW), (209, TOP + 82, LOW), (245, TOP + 82, LOW), (281, TOP + 82, LOW))


def porch(b):
    """中央の車寄せ。三角の屋根を4本の柱で支える。"""
    left, right = CENTER - PORCH, CENTER + PORCH
    hq.wall(b, left, right, EAVES)
    b.draw.polygon([(left - 6, EAVES), (CENTER, TOP + 6), (right + 6, EAVES)], fill=hq.STONE[2])
    b.draw.polygon([(left + 3, EAVES - 2), (CENTER, TOP + 10), (right - 3, EAVES - 2)], fill=hq.STONE[3])
    b.draw.line([(left - 6, EAVES), (CENTER, TOP + 6)], fill=hq.STONE[4], width=2)
    b.draw.line([(CENTER, TOP + 6), (right + 6, EAVES)], fill=hq.STONE[1], width=2)
    hq.cornice(b, left - 2, right + 2, EAVES + 3)
    b.draw.rectangle([left + 4, EAVES + 7, right - 4, TOP + H], fill=hq.STONE[0])
    b.draw.rectangle([CENTER - 9, TOP + 41, CENTER + 9, TOP + H], fill=rgb('#5b5350'))
    b.draw.line([(CENTER, TOP + 41), (CENTER, TOP + H)], fill=rgb('#463f3f'))
    b.draw.rectangle([CENTER - 11, TOP + 39, CENTER + 11, TOP + 41], fill=hq.STONE[3])
    for column in COLUMNS:
        for dx in range(6):
            b.draw.line([(CENTER + column + dx, EAVES + 7), (CENTER + column + dx, TOP + H)], fill=hq.STONE[4 if dx < 2 else 3 if dx < 4 else 1])


def sky():
    b = Brush(71)
    b.gradient(TOP, TOP + H, ramp('#7db7de', '#97c6e4', '#b0d5ea', '#c9e3ee', '#dfeeec'))
    for x, y, size in ((40, 9, .7), (270, 11, .75)):
        b.cloud(x, TOP + y, size)
    for x in range(-10, W + 20, 15):
        b.bush(x, TOP + 66 + b.random.randint(-3, 2), 15, 13, FAR, 70, 4)
    b.draw.polygon([(LEFT - 4, EAVES - 3), (LEFT + 6, TOP + 11), (RIGHT - 6, TOP + 11), (RIGHT + 4, EAVES - 3)], fill=hq.ROOF[1])
    for y in range(TOP + 14, EAVES - 4, 4):
        b.draw.line([(LEFT + 3, y), (RIGHT - 3, y)], fill=hq.ROOF[0])
    b.draw.line([(LEFT + 6, TOP + 11), (RIGHT - 6, TOP + 11)], fill=hq.ROOF[2])
    hq.wall(b, LEFT, RIGHT, EAVES)
    hq.cornice(b, LEFT, RIGHT, EAVES)
    b.draw.rectangle([LEFT, TOP + 43, RIGHT, TOP + 44], fill=hq.STONE[4])
    for x in WINDOWS:
        for y, height in (UPPER, LOWER):
            hq.window(b, x, y, 8, height)
    porch(b)
    return b.image.crop((0, TOP, W, TOP + H))


def trees():
    b = Brush(72)
    b.image.paste(KEY, (0, 0, *b.image.size))
    for x, y, size in TREES:
        hq.clipped_tree(b, x, y, size, LEAF, BARK)
    return b.image.crop((0, TOP, W, TOP + H))


def main():
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/hq_park.py）。手で直さない。\nexport const HQ_PARK_ART = {\n')
        for name, im in (('sky', sky()), ('trees', trees())):
            f.write(f'  {name}: {json.dumps(encode(im), separators=(",", ":"))},\n')
        f.write('};\n')
    print(OUT)


if __name__ == '__main__':
    main()
