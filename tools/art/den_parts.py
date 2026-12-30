#!/usr/bin/env python3
"""賭場の丼とサイコロと、雑嚢・狐の面を描き、img/den/ に書く。1ドットを1pxで見せる（js/ui_den.js）。

使い方: python3 tools/art/den_parts.py   （描き直したら、python3 tools/stamp_images.py も実行する）
"""
import os

from types import SimpleNamespace

from PIL import Image, ImageDraw

from well_den import fox_mask, MASK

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


def bag():
    """能力を預かる雑嚢。ふたの下に、枠が縦に3つずつ、2列に並ぶ。右下は、縫いとじた布で、枠は5つ（位置は js/ui_den_show.js の slotSpot とそろえる）。"""
    im = Image.new('RGBA', (63, 98))
    d = ImageDraw.Draw(im)
    ink, cloth, light, dark = (38, 24, 18, 255), (150, 132, 84, 255), (184, 166, 112, 255), (108, 92, 56, 255)
    strap = [(17, 14), (24, 1), (38, 1), (45, 14)]
    d.line(strap, fill=ink, width=4)
    d.line(strap, fill=(94, 70, 44, 255), width=2)
    d.rounded_rectangle([0, 10, 62, 97], 4, fill=ink)
    d.rounded_rectangle([2, 12, 60, 95], 3, fill=cloth)
    d.line([4, 12, 58, 12], fill=light)
    d.line([2, 15, 2, 92], fill=light)
    d.line([60, 15, 60, 93], fill=dark)
    d.line([4, 95, 58, 95], fill=dark)
    for left, top in ((4, 26), (4, 49), (4, 72), (31, 26), (31, 49)):
        d.rectangle([left, top, left + 27, top + 22], fill=ink)
        d.rectangle([left + 1, top + 1, left + 26, top + 21], fill=(58, 46, 32, 255))
    for x in range(35, 56, 4):  # 縫い目
        d.line([x, 76, x + 1, 76], fill=dark)
        d.line([x, 90, x + 1, 90], fill=dark)
    d.rectangle([43, 80, 47, 86], fill=ink)  # 木のとめ具
    d.rectangle([44, 81, 46, 85], fill=light)
    return im


def glare(d, x):
    """赤く光る目。総取りとピンゾロ。"""
    d.rectangle([x, 12, x + 5, 14], fill=(255, 42, 28, 255))
    d.line([x + 1, 13, x + 4, 13], fill=(255, 190, 150, 255))


def smile(d, x):
    """弓なりに細めた、笑う目。"""
    d.line([(x, 14), (x + 1, 13), (x + 4, 13), (x + 5, 14)], fill=INK)
    d.line([x + 1, 12, x + 4, 12], fill=INK)


def surprised(d, x):
    """丸く見開いた目。"""
    d.rectangle([x + 1, 11, x + 4, 15], fill=INK)
    d.rectangle([x, 12, x + 5, 14], fill=INK)
    d.rectangle([x + 1, 12, x + 4, 14], fill=(255, 236, 150, 255))
    d.rectangle([x + 2, 13, x + 3, 14], fill=INK)


def fox():
    """胴元の狐の面。壁の面と同じ絵の、目だけを変えて、左から並べる（順番は js/ui_den_show.js の FACES とそろえる）。"""
    faces = (glare, smile, surprised)
    sheet = Image.new('RGBA', (26 * len(faces), 28))
    for index, eyes in enumerate(faces):
        im = Image.new('RGBA', (26, 28))
        d = ImageDraw.Draw(im)
        fox_mask(SimpleNamespace(draw=d), 13, 13)
        for x in (5, 16):
            if eyes is not glare:
                d.rectangle([x, 11, x + 5, 15], fill=MASK[2] if x == 5 else MASK[1])
            eyes(d, x)
        sheet.paste(im, (index * 26, 0))
    return sheet


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, im in (('dice', dice()), ('bowl', bowl()), ('bag', bag()), ('fox', fox())):
        im.save(os.path.join(OUT, f'{name}.png'), optimize=True)
        print(name, im.size)


if __name__ == '__main__':
    main()
