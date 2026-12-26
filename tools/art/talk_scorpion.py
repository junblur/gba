#!/usr/bin/env python3
"""テイムの話「黒サソリの果たし状」の小物（img/talk/ の ball.png・target.png・letter.png）を描く。1ドットを1pxで見せる。

使い方: python3 tools/art/talk_scorpion.py   （描き直したら、python3 tools/stamp_images.py も実行する）
球、平田が持つ的、サソリの印の封筒の3つ。黒サソリ本人の絵は、scorpion_parts.py で作者の絵から作る。
"""
import os

from PIL import Image, ImageDraw

import summer_cap

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'talk')
INK = summer_cap.INK

def ball():
    im = Image.new('RGBA', (14, 14))
    d = ImageDraw.Draw(im)
    d.ellipse([0, 0, 13, 13], fill=(222, 214, 198), outline=INK)
    d.ellipse([2, 2, 9, 9], fill=(255, 252, 240))
    for x, y in ((4, 3), (5, 5), (5, 7), (4, 9), (9, 4), (8, 6), (8, 8), (9, 10)):
        d.point((x, y), fill=(196, 62, 48))
    return im


def target():
    """板に描いた的。"""
    im = Image.new('RGBA', (30, 30))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 29, 29], fill=(176, 124, 72), outline=INK)
    d.line([(1, 1), (28, 1)], fill=(214, 164, 104))
    d.line([(1, 28), (28, 28)], fill=(126, 82, 48))
    d.ellipse([3, 3, 26, 26], fill=(246, 240, 222), outline=INK)
    d.ellipse([7, 7, 22, 22], fill=(196, 62, 48))
    d.ellipse([11, 11, 18, 18], fill=(246, 240, 222))
    d.rectangle([14, 14, 15, 15], fill=INK)
    return im


def letter():
    """黒い封筒。赤い封ろうに、サソリの尾とはさみ。"""
    im = Image.new('RGBA', (30, 21))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 29, 20], fill=(58, 46, 62), outline=INK)
    d.line([(1, 1), (28, 1)], fill=(112, 94, 116))
    d.line([(1, 1), (14, 11), (15, 11), (28, 1)], fill=(112, 94, 116))
    d.ellipse([9, 5, 20, 16], fill=(196, 48, 44), outline=INK)
    for x, y in ((14, 9), (14, 10), (14, 11), (14, 12), (15, 13), (16, 13), (17, 12), (17, 11), (12, 8), (16, 8), (12, 7), (16, 7)):
        d.point((x, y), fill=(255, 226, 170))
    return im


def main():
    images = {'ball': ball(), 'target': target(), 'letter': letter()}
    for name, im in images.items():
        im.save(os.path.join(OUT, f'{name}.png'), optimize=True)
        print(name, im.size)


if __name__ == '__main__':
    main()
