"""軍票「ピョー」の札の絵（img/pyo/）を描く。まん中に野球の球。実在の紙幣に似せず、文字は描かない。

small は 16×12（数字の横）、large は 32ドット四方（賞状）。
使い方: python3 tools/art/pyo_icons.py   （描き直したら、python3 tools/stamp_images.py も実行する）
"""
import os
from PIL import Image
from item_icons import outlined, INK

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'pyo')
FRAME, DEEP, PAPER, SHADE, WHITE, SEAM = (164, 100, 58), (112, 64, 42), (244, 230, 188), (212, 190, 142), (255, 253, 244), (204, 56, 46)
COLORS = {'#': INK, 'g': FRAME, 'G': DEEP, 'p': PAPER, 's': SHADE, 'w': WHITE, 'r': SEAM}
SMALL = [
    '................',
    '################',
    '#gggggGGGGggggG#',
    '#gppGGwwwwGGpsG#',
    '#gppGwwwwwwGpsG#',
    '#gppGrwwwwrGpsG#',
    '#gppGrwwwwrGpsG#',
    '#gppGwwwwwwGpsG#',
    '#gssGGwwwwGGssG#',
    '#GGGGGGGGGGGGGG#',
    '################',
    '................',
]


def note(d, x, y, w=25, h=15):
    d.rectangle([x, y, x + w, y + h], fill=PAPER)
    d.rectangle([x + 1, y + 1, x + w - 1, y + h - 1], outline=FRAME)
    d.line([(x, y + h), (x + w, y + h), (x + w, y)], fill=SHADE)


def single(d):
    note(d, 3, 8)
    d.rectangle([6, 11, 25, 20], outline=(214, 172, 118))
    d.ellipse([10, 10, 21, 21], fill=DEEP)
    d.ellipse([11, 11, 20, 20], fill=WHITE)
    for x, y in ((13, 12), (14, 13), (14, 15), (14, 16), (14, 18), (13, 19), (18, 12), (17, 13), (17, 15), (17, 16), (17, 18), (18, 19)):
        d.point((x, y), fill=SEAM)
    for x in (7, 24):
        d.line([(x, 14), (x, 17)], fill=FRAME)


def main():
    os.makedirs(OUT, exist_ok=True)
    small = Image.new('RGBA', (16, 12))
    for y, row in enumerate(SMALL):
        for x, dot in enumerate(row):
            if dot != '.':
                small.putpixel((x, y), COLORS[dot] + (255,))
    small.save(f'{OUT}/small.png')
    outlined(single).save(f'{OUT}/large.png')


if __name__ == '__main__':
    main()
