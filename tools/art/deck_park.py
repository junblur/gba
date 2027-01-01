#!/usr/bin/env python3
"""甲板の球場（海王団の船の上）の、打席の画面の遠景を描き、js/deck_park_art.js に書く。

使い方: python3 tools/art/deck_park.py
船の色は talk_ship.py にそろえる。sky は動かない空と海、trees は風で揺れる帆布と旗。
柵の上の線（js/duel_view.js の FENCE_Y）から下は、船べりに隠れる。
"""
import json
import math
import os
import sys

from PIL import Image, ImageDraw

from front_brush import Brush, ramp, rgb
from snow_park import H, KEY, W, encode

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'js', 'deck_park_art.js'))
SEA_Y = 47                              # 水平線
LINE, WOOD, WOOD_LIGHT, WOOD_DARK, ROPE = '#15121c', '#6b4829', '#946a3f', '#4c321d', '#5a4836'
CLOTH, CLOTH_LIGHT, CLOTH_DARK = '#1f2a4e', '#2f3d6b', '#151c38'
STAR, STAR_PALE, TEAL, TEAL_LIGHT = '#ffe58a', '#e8ecf6', '#19a7b8', '#6fe6ee'


def sea(b, tones, glint):
    b.gradient(SEA_Y, H, ramp(*tones))
    r = b.random
    for _ in range(70):
        y = r.randint(SEA_Y + 2, H - 1)
        x, long = r.randint(-4, W), 2 + (y - SEA_Y) // 3 + r.randint(0, 3)
        b.draw.line([(x, y), (x + long, y)], fill=rgb(glint[r.randint(0, len(glint) - 1)]))


def day_sky():
    b = Brush(61)
    b.gradient(0, SEA_Y, ramp('#6fb6de', '#8ccbe8', '#aedcec', '#d3edf0'))
    for cloud in ((20, 34, .8), (128, 41, .5), (250, 36, .85), (300, 14, .7)):
        b.cloud(*cloud)
    sea(b, ('#5fb4c8', '#3f97b6', '#2f7fa4'), ('#a9e2ea', '#d8f4f4', '#7cc8d6'))
    return b.image.crop((0, 0, W, H))


def night_sky():
    b = Brush(62)
    b.gradient(0, SEA_Y, ramp('#0c1230', '#141d46', '#1f2f62', '#31508a'))
    r = b.random
    for _ in range(150):
        x, y = r.randint(0, W - 1), r.randint(0, SEA_Y - 3)
        b.put(x, y, rgb(r.choice(('#9fb2dc', '#dfe8ff', '#ffffff', '#ffe9b0'))))
    for x, y in ((28, 10), (74, 22), (118, 7), (176, 16), (236, 9), (262, 28), (300, 14)):
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            b.put(x + dx, y + dy, rgb('#ffffff'))
    for i in range(W):                                    # 天の川
        cy = 34 - i * .1 + 4 * math.sin(i / 23)
        for k in range(3):
            if r.random() < .5:
                b.put(i, int(cy + r.gauss(0, 4)), rgb(r.choice(('#43598f', '#5d74aa', '#7f95c6'))))
    b.draw.ellipse([174, 22, 194, 42], fill=rgb('#2f7fb0'))  # 海王星
    b.draw.ellipse([176, 23, 190, 37], fill=rgb('#58b4d8'))
    b.draw.line([(176, 30), (191, 28)], fill=rgb('#a6e4f2'))
    b.draw.line([(175, 34), (192, 33)], fill=rgb('#3d93c0'))
    b.draw.arc([166, 27, 202, 37], 20, 200, fill=rgb('#c8dcf0'))
    sea(b, ('#24507c', '#183c66', '#112c52'), ('#5f9ac4', '#9cc8e0', '#3a6f9c'))
    return b.image.crop((0, 0, W, H))


def mast(d, x):
    d.rectangle([x - 4, 0, x + 4, H], fill=LINE)
    d.rectangle([x - 3, 0, x + 3, H], fill=WOOD)
    d.rectangle([x - 2, 0, x - 1, H], fill=WOOD_LIGHT)
    d.line([(x + 3, 0), (x + 3, H)], fill=WOOD_DARK)
    for y in (12, 50):
        d.rectangle([x - 4, y, x + 4, y + 2], fill=ROPE)


def shrouds(d, x, side):
    """帆柱を支える綱と、その段。"""
    for k in (1, 2, 3):
        d.line([(x + side * k * 3, 0), (x + side * k * 11, H)], fill=ROPE)
    for y in range(6, H, 7):
        q = y / H
        d.line([(x + side * (3 + 8 * q), y), (x + side * (9 + 24 * q), y)], fill=ROPE)


def star(d, x, y, r, color):
    points = [(x + math.cos(-math.pi / 2 + i * math.pi / 5) * (r if i % 2 == 0 else r * .45), y + math.sin(-math.pi / 2 + i * math.pi / 5) * (r if i % 2 == 0 else r * .45)) for i in range(10)]
    d.polygon(points, fill=color)


def painted_sail(d, left, right):
    """星空を描いた大きな帆布。手描きなので、星の形も大きさも、ばらばら。右下は継ぎ当て。"""
    mid = (left + right) / 2
    sag = lambda x, deep: deep * (1 - ((x - mid) / ((right - left) / 2)) ** 2)
    for x in range(left, right + 1):
        top, bottom = 5 + sag(x, 3), 57 + sag(x, 5) + (1 if x % 9 < 4 else 0)
        d.line([(x, top), (x, bottom)], fill=CLOTH_LIGHT if (x - left) % 38 < 3 else CLOTH_DARK if (x - left) % 38 > 34 else CLOTH)
        d.point([(x, top), (x, bottom)], fill=LINE)
    d.line([(left, 5), (left, 57)], fill=LINE)
    d.line([(right, 5), (right, 57)], fill=LINE)
    # 得点の札にかくれない、下の段に、大きな星を並べる
    for x, y, r, color in ((left + 11, 46, 6, STAR), (left + 27, 39, 3, STAR_PALE), (left + 34, 53, 3, STAR), (left + 62, 40, 3, STAR), (left + 70, 54, 5, STAR_PALE), (left + 104, 44, 6, STAR), (left + 122, 54, 3, STAR_PALE), (left + 136, 41, 4, STAR), (left + 157, 41, 3, STAR_PALE),
                           (left + 20, 16, 4, STAR), (left + 48, 24, 3, STAR_PALE), (left + 80, 14, 5, STAR), (left + 116, 22, 3, STAR_PALE), (left + 146, 17, 5, STAR)):
        star(d, x, y, r, color)
    px, py = left + 49, 45                                 # 海王星。輪は、少しゆがんでいる
    d.ellipse([px - 10, py - 10, px + 10, py + 10], fill=TEAL, outline=LINE)
    d.ellipse([px - 7, py - 8, px + 1, py - 1], fill=TEAL_LIGHT)
    d.arc([px - 18, py - 4, px + 18, py + 7], -10, 190, fill=STAR_PALE, width=2)
    d.rectangle([right - 19, 46, right - 6, 56], fill='#6a5a44', outline=LINE)   # 継ぎ当て
    for x in range(right - 18, right - 6, 3):
        d.point([(x, 47), (x, 55)], fill=STAR_PALE)
    for x in range(left + 4, right, 18):                   # 帆桁に結んだ綱
        d.line([(x, 0), (x, 6 + int(sag(x, 3)))], fill=ROPE)


def rig(has_sail):
    b = Brush(63)
    b.image.paste(KEY, (0, 0, *b.image.size))
    im = b.image.crop((0, 0, W, H))
    d = ImageDraw.Draw(im)
    for x in (26, 214):
        shrouds(d, x, -1)
        shrouds(d, x, 1)
    if has_sail:
        painted_sail(d, 36, 204)
    else:                                                  # 巻いた帆
        d.rounded_rectangle([40, 2, 200, 9], 3, fill='#c9c3b4', outline=LINE)
        for x in range(48, 200, 12):
            d.line([(x, 3), (x, 8)], fill=ROPE)
    for x in (26, 214):
        mast(d, x)
    for x, y in ((262, 14), (290, 22)):                    # 干した洗濯物と旗
        d.polygon([(x, y), (x + 18, y + 3), (x + 14, y + 8), (x + 18, y + 13), (x, y + 11)], fill='#1d1a22', outline=LINE)
    d.line([(218, 8), (320, 26)], fill=ROPE)
    return im


def main():
    is_night = '--night' in sys.argv
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/deck_park.py）。手で直さない。\nexport const DECK_PARK_ART = {\n')
        for name, im in (('sky', night_sky() if is_night else day_sky()), ('trees', rig(not is_night))):
            f.write(f'  {name}: {json.dumps(encode(im), separators=(",", ":"))},\n')
        f.write('};\n')


if __name__ == '__main__':
    main()
