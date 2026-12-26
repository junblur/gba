#!/usr/bin/env python3
"""マルコの話の小物（img/talk/ の pot.png・noodles.png・hole.png）を描く。1ドットを1pxで見せる。

使い方: python3 tools/art/talk_marco.py   （描き直したら、python3 tools/stamp_images.py も実行する）
石のかまどにかけた鍋、綱に干した麺、掘りかけの抜け穴（中の人の足元を隠すため、手前の土だけ）の3つ。
湯気は style.css で動かす。マルコ本人の絵は、作者の絵から作る。
"""
import os

from PIL import Image, ImageDraw

import summer_cap

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'talk')
INK = summer_cap.INK
IRON, IRON_LIGHT, IRON_DARK = (92, 92, 104), (150, 152, 164), (58, 56, 70)
WATER, FOAM = (226, 214, 170), (255, 250, 228)
STONE, STONE_LIGHT, STONE_DARK = (150, 138, 124), (192, 180, 162), (104, 92, 84)
FIRE, FIRE_LIGHT = (232, 104, 40), (255, 210, 92)
NOODLE, NOODLE_LIGHT, NOODLE_DARK = (244, 222, 160), (255, 244, 206), (206, 172, 104)
WOOD, WOOD_LIGHT, WOOD_DARK = (132, 88, 52), (178, 126, 76), (92, 58, 36)
SOIL, SOIL_LIGHT, SOIL_DARK, PIT = (142, 98, 60), (182, 134, 86), (100, 66, 42), (44, 30, 28)


def pot():
    im = Image.new('RGBA', (44, 42))
    d = ImageDraw.Draw(im)
    d.polygon([(15, 40), (17, 31), (20, 35), (22, 28), (25, 35), (28, 31), (29, 40)], fill=FIRE)
    d.polygon([(19, 40), (22, 34), (25, 40)], fill=FIRE_LIGHT)
    for left, right in ((1, 14), (29, 42)):
        d.rounded_rectangle([left, 29, right, 41], 3, fill=STONE_DARK, outline=INK)
        d.rectangle([left + 2, 31, right - 3, 37], fill=STONE)
        d.line([(left + 3, 31), (right - 5, 31)], fill=STONE_LIGHT)
    d.rounded_rectangle([5, 9, 38, 30], 7, fill=IRON, outline=INK)
    d.rectangle([30, 13, 35, 26], fill=IRON_DARK)
    d.rectangle([9, 14, 11, 23], fill=IRON_LIGHT)
    for x in (1, 38):
        d.rectangle([x, 14, x + 4, 18], fill=IRON_DARK, outline=INK)
    d.ellipse([4, 4, 39, 15], fill=IRON_LIGHT, outline=INK)
    d.ellipse([7, 6, 36, 13], fill=WATER, outline=IRON_DARK)
    for x, y in ((11, 9), (17, 11), (24, 8), (30, 10)):
        d.rectangle([x, y, x + 2, y + 1], fill=FOAM)
    d.line([(13, 8), (19, 9), (25, 11), (31, 8)], fill=NOODLE_DARK)
    return im


def noodles():
    """2本の杭のあいだの綱に、長さをそろえて干した麺。"""
    im = Image.new('RGBA', (150, 62))
    d = ImageDraw.Draw(im)
    for x in (2, 143):
        d.rectangle([x, 0, x + 4, 61], fill=WOOD, outline=INK)
        d.line([(x + 1, 1), (x + 1, 60)], fill=WOOD_LIGHT)
    d.line([(6, 8), (143, 8)], fill=INK, width=3)
    d.line([(6, 8), (143, 8)], fill=WOOD_LIGHT)
    for index, left in enumerate(range(12, 132, 15)):
        length = 44 + (index * 5) % 7
        d.rectangle([left, 6, left + 11, length], fill=NOODLE, outline=INK)
        for x in (left + 3, left + 6, left + 9):
            d.line([(x, 8), (x, length - 1)], fill=NOODLE_DARK)
        d.line([(left + 1, 7), (left + 1, length - 1)], fill=NOODLE_LIGHT)
    return im


def hole():
    im = Image.new('RGBA', (96, 36))
    d = ImageDraw.Draw(im)
    d.polygon([(0, 35), (7, 20), (18, 12), (32, 15), (48, 17), (64, 15), (78, 11), (89, 20), (95, 35)], fill=SOIL, outline=INK)
    d.polygon([(6, 34), (30, 27), (62, 26), (90, 34)], fill=SOIL_DARK)
    d.line([(18, 13), (32, 16), (48, 18), (64, 16), (77, 12)], fill=PIT, width=2)
    d.line([(9, 21), (18, 15), (31, 18)], fill=SOIL_LIGHT, width=2)
    d.line([(66, 18), (78, 14), (86, 20)], fill=SOIL_LIGHT, width=2)
    for x, y in ((20, 22), (38, 23), (55, 21), (72, 23), (28, 31), (64, 31), (82, 28)):
        d.rectangle([x, y, x + 2, y + 1], fill=SOIL_LIGHT)
    return im


def main():
    for name, im in (('pot', pot()), ('noodles', noodles()), ('hole', hole())):
        im.save(os.path.join(OUT, f'{name}.png'), optimize=True)
        print(name, im.size)


if __name__ == '__main__':
    main()
