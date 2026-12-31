#!/usr/bin/env python3
"""海王団と話す南方の桟橋を描き、img/fronts/ の pier.png（夕方）と pier_day.png（昼）に書く。

使い方: python3 tools/art/pirate_pier.py   （描き直したら、python3 tools/stamp_images.py も実行する）
空・海・板の色は、「迎船、来ズ」の桟橋（voyage_parts.py）と同じ。板は、4人が立てるように広くする。
船（talk_ship.py）は板の奥に重ねるので、係留の杭は板の上だけに描く。
"""
import math
import os
import random

from PIL import Image, ImageDraw

import voyage_parts as sea
from front_brush import mix, rgb

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'fronts'))
W, H, HORIZON, DECK = 320, 240, 126, 194   # DECK は、板の奥の端。talk_ship.py の船も、ここで切る
COLORS = 64
SHORE = {'dusk': ('#4a3558', '#5d4166', '#35284a'), 'day': ('#3f7f5a', '#5a9c64', '#2f6650')}   # 岸の影・明るい所・椰子
GLOW, SUN = rgb('#f6b066'), rgb('#ffe9a6')


def clouds(d, is_day):
    if is_day:
        for cx, cy, size in ((60, 36, 1.1), (252, 60, .9), (112, 110, .45), (216, 108, .4)):
            for color, drop, k in ((rgb('#bcdce8'), 3, 1), (rgb('#f4fbfb'), 0, .94)):
                for ox, oy, r in ((-22, 3, 9), (-9, -4, 12), (6, -7, 14), (20, 0, 10)):
                    d.ellipse([cx + (ox - r * k) * size, cy + (oy - r * .6 * k + drop) * size,
                               cx + (ox + r * k) * size, cy + (oy + r * .6 * k + drop) * size], fill=color)
        return
    for cx, cy, length in ((60, 30, 50), (100, 38, 34), (240, 34, 60), (76, 104, 38), (136, 112, 26), (236, 106, 34)):
        for i in range(-length, length):
            tall = 3 * (1 - (i / length) ** 2)
            d.line([(cx + i, cy - tall), (cx + i, cy + tall)], fill=rgb('#c8708a'))
            d.point((cx + i, cy + tall), fill=rgb('#ffc884'))


def palm(d, x, y, tall, lean, color):
    """岸の椰子の影。"""
    top = (x + lean, y - tall)
    d.line([(x, y), (x + lean * .4, y - tall * .5), top], fill=color, width=2)
    for angle in (-170, -145, -110, -60, -30, -5):
        reach = tall * .55
        tip = (top[0] + math.cos(math.radians(angle)) * reach, top[1] + math.sin(math.radians(angle)) * reach * .5 + 4)
        middle = ((top[0] + tip[0]) / 2, min(top[1], tip[1]) - 2)
        d.line([top, middle, tip], fill=color, width=2)


def shore(d, shades):
    """左の奥の、椰子の生えた岸。"""
    dark, light, tree = map(rgb, shades)
    for x in range(0, 74):
        tall = 11 * (1 - (x / 74) ** 2) + 1.5 * math.sin(x / 3)
        d.line([(x, HORIZON - max(1, tall)), (x, HORIZON + 1)], fill=dark)
        d.point((x, HORIZON - max(1, int(tall))), fill=light)
    for x, tall, lean in ((36, 21, 4), (46, 15, -3), (57, 13, 4)):
        palm(d, x, HORIZON - 5, tall, lean, tree)


def deck(d, is_day):
    wood = sea.WOOD
    tint = (lambda color: color) if is_day else (lambda color: mix(color, sea.DUSK_SKY[2], .22))
    d.rectangle([0, DECK, W, H], fill=sea.INK)
    d.rectangle([0, DECK + 1, W, H], fill=tint(wood[2]))
    d.line([(0, DECK + 1), (W, DECK + 1)], fill=tint(wood[3]))
    for y, start in ((DECK + 10, 0), (DECK + 20, 11), (DECK + 32, 4)):
        d.line([(0, y), (W, y)], fill=tint(wood[1]))
        for x in range(start, W, 46):
            d.line([(x, y), (x - 3, y + 10)], fill=tint(wood[1]))
            d.point((x + 4, y + 3), fill=tint(wood[0]))
    for x in (100, 171, 230):                              # 係留の杭。人の間に見える所
        d.rectangle([x, DECK + 2, x + 9, DECK + 12], fill=sea.INK)
        d.rectangle([x + 1, DECK + 4, x + 8, DECK + 11], fill=wood[1])
        d.rectangle([x - 1, DECK + 1, x + 10, DECK + 5], fill=sea.INK)
        d.rectangle([x, DECK + 2, x + 9, DECK + 4], fill=tint(wood[3]))


def pier(is_day):
    im = Image.new('RGB', (W, H))
    sky, water = (sea.DAY_SKY, sea.DAY_SEA) if is_day else (sea.DUSK_SKY, sea.DUSK_SEA)
    sea.dithered(im, 0, HORIZON, sky)
    sea.dithered(im, HORIZON, H, water[::-1])
    d = ImageDraw.Draw(im)
    q = random.Random(8)
    clouds(d, is_day)
    if not is_day:
        d.pieslice([78, HORIZON - 16, 110, HORIZON + 16], 180, 360, fill=SUN)
        for y in range(HORIZON, DECK, 3):
            half = 14 - (y - HORIZON) // 9 + q.randint(-3, 3)
            d.line([(94 - half, y), (94 + half, y)], fill=GLOW)
    shore(d, SHORE['day' if is_day else 'dusk'])
    glints = (sea.FOAM[0], sea.DAY_SEA[3]) if is_day else (rgb('#9a6480'), rgb('#c87c78'))
    for _ in range(80):
        y = q.randint(HORIZON + 3, DECK - 2)
        x = q.randint(0, W - 14)
        d.line([(x, y), (x + 4 + (y - HORIZON) // 9, y)], fill=glints[q.random() >= .6])
    deck(d, is_day)
    return im


def main():
    for name, is_day in (('pier', False), ('pier_day', True)):
        pier(is_day).quantize(COLORS, dither=Image.Dither.NONE).save(os.path.join(OUT, f'{name}.png'), optimize=True)


if __name__ == '__main__':
    main()
