#!/usr/bin/env python3
"""ケガと病気の絵（img/status.png）を描く。1つ16ドット四方で、横に1列。1ドットを1pxで見せる。

使い方: python3 tools/art/status_icons.py   （描き直したら、python3 tools/stamp_images.py も実行する）
- 並びは ICONS の順で、js/ui_status.js の STATUS_ORDER と同じにする（tests/status-icon.test.js が確かめる）
- 人や動物は描かず、道具や物で表す。赤い十字の印・注射器・血は描かない（設計書の決まり）
"""
import os

from PIL import Image

from ability_brush import *  # noqa: F403
from item_icons import outlined

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'status.png')
SIZE = 16


def bandage(d):
    """包帯の巻き。正面から見た渦と、右へ伸びた端。"""
    box(d, 6, 11, 14, 13, CREAM)
    line(d, 6, 13, 14, 13, STONE_LIGHT)
    dots(d, STONE, (14, 11), (14, 13))
    disc(d, 1, 2, 12, 13, WHITE)
    d.arc([3, 4, 10, 11], 0, 330, fill=STONE)
    disc(d, 6, 7, 7, 8, STONE_DARK)
    line(d, 11, 5, 12, 8, STONE_LIGHT)


def ice_bag(d):
    """熱を冷ます氷嚢。口をひもでしばった青い袋に、氷が透ける。"""
    shape(d, BLUE, (3, 1), (12, 1), (9, 4), (6, 4))
    line(d, 5, 4, 10, 4, RED)
    shape(d, BLUE, (5, 5), (10, 5), (14, 9), (14, 13), (12, 14), (3, 14), (1, 13), (1, 9))
    shape(d, BLUE_LIGHT, (5, 6), (9, 6), (11, 9), (11, 12), (3, 12), (2, 9))
    box(d, 4, 8, 6, 10, WHITE)
    box(d, 8, 9, 10, 11, WHITE)


def mosquito_coil(d):
    """蚊取り線香。先に火が付き、煙が上がる。"""
    disc(d, 1, 3, 12, 14, GREEN)
    d.arc([3, 5, 10, 12], 0, 360, fill=INK)
    d.arc([5, 7, 8, 10], 20, 300, fill=INK)
    dots(d, INK, (10, 9), (11, 9), (12, 9))
    dots(d, GREEN_LIGHT, (3, 5), (4, 4), (5, 3), (2, 7))
    box(d, 11, 7, 12, 8, ORANGE)
    line(d, 13, 5, 14, 4, STEEL_LIGHT)
    line(d, 14, 3, 13, 1, STEEL_LIGHT)


def dirty_water(d):
    """にごった水の桶。"""
    d.arc([3, 0, 12, 11], 180, 360, fill=STEEL_DARK)
    shape(d, BROWN, (1, 6), (14, 6), (12, 14), (3, 14))
    line(d, 5, 9, 5, 13, BROWN_DARK)
    line(d, 10, 9, 10, 13, BROWN_DARK)
    line(d, 2, 11, 13, 11, STEEL)
    disc(d, 1, 4, 14, 8, BROWN_LIGHT)
    disc(d, 2, 5, 13, 7, OLIVE)
    line(d, 5, 6, 8, 6, GREEN_LIGHT)


def thermometer(d):
    """目盛りを振り切った、黄色い体温計。"""
    box(d, 5, 1, 9, 10, GOLD)
    line(d, 5, 1, 5, 10, GOLD_LIGHT)
    disc(d, 3, 8, 11, 14, GOLD)
    disc(d, 5, 9, 9, 13, RED)
    line(d, 7, 2, 7, 10, RED)
    dots(d, RED_LIGHT, (6, 10))
    for y in (2, 5, 8):
        line(d, 11, y, 13, y, GOLD_DARK)


def skull_sign(d):
    """どくろの立て札。"""
    box(d, 6, 11, 8, 14, BROWN)
    box(d, 1, 1, 13, 11, INK)
    disc(d, 3, 2, 11, 8, WHITE)
    box(d, 5, 7, 9, 10, WHITE)
    box(d, 4, 5, 5, 6, INK)
    box(d, 9, 5, 10, 6, INK)
    dots(d, INK, (7, 7), (6, 9), (6, 10), (8, 9), (8, 10))


def medicine_bottle(d):
    """茶色い薬瓶。前のセーブの「戦病」と、疲れ。"""
    box(d, 5, 1, 10, 3, STRAW)
    box(d, 6, 4, 9, 5, BROWN)
    box(d, 3, 6, 12, 14, BROWN)
    line(d, 4, 6, 4, 14, BROWN_LIGHT)
    box(d, 5, 8, 11, 12, CREAM)
    line(d, 6, 10, 10, 10, STONE)


ICONS = {
    '負傷': bandage,
    '風邪': ice_bag,
    'マラリア': mosquito_coil,
    '赤痢': dirty_water,
    '黄熱': thermometer,
    'ペスト': skull_sign,
    '戦病': medicine_bottle,
}


def main():
    sheet = Image.new('RGBA', (SIZE * len(ICONS), SIZE))
    for i, draw_shape in enumerate(ICONS.values()):
        sheet.paste(outlined(draw_shape).crop((0, 0, SIZE, SIZE)), (i * SIZE, 0))
    sheet.save(OUT, optimize=True)
    print('status', sheet.size, os.path.getsize(OUT))


if __name__ == '__main__':
    main()
