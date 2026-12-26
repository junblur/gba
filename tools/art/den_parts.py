#!/usr/bin/env python3
"""賭場の丼とサイコロを描き、img/den/ に書く。1ドットを1pxで見せる（js/ui_den.js）。

使い方: python3 tools/art/den_parts.py   （描き直したら、python3 tools/stamp_images.py も実行する）
"""
import os

from PIL import Image, ImageDraw

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'den'))
DIE = 16
INK, WHITE, SHADE, EDGE = (43, 27, 20, 255), (255, 252, 240, 255), (224, 212, 184, 255), (190, 174, 144, 255)
RED, RED_LIGHT = (196, 48, 40, 255), (232, 104, 84, 255)
PIPS = {1: [(1, 1)], 2: [(0, 0), (2, 2)], 3: [(0, 0), (1, 1), (2, 2)], 4: [(0, 0), (2, 0), (0, 2), (2, 2)],
        5: [(0, 0), (2, 0), (1, 1), (0, 2), (2, 2)], 6: [(0, 0), (2, 0), (0, 1), (2, 1), (0, 2), (2, 2)]}
BOWL = (96, 44)


def dice():
    """1〜6の目を、左から並べる。1だけ赤く大きい。"""
    sheet = Image.new('RGBA', (DIE * 6, DIE))
    d = ImageDraw.Draw(sheet)
    for face, pips in PIPS.items():
        x = (face - 1) * DIE
        d.rounded_rectangle([x, 0, x + DIE - 1, DIE - 1], radius=3, fill=INK)
        d.rounded_rectangle([x + 1, 1, x + DIE - 2, DIE - 2], radius=2, fill=EDGE)
        d.rounded_rectangle([x + 1, 1, x + DIE - 3, DIE - 3], radius=2, fill=WHITE)
        for col, row in pips:
            if face == 1:
                d.ellipse([x + 5, 5, x + 9, 9], fill=RED)
                d.point((x + 6, 6), fill=RED_LIGHT)
            else:
                px, py = x + 3 + col * 4, 3 + row * 4
                d.rectangle([px, py, px + 1, py + 1], fill=INK)
    return sheet


def bowl():
    """上から見下ろした丼。青い線が1本。"""
    im = Image.new('RGBA', BOWL)
    d = ImageDraw.Draw(im)
    blue, inside = (62, 98, 140, 255), (238, 228, 202, 255)
    d.ellipse([28, 32, 67, 43], fill=INK)
    d.ellipse([30, 32, 65, 41], fill=EDGE)
    d.pieslice([0, -24, 95, 41], 0, 180, fill=INK)
    d.pieslice([2, -23, 93, 39], 0, 180, fill=SHADE)
    d.pieslice([2, -23, 78, 38], 60, 180, fill=WHITE)
    d.ellipse([0, 0, 95, 27], fill=INK)
    d.ellipse([2, 1, 93, 25], fill=WHITE)
    d.ellipse([5, 3, 90, 24], fill=blue)
    d.ellipse([6, 4, 89, 23], fill=SHADE)
    d.ellipse([10, 8, 85, 23], fill=inside)
    return im


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, im in (('dice', dice()), ('bowl', bowl())):
        im.save(os.path.join(OUT, f'{name}.png'), optimize=True)
        print(name, im.size)


if __name__ == '__main__':
    main()
