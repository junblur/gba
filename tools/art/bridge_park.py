#!/usr/bin/env python3
"""第5戦の球場（大空襲のあとの南方）の、打席の画面の遠景を描き、js/bridge_park_art.js に書く。

使い方: python3 tools/art/bridge_park.py
試合中に見えるのは、得点の表示と柵のあいだの細い帯だけなので、木の橋・防空壕・折れた椰子の根元がそこに来るように描く。
sky は動かない空・煙・川・橋・防空壕、trees は風で揺れる椰子と新しい芽。橋の前には木を置かない。
"""
import json
import math
import os

from front_brush import Brush, ramp, rgb
from snow_park import H, KEY, W, encode

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'js', 'bridge_park_art.js'))
FAR = ramp('#7f9c8e', '#8fab98', '#a3baa0', '#b9c9aa')
MID = ramp('#3f6650', '#507a56', '#6b9360', '#93b06c')
DRY = ramp('#5e5238', '#7d6c44', '#9c8a56', '#b9a86c')            # 枯れた葉
SPROUT = ramp('#2f7a44', '#48a04e', '#76c45a', '#a8e070')         # 新しい芽
BARK = ramp('#3f372e', '#62533f', '#867354', '#a8946c')
WOOD = ramp('#4c3826', '#775737', '#a47c4c', '#cfa869')
WATER = ramp('#6d93a0', '#86aab2', '#a6c3c4', '#d3e0d6')
SOIL = ramp('#5f5038', '#83704c', '#a48e62', '#c0aa7a')
SMOKE = rgb('#6f757e')
BRIDGE = (92, 226)                     # 橋の左右の端
DECK, WATERLINE = 49, 58               # 橋の板の上の線と、川の水ぎわ


def smoke(b, x, base, height, seed):
    """遠くに残る煙。上ほど広がって、うすくなる。"""
    for y in range(base, base - height, -1):
        t = (base - y) / height
        mid = x + 9 * t + 3 * math.sin(y / 6 + seed)
        half = 1.5 + 7 * t
        for xx in range(int(mid - half), int(mid + half) + 1):
            b.blend(xx, y, SMOKE, .8 * (1 - t) ** .7 * (1 - abs(xx - mid) / (half + 1) * .5))


def river(b):
    left, right = BRIDGE
    b.draw.rectangle([left - 8, WATERLINE, right + 8, H], fill=WATER[1])
    for y in range(WATERLINE, H):
        for x in range(left - 8, right + 9):
            wave = math.sin(x / 5 + y * 1.9)
            if wave > .82:
                b.put(x, y, WATER[3] if y % 3 == 0 else WATER[2])
            elif wave < -.85:
                b.put(x, y, WATER[0])
    for x0, sign in ((left - 8, 1), (right + 8, -1)):            # 両岸の土手
        b.draw.polygon([(x0 - sign * 40, WATERLINE - 5), (x0 + sign * 2, WATERLINE - 5), (x0 + sign * 13, H), (x0 - sign * 40, H)], fill=SOIL[1])
        b.draw.line([(x0 - sign * 40, WATERLINE - 5), (x0 + sign * 2, WATERLINE - 5)], fill=SOIL[3])


def bridge(b):
    """架け直した木の橋。板・手すり・斜めの筋交い。"""
    left, right = BRIDGE
    for x in range(left + 8, right, 23):                          # 橋の足
        b.draw.rectangle([x, DECK + 4, x + 3, H], fill=WOOD[1])
        b.draw.line([(x, DECK + 4), (x, H)], fill=WOOD[2])
        b.draw.line([(x + 3, DECK + 4), (x + 3, H)], fill=WOOD[0])
        if x + 23 < right:
            b.draw.line([(x + 4, DECK + 5), (x + 22, H - 5)], fill=WOOD[0])
            b.draw.line([(x + 22, DECK + 5), (x + 4, H - 5)], fill=WOOD[1])
    b.draw.rectangle([left - 8, DECK, right + 8, DECK + 3], fill=WOOD[2])
    b.draw.line([(left - 8, DECK), (right + 8, DECK)], fill=WOOD[3])
    b.draw.line([(left - 8, DECK + 4), (right + 8, DECK + 4)], fill=WOOD[0])
    for i, x in enumerate(range(left - 8, right + 9, 6)):
        b.draw.line([(x, DECK + 1), (x, DECK + 3)], fill=WOOD[1])
        if i % 5 == 2:                                             # 新しい板
            b.draw.rectangle([x + 1, DECK + 1, x + 5, DECK + 3], fill=WOOD[3])
    for x in range(left - 6, right + 8, 12):
        b.draw.rectangle([x, DECK - 7, x + 1, DECK - 1], fill=WOOD[1])
    b.draw.line([(left - 8, DECK - 7), (right + 8, DECK - 7)], fill=WOOD[2])


def shelter(b, cx):
    """土を盛った防空壕と、木の枠の入り口。"""
    b.draw.ellipse([cx - 27, 45, cx + 27, 83], fill=SOIL[1])
    b.draw.ellipse([cx - 25, 45, cx + 17, 76], fill=SOIL[2])
    for x in range(cx - 18, cx + 19, 4):                          # 土の粒
        b.put(x, 50 + (x * 7) % 9 + abs(x - cx) // 4, SOIL[1])
    b.draw.rectangle([cx - 8, 53, cx + 8, H], fill=WOOD[2])
    b.draw.rectangle([cx - 6, 55, cx + 6, H], fill=rgb('#2f2a26'))
    b.draw.line([(cx - 9, 53), (cx + 9, 53)], fill=WOOD[3])


def sky():
    b = Brush(81)
    b.gradient(0, H, ramp('#8fa8ba', '#a5b8c2', '#bdc8c8', '#d6d5c6', '#ebe0c4'))
    for cloud in ((70, 12, .7), (212, 8, .8)):
        b.cloud(*cloud, tones=('#a7b5bc', '#c3ccca', '#d8dbd0'))
    b.ridge(52, 17, *ramp('#a2b4b2', '#b3c1b8'), 27)
    for args in ((38, 46, 44, 1), (176, 42, 40, 3), (268, 46, 44, 5)):
        smoke(b, *args)
    for x in range(-8, W + 16, 14):
        b.bush(x, 53 + b.random.randint(-2, 2), 14, 8, FAR, 60, 4)
    b.draw.rectangle([0, 56, W, H], fill=SOIL[1])
    river(b)
    bridge(b)
    shelter(b, 262)
    return b.image.crop((0, 0, W, H))


def snapped(b, x, height, lean, width):
    """途中で折れた椰子。割れた木肌を、上に少し見せる。"""
    tx, ty = b.trunk(x, 72, height, lean, width, BARK)
    for dx, rise in ((-2, 3), (-1, 1), (0, 2), (1, 0), (2, 1)):
        b.draw.line([(tx + dx, ty), (tx + dx, ty - rise)], fill=BARK[1 if dx > 0 else 3])


def trees():
    b = Brush(82)
    b.image.paste(KEY, (0, 0, *b.image.size))
    r = b.random
    for x in [*range(-8, 76, 13), *range(296, W + 14, 13)]:
        b.bush(x, 69 + r.randint(-1, 2), 12, 7 + r.randint(0, 3), MID, 70, 5)
    b.palm(20, 74, 50, -5, 2.6, MID, BARK, 27, 3)
    snapped(b, 45, 33, 4, 2.6)
    snapped(b, 72, 20, -3, 2.4)
    tx, ty = b.trunk(236, 74, 47, 5, 2.4, BARK)                   # 葉がほとんど落ちた椰子
    for angle, length in ((-2.7, 17), (-.5, 18), (.35, 15), (2.6, 14)):
        b.frond(tx, ty, angle, length, 14, DRY, 4)
    snapped(b, 296, 27, 3, 2.6)
    b.palm(313, 74, 52, -4, 2.6, MID, BARK, 27, 6)
    for i, x in enumerate((54, 80, 229, 288)):                    # 根元の新しい芽
        b.fern(x, 67, 9, SPROUT, i + 11)
    return b.image.crop((0, 0, W, H))


def main():
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/bridge_park.py）。手で直さない。\nexport const BRIDGE_PARK_ART = {\n')
        for name, im in (('sky', sky()), ('trees', trees())):
            f.write(f'  {name}: {json.dumps(encode(im), separators=(",", ":"))},\n')
        f.write('};\n')
    print(OUT)


if __name__ == '__main__':
    main()
