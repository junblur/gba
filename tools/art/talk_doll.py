#!/usr/bin/env python3
"""軍医の孤島で働く、からくり人形（img/talk/doll.png）を描く。1ドットを1pxで見せる小物。

使い方: python3 tools/art/talk_doll.py   （描き直したら、python3 tools/stamp_images.py も実行する）
木の丸い頭・白い前かけ・お盆・背中のゼンマイ。胸の名札は無地にする。こわく見せず、おもちゃのようにかわいくする。
"""
import os

from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'talk', 'doll.png')
W, H = 46, 56
INK, HAIR, HAIR_LIGHT = (58, 24, 18), (74, 52, 46), (122, 90, 74)
WOOD, WOOD_LIGHT, WOOD_DARK, GRAIN = (226, 184, 128), (245, 214, 162), (186, 138, 88), (208, 162, 106)
CLOTH, CLOTH_DARK = (250, 247, 236), (208, 210, 200)
ROBE, ROBE_LIGHT, ROBE_DARK = (92, 128, 130), (126, 162, 158), (62, 92, 100)
BRASS, BRASS_LIGHT, BRASS_DARK = (200, 152, 62), (242, 212, 128), (138, 96, 38)
CHEEK, TRAY, TRAY_DARK = (232, 142, 112), (150, 62, 48), (100, 38, 34)


def key(d: ImageDraw.ImageDraw) -> None:
    """背中のゼンマイ。右の肩の後ろに、つまみの輪が二つ見える。"""
    d.rectangle([34, 33, 39, 36], fill=BRASS, outline=INK)
    for y in (25, 35):
        d.ellipse([36, y, 45, y + 9], fill=BRASS, outline=INK)
        d.ellipse([39, y + 3, 42, y + 6], fill=(0, 0, 0, 0), outline=BRASS_DARK)
        d.line([(38, y + 2), (40, y + 1)], fill=BRASS_LIGHT)


def body(d: ImageDraw.ImageDraw) -> None:
    d.polygon([(13, 29), (32, 29), (37, 51), (8, 51)], fill=ROBE, outline=INK)
    d.line([(13, 31), (10, 49)], fill=ROBE_LIGHT)
    d.line([(33, 34), (35, 49)], fill=ROBE_DARK)
    d.polygon([(16, 30), (29, 30), (31, 48), (14, 48)], fill=CLOTH, outline=CLOTH_DARK)   # 前かけ
    d.line([(29, 33), (30, 47)], fill=CLOTH_DARK)
    d.rectangle([10, 51, 18, 54], fill=WOOD_DARK, outline=INK)                              # 木の足
    d.rectangle([27, 51, 35, 54], fill=WOOD_DARK, outline=INK)
    d.rectangle([24, 30, 31, 34], fill=WOOD_LIGHT, outline=WOOD_DARK)                       # 名札（無地）


def tray(d: ImageDraw.ImageDraw) -> None:
    d.rectangle([10, 41, 35, 43], fill=TRAY, outline=INK)
    d.line([(12, 41), (33, 41)], fill=(196, 96, 72))
    d.rectangle([18, 36, 22, 40], fill=(120, 164, 150), outline=INK)                        # 薬びん
    d.point((19, 38), fill=CLOTH)
    d.rectangle([19, 34, 21, 35], fill=WOOD_DARK)
    d.ellipse([25, 36, 31, 41], fill=CLOTH, outline=INK)                                    # 包帯
    d.point((28, 38), fill=CLOTH_DARK)
    d.rectangle([10, 41, 35, 43], outline=INK)
    for x in (7, 33):                                                                       # 木の手
        d.ellipse([x, 39, x + 5, 45], fill=WOOD, outline=INK)
        d.point((x + 2, 41), fill=WOOD_LIGHT)


def head(d: ImageDraw.ImageDraw) -> None:
    d.ellipse([8, 3, 37, 30], fill=WOOD, outline=INK)
    d.arc([11, 6, 34, 28], 150, 235, fill=WOOD_LIGHT, width=2)
    d.arc([10, 5, 36, 29], 0, 75, fill=WOOD_DARK, width=2)
    for line in ([(11, 23), (14, 27)], [(34, 23), (31, 27)], [(23, 17), (23, 20)]):           # 木目
        d.line(line, fill=GRAIN)
    d.pieslice([8, 2, 37, 27], 187, 353, fill=HAIR, outline=INK)                            # おかっぱ
    d.rectangle([13, 13, 32, 15], fill=HAIR)
    d.line([(13, 16), (32, 16)], fill=INK)
    d.arc([12, 5, 33, 20], 205, 265, fill=HAIR_LIGHT)
    d.rectangle([8, 14, 11, 21], fill=HAIR, outline=INK)
    d.rectangle([34, 14, 37, 21], fill=HAIR, outline=INK)
    for x in (16, 27):                                                                      # 点の目
        d.rectangle([x, 19, x + 2, 22], fill=INK)
        d.point((x, 19), fill=CLOTH)
    for x in (13, 30):
        d.line([(x, 24), (x + 2, 24)], fill=CHEEK)
    d.line([(21, 25), (24, 25)], fill=(176, 58, 44))
    for x in (20, 25):                                                                      # からくりの口。左右の継ぎ目で、木の人形とわかる
        d.point((x, 24), fill=(176, 58, 44))
        d.line([(x, 25), (x, 29)], fill=INK)


def main() -> None:
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for part in (key, body, head, tray):
        part(d)
    im.save(OUT, optimize=True)
    print(OUT, im.size)


if __name__ == '__main__':
    main()
