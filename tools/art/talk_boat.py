#!/usr/bin/env python3
"""会話画面の奥に置く、浜に上げた一人乗りの舟を描き、img/talk/boat.png に書く。

使い方: python3 tools/art/talk_boat.py
継ぎ板で直した、古い木の舟。印・文字・旗は付けない。
"""
import os

from PIL import Image, ImageDraw

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'talk', 'boat.png'))
SIZE = (96, 40)
LINE = '#3a1812'
DARK, SHADE, BODY, LIGHT, SHINE = '#5a3a20', '#7c5430', '#9c6f42', '#bd8f5a', '#dcb581'
PATCH, PATCH_LIGHT, NAIL = '#cfa468', '#e6c48e', '#4a4440'
SAND = '#b39a5e'


def hull(d):
    d.polygon([(3, 9), (14, 13), (78, 13), (92, 6), (84, 28), (76, 34), (18, 34), (9, 26)], fill=BODY, outline=LINE)
    d.polygon([(15, 14), (78, 14), (88, 10), (84, 18), (10, 18), (7, 13)], fill=LIGHT)
    d.line([(5, 11), (14, 15), (78, 15), (89, 9)], fill=SHINE)
    d.line([(10, 21), (86, 21)], fill=DARK)
    d.line([(14, 27), (82, 27)], fill=DARK)
    d.polygon([(14, 28), (82, 28), (75, 33), (19, 33)], fill=SHADE)


def patches(d):
    for x, y, w in ((26, 16, 17), (55, 22, 15)):
        d.rectangle([x, y, x + w, y + 8], fill=PATCH, outline=LINE)
        d.line([(x + 1, y + 1), (x + w - 1, y + 1)], fill=PATCH_LIGHT)
        for at in ((x + 2, y + 6), (x + w - 2, y + 6), (x + 2, y + 3), (x + w - 2, y + 3)):
            d.point(at, fill=NAIL)


def oar(d):
    d.line([(30, 10), (66, 2)], fill=LINE, width=4)
    d.line([(31, 10), (66, 2)], fill=LIGHT, width=2)
    d.polygon([(64, 1), (76, 0), (78, 3), (66, 5)], fill=LIGHT, outline=LINE)


def main():
    im = Image.new('RGBA', SIZE, (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([8, 31, 88, 39], fill=SAND)
    oar(d)
    hull(d)
    patches(d)
    im.save(OUT, optimize=True)
    print(OUT, im.size)


if __name__ == '__main__':
    main()
