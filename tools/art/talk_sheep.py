#!/usr/bin/env python3
"""西方の3回続きの話の羊・飯盒・靴（img/talk/ の sheep・sheep_pack・tin・tin_full・boot）と、怪異ルートの飯の入った飯盒（tin_rice）を描く。1ドットを1pxで見せる。

使い方: python3 tools/art/talk_sheep.py   （描き直したら、python3 tools/stamp_images.py も実行する）
羊は左向き。sheep は平田が「晩飯」と名付けた羊で、首に縄を巻く。sheep_pack は荷を背負った、ほかの羊。
飯盒と靴は、持ち主のわからない物。骨・血・名前・印は描かない。
"""
import os

from PIL import Image, ImageDraw

import summer_cap

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'talk')
INK = summer_cap.INK
WOOL, WOOL_LIGHT, WOOL_SHADE, WOOL_DARK = (238, 228, 206), (255, 250, 236), (206, 190, 164), (164, 146, 126)
FACE, FACE_LIGHT, FACE_DARK = (92, 74, 70), (128, 106, 98), (62, 48, 50)
ROPE, ROPE_DARK = (206, 164, 94), (140, 100, 54)
SACK, SACK_LIGHT, SACK_DARK = (190, 156, 104), (222, 194, 142), (138, 106, 66)
TIN, TIN_LIGHT, TIN_DARK = (132, 142, 110), (194, 202, 168), (84, 92, 74)
WATER, WATER_LIGHT = (134, 178, 198), (220, 240, 246)
OLD_TIN, OLD_TIN_LIGHT, OLD_TIN_DARK = (106, 106, 66), (152, 152, 112), (70, 72, 44)
RICE, RICE_LIGHT, RICE_SHADE = (246, 240, 224), (255, 255, 250), (212, 200, 176)
LEATHER, LEATHER_LIGHT, LEATHER_DARK = (158, 108, 68), (208, 158, 106), (112, 74, 50)
CURLS = ((17, 13, 6), (24, 9, 7), (32, 8, 7), (39, 12, 6), (42, 19, 6), (38, 25, 6), (30, 27, 6), (22, 26, 6), (16, 20, 6))


def dot(d, x, y, r, fill):
    d.ellipse([x - r, y - r, x + r, y + r], fill=fill)


def body(d):
    """巻き毛の体。外側の線は、ひと回り大きい丸で作る。"""
    for x, front in ((20, False), (36, False), (24, True), (40, True)):
        d.rectangle([x - 2, 28, x + 2, 39], fill=INK)
        d.rectangle([x - 1, 28, x + 1, 36], fill=FACE if front else FACE_DARK)
    for x, y, r in CURLS:
        dot(d, x, y, r + 1, INK)
    for x, y, r in CURLS:
        dot(d, x, y, r, WOOL_SHADE if y > 18 else WOOL)
    d.ellipse([15, 9, 42, 27], fill=WOOL)
    for x, y in ((20, 14), (28, 11), (36, 13), (24, 20), (32, 19), (40, 20)):
        d.arc([x - 3, y - 3, x + 3, y + 3], 20, 220, fill=WOOL_SHADE)
        d.point((x - 1, y - 2), fill=WOOL_LIGHT)
    for x, y in ((21, 28), (29, 30), (37, 28)):
        d.arc([x - 3, y - 4, x + 3, y + 2], 20, 200, fill=WOOL_DARK)
    d.arc([18, 4, 38, 16], 200, 320, fill=WOOL_LIGHT)


def head(d):
    d.polygon([(16, 14), (23, 13), (24, 17), (18, 18)], fill=FACE_DARK, outline=INK)     # 耳
    d.ellipse([4, 10, 18, 26], fill=FACE, outline=INK)
    d.ellipse([3, 17, 13, 27], fill=FACE_LIGHT, outline=INK)
    d.rectangle([9, 17, 13, 24], fill=FACE)
    for x, y, r in ((8, 9, 3), (13, 8, 4), (17, 11, 3)):                                 # 頭の毛
        dot(d, x, y, r + 1, INK)
    for x, y, r in ((8, 9, 3), (13, 8, 4), (17, 11, 3)):
        dot(d, x, y, r, WOOL)
    d.point([(8, 7), (12, 5), (13, 5)], fill=WOOL_LIGHT)
    d.rectangle([9, 14, 12, 17], fill=(255, 255, 255))                                   # 眠そうな目
    d.rectangle([10, 15, 11, 17], fill=INK)
    d.line([(8, 13), (13, 13)], fill=INK)
    d.point([(5, 20), (8, 20)], fill=INK)
    d.line([(6, 24), (9, 24)], fill=INK)


def sheep(is_loaded):
    im = Image.new('RGBA', (52, 42))
    d = ImageDraw.Draw(im)
    body(d)
    if is_loaded:                                                                        # 左右に振り分けた荷
        d.line([(27, 1), (27, 30)], fill=ROPE_DARK, width=2)
        d.rounded_rectangle([21, 0, 41, 9], 3, fill=SACK, outline=INK)
        d.line([(24, 2), (37, 2)], fill=SACK_LIGHT)
        d.rounded_rectangle([24, 11, 40, 26], 3, fill=SACK, outline=INK)
        d.line([(26, 13), (37, 13)], fill=SACK_LIGHT)
        d.line([(26, 24), (38, 24)], fill=SACK_DARK)
        for x in (29, 35):
            d.line([(x, 0), (x, 26)], fill=ROPE_DARK)
    head(d)
    if not is_loaded:                                                                    # 首の縄
        d.line([(16, 24), (20, 19)], fill=INK, width=5)
        d.line([(16, 24), (20, 19)], fill=ROPE, width=3)
        d.point([(17, 22), (19, 20)], fill=ROPE_DARK)
    return im


def stand_tin(d, face, light, dark):
    """立てて置いた飯盒の、取っ手と胴。"""
    d.arc([4, 0, 21, 18], 180, 360, fill=INK, width=2)                                   # 取っ手
    d.rounded_rectangle([4, 9, 21, 23], 3, fill=face, outline=INK)
    d.line([(6, 13), (6, 20)], fill=light)
    d.line([(19, 13), (19, 21)], fill=dark)


def tin(is_full):
    """飯盒。拾う前は倒れていて、水をくんだあとは、立てて置いてある。"""
    im = Image.new('RGBA', (26, 24))
    d = ImageDraw.Draw(im)
    if is_full:
        stand_tin(d, TIN, TIN_LIGHT, TIN_DARK)
        d.ellipse([4, 6, 21, 13], fill=WATER, outline=INK)
        d.line([(8, 9), (13, 9)], fill=WATER_LIGHT)
        return im
    d.arc([10, 3, 25, 23], 250, 90, fill=INK, width=2)
    d.rounded_rectangle([3, 8, 19, 22], 3, fill=TIN, outline=INK)
    d.line([(6, 10), (16, 10)], fill=TIN_LIGHT)
    d.line([(6, 20), (17, 20)], fill=TIN_DARK)
    d.ellipse([1, 8, 8, 22], fill=TIN_DARK, outline=INK)                                 # ふたのない口
    d.line([(4, 11), (4, 18)], fill=INK)
    return im


def tin_rice():
    """炊きたての飯が入った飯盒（怪異ルートの「飯盒の昔話」）。色は、飯盒の男の飯盒に合わせる。"""
    im = Image.new('RGBA', (26, 24))
    d = ImageDraw.Draw(im)
    stand_tin(d, OLD_TIN, OLD_TIN_LIGHT, OLD_TIN_DARK)
    d.ellipse([4, 6, 21, 13], fill=RICE, outline=INK)                                    # ふちいっぱいの飯
    d.rectangle([5, 15, 20, 15], fill=OLD_TIN_DARK)                                      # ふたの合わせ目
    d.line([(9, 7), (15, 7)], fill=RICE_LIGHT)
    d.line([(7, 8), (12, 8)], fill=RICE_LIGHT)
    d.point([(9, 10), (13, 9), (16, 10), (18, 9), (12, 11), (7, 10)], fill=RICE_SHADE)
    return im


def boot():
    """倒れかけた、片方だけの軍靴。"""
    im = Image.new('RGBA', (28, 22))
    d = ImageDraw.Draw(im)
    d.polygon([(13, 2), (24, 1), (25, 17), (4, 18), (2, 14), (5, 11), (12, 10)], fill=LEATHER, outline=INK)
    d.ellipse([13, 0, 24, 5], fill=LEATHER_DARK, outline=INK)
    d.line([(5, 13), (11, 11)], fill=LEATHER_LIGHT)
    d.line([(15, 6), (15, 11)], fill=LEATHER_LIGHT)
    d.line([(3, 17), (25, 17)], fill=LEATHER_DARK)
    d.rectangle([3, 18, 25, 20], fill=INK)
    d.line([(12, 9), (9, 5)], fill=ROPE_DARK)                                            # ほどけたひも
    d.line([(9, 5), (7, 7)], fill=ROPE_DARK)
    return im


def main():
    pictures = {'sheep': sheep(False), 'sheep_pack': sheep(True), 'tin': tin(False), 'tin_full': tin(True), 'tin_rice': tin_rice(), 'boot': boot()}
    for name, im in pictures.items():
        im.save(os.path.join(OUT, f'{name}.png'), optimize=True)
        print(name, im.size)


if __name__ == '__main__':
    main()
