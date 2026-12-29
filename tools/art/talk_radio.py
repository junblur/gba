#!/usr/bin/env python3
"""南方の話「大本営発表のラジオ」のラジオと敵機（img/talk/ の radio・plane・plane_far）を描く。1ドットを1pxで見せる。

使い方: python3 tools/art/talk_radio.py   （描き直したら、python3 tools/stamp_images.py も実行する）
ラジオは、欠けた角に当て木をし、針金の空中線を立てた木の箱。文字・紋章・メーカーの印は描かない。
敵機は爆撃の画面の絵（img/bomb/ の bomber と bomber_mid）をそのまま使う。
"""
import os

from PIL import Image, ImageDraw

import summer_cap

IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img')
INK = summer_cap.INK
WOOD, WOOD_LIGHT, WOOD_DARK = (164, 104, 60), (208, 150, 92), (116, 70, 46)
PATCH, PATCH_LIGHT = (206, 172, 116), (232, 206, 154)
CLOTH, CLOTH_DARK = (222, 198, 146), (170, 140, 96)
GLOW, GLOW_LIGHT = (248, 204, 96), (255, 240, 176)
METAL, METAL_LIGHT = (140, 140, 132), (212, 212, 200)


def radio():
    im = Image.new('RGBA', (44, 46))
    d = ImageDraw.Draw(im)
    d.line([(35, 15), (38, 6), (34, 1)], fill=INK, width=3)                 # 曲がった針金の空中線
    d.line([(35, 15), (38, 6), (34, 1)], fill=METAL_LIGHT)
    d.rounded_rectangle([2, 13, 41, 43], 5, fill=WOOD, outline=INK)
    d.line([(7, 15), (36, 15)], fill=WOOD_LIGHT)
    d.line([(4, 18), (4, 38)], fill=WOOD_LIGHT)
    d.line([(39, 18), (39, 39)], fill=WOOD_DARK)
    d.line([(6, 41), (37, 41)], fill=WOOD_DARK)
    d.ellipse([6, 18, 24, 36], fill=CLOTH, outline=INK)                     # 音の出る布
    for y in range(21, 35, 3):
        reach = int((81 - (y - 27) ** 2) ** .5) - 2
        d.line([(15 - reach, y), (15 + reach, y)], fill=CLOTH_DARK)
    d.line([(12, 22), (17, 28), (14, 32)], fill=INK)                        # 布の破れ
    d.rectangle([27, 18, 37, 25], fill=GLOW, outline=INK)                   # 光る目盛り
    d.line([(29, 20), (35, 20)], fill=GLOW_LIGHT)
    d.line([(33, 19), (33, 24)], fill=INK)
    for x in (27, 34):                                                      # つまみ
        d.ellipse([x, 29, x + 5, 34], fill=METAL, outline=INK)
        d.point((x + 2, 30), fill=METAL_LIGHT)
    d.polygon([(28, 37), (42, 35), (42, 41), (29, 43)], fill=PATCH, outline=INK)  # 欠けた角の当て木
    d.line([(30, 38), (40, 37)], fill=PATCH_LIGHT)
    d.point([(31, 40), (39, 39)], fill=INK)
    d.line([(6, 13), (10, 43)], fill=METAL_LIGHT)                           # 巻いた針金
    d.rectangle([6, 43, 11, 45], fill=INK)
    d.rectangle([32, 43, 37, 45], fill=INK)
    return im


def bomber(name):
    return Image.open(os.path.join(IMG, 'bomb', f'{name}.png')).convert('RGBA')


def main():
    pictures = {'radio': radio(), 'plane': bomber('bomber'), 'plane_far': bomber('bomber_mid')}
    for name, im in pictures.items():
        im.save(os.path.join(IMG, 'talk', f'{name}.png'), optimize=True)
        print(name, im.size)


if __name__ == '__main__':
    main()
