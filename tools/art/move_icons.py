#!/usr/bin/env python3
"""隊員ごとの固有の技の絵（img/moves.png）を描く。1つ24ドット四方で、横に1列。1ドットを1pxで見せる。枠はなし。

使い方: python3 tools/art/move_icons.py   （描き直したら、python3 tools/stamp_images.py も実行する）
- 並びは ICONS の順で、js/unique_moves.js の MOVES と同じにする（tests/unique-moves.test.js が確かめる）
- 人や動物は描かず、道具や物で表す。輪郭線は自動で付ける
"""
import os

from PIL import Image, ImageDraw

from ability_brush import *  # noqa: F403

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'moves.png')
SIZE = 24
ICE, ICE_DARK = (196, 232, 246), (104, 168, 208)


def headband(d):
    """締めた鉢巻き。正面の結び目から2本の端が垂れる。旗に見えないよう、赤い無地にする。"""
    d.arc([1, 4, 22, 13], 0, 360, fill=RED_DARK, width=3)
    d.arc([1, 5, 22, 14], 0, 180, fill=RED, width=4)
    d.arc([1, 4, 22, 13], 190, 350, fill=RED_DARK, width=2)
    shape(d, RED, (10, 13), (4, 21), (8, 22), (12, 15))
    shape(d, RED, (13, 13), (19, 20), (15, 22), (11, 15))
    line(d, 9, 14, 5, 20, RED_LIGHT)
    line(d, 14, 14, 18, 19, RED_LIGHT)
    box(d, 9, 10, 14, 15, RED_DARK)
    box(d, 10, 11, 13, 13, RED_LIGHT)


def paper_fan(d):
    """張り扇。折り目のある白い紙と、赤い持ち手。"""
    shape(d, WHITE, (8, 14), (12, 1), (22, 7), (12, 17))
    for x0, y0, x1, y1 in ((9, 14, 14, 3), (10, 15, 17, 5), (11, 16, 20, 7)):
        line(d, x0, y0, x1, y1, STONE_LIGHT)
    line(d, 9, 15, 3, 21, RED, 3)
    line(d, 8, 14, 3, 19, RED_LIGHT)


def whistle(d):
    """号笛。"""
    box(d, 2, 7, 13, 12, STEEL)
    line(d, 2, 7, 13, 7, STEEL_LIGHT)
    disc(d, 9, 6, 20, 17, STEEL)
    d.arc([9, 6, 20, 17], 190, 300, fill=STEEL_LIGHT)
    disc(d, 12, 9, 17, 14, STEEL_DARK)
    disc(d, 13, 10, 16, 13, GOLD)
    box(d, 7, 6, 9, 9, INK)
    line(d, 2, 12, 9, 12, STEEL_DARK)
    line(d, 18, 17, 21, 21, RED, 2)


def rice_bowl(d):
    """湯気の立つ飯椀。"""
    disc(d, 4, 7, 19, 17, WHITE)
    dots(d, STONE_LIGHT, (8, 9), (12, 8), (15, 10), (10, 11))
    d.pieslice([2, 4, 21, 21], 0, 180, fill=RED_DARK)
    line(d, 2, 12, 21, 12, RED)
    line(d, 5, 15, 7, 18, RED)
    box(d, 8, 20, 15, 22, RED_DARK)
    for x in (8, 14):
        line(d, x, 5, x + 1, 3, BLUE_LIGHT)
        line(d, x + 1, 3, x, 1, BLUE_LIGHT)


def rice_bale(d):
    """米俵。"""
    box(d, 3, 6, 20, 18, STRAW)
    line(d, 3, 6, 20, 6, STRAW_LIGHT)
    line(d, 3, 7, 20, 7, STRAW_LIGHT)
    box(d, 3, 16, 20, 18, STRAW_DARK)
    disc(d, 1, 6, 6, 18, STRAW_DARK)
    disc(d, 2, 8, 5, 16, STRAW_LIGHT)
    disc(d, 17, 6, 22, 18, STRAW)
    for x in (8, 12, 16):
        line(d, x, 6, x, 18, BROWN)
        dots(d, BROWN_LIGHT, (x, 7), (x, 8))
    dots(d, BROWN, (3, 11), (4, 13), (3, 14))


def sharp_talk(d):
    """とがった吹き出しと、感嘆符。"""
    shape(d, WHITE, (1, 7), (5, 6), (5, 1), (10, 4), (14, 1), (16, 5), (22, 4), (20, 9), (22, 14), (16, 14), (13, 17), (10, 15), (5, 22), (6, 14), (2, 14), (4, 10))
    box(d, 10, 5, 12, 10, RED)
    line(d, 10, 5, 10, 10, RED_LIGHT)
    box(d, 10, 12, 12, 13, RED)


def parachute(d):
    """落下傘と、下げた荷。傘を平たくし、ひもを長く見せる。"""
    d.pieslice([1, 1, 22, 16], 180, 360, fill=WHITE)
    d.pieslice([6, 1, 17, 16], 180, 360, fill=BLUE_LIGHT)
    d.pieslice([10, 1, 13, 16], 180, 360, fill=WHITE)
    for x in (4, 9, 14, 19):
        shape(d, (0, 0, 0, 0), (x - 2, 9), (x + 2, 9), (x, 7))
    line(d, 1, 8, 10, 18, STONE_LIGHT)
    line(d, 22, 8, 13, 18, STONE_LIGHT)
    line(d, 7, 8, 11, 18, STONE_LIGHT)
    line(d, 16, 8, 12, 18, STONE_LIGHT)
    box(d, 9, 18, 14, 22, BROWN)
    line(d, 9, 18, 14, 18, BROWN_LIGHT)


def running_boot(d):
    """速さの線を引く軍靴。"""
    boot(d, 10, 7)
    for x, y, end in ((3, 8, 7), (1, 12, 7), (4, 16, 7)):
        box(d, x, y, end, y + 1, WHITE)
        line(d, x, y + 1, end, y + 1, STONE_LIGHT)


def wrong_map(d):
    """さかさまの地図。赤い道が行き過ぎる。"""
    shape(d, CREAM, (2, 5), (8, 3), (15, 5), (21, 3), (21, 18), (15, 20), (8, 18), (2, 20))
    shape(d, STRAW_LIGHT, (8, 3), (15, 5), (15, 20), (8, 18))
    disc(d, 3, 13, 6, 17, GREEN_LIGHT)
    disc(d, 16, 6, 20, 10, BLUE_LIGHT)
    for x, y in ((5, 9), (7, 10), (9, 11), (11, 11), (13, 10)):
        box(d, x, y, x + 0, y + 1, RED)
    line(d, 15, 12, 19, 16, RED, 2)
    line(d, 19, 12, 15, 16, RED, 2)


def cloud(d):
    """ぽかんと浮かぶ雲。"""
    for x0, y0, x1, y1 in ((1, 10, 9, 18), (5, 5, 14, 16), (12, 8, 22, 18)):
        disc(d, x0, y0, x1, y1, WHITE)
    box(d, 5, 13, 18, 18, WHITE)
    line(d, 5, 18, 18, 18, BLUE_LIGHT)
    line(d, 4, 17, 19, 17, (214, 234, 242))
    line(d, 9, 13, 12, 13, BLUE_LIGHT)
    line(d, 15, 12, 17, 12, BLUE_LIGHT)


def flipping_card(d):
    """めくれる札。"""
    box(d, 3, 5, 12, 20, RED_DARK)
    d.rectangle([4, 6, 11, 19], outline=GOLD)
    shape(d, CREAM, (10, 3), (20, 1), (22, 16), (12, 19))
    line(d, 10, 3, 12, 19, STONE_LIGHT)
    arrow(d, 13, 5, RED, RED_LIGHT, True)


def steel_helmet(d):
    """傷だらけの鉄帽。"""
    disc(d, 2, 4, 21, 23, OLIVE)
    d.rectangle([0, 15, 23, 23], fill=(0, 0, 0, 0))
    box(d, 1, 14, 22, 16, OLIVE_DARK)
    line(d, 6, 7, 11, 5, OLIVE_LIGHT)
    line(d, 4, 10, 5, 8, OLIVE_LIGHT)
    line(d, 14, 8, 17, 11, OLIVE_DARK)
    line(d, 16, 7, 15, 11, OLIVE_DARK)
    line(d, 5, 17, 8, 20, BROWN)
    line(d, 18, 17, 15, 20, BROWN)
    line(d, 8, 20, 15, 20, BROWN)


def wind_vane(d):
    """風見の矢羽根。"""
    line(d, 11, 9, 11, 21, STEEL_DARK, 2)
    box(d, 7, 21, 16, 22, BROWN)
    line(d, 6, 7, 17, 7, STEEL, 2)
    shape(d, RED, (16, 2), (22, 7), (16, 12))
    dots(d, RED_LIGHT, (17, 4), (17, 5), (18, 5))
    shape(d, WHITE, (1, 3), (5, 3), (8, 7), (5, 11), (1, 11), (4, 7))
    line(d, 5, 15, 8, 13, BLUE_LIGHT)
    line(d, 15, 15, 19, 15, BLUE_LIGHT)
    disc(d, 10, 11, 13, 14, GOLD)


def holster(d):
    """革の入れ物に収めた拳銃。"""
    shape(d, BROWN_DARK, (4, 2), (9, 1), (11, 7), (6, 9))
    line(d, 5, 3, 7, 8, BROWN_LIGHT)
    box(d, 9, 4, 16, 7, STEEL)
    line(d, 9, 4, 16, 4, STEEL_LIGHT)
    shape(d, BROWN, (6, 8), (19, 7), (18, 13), (15, 22), (10, 22), (8, 14))
    line(d, 7, 9, 18, 8, BROWN_LIGHT)
    line(d, 8, 13, 17, 12, BROWN_DARK)
    disc(d, 11, 14, 14, 17, GOLD)
    dots(d, GOLD_LIGHT, (12, 15))
    line(d, 20, 3, 22, 1, GOLD_LIGHT)
    line(d, 20, 5, 22, 5, GOLD_LIGHT)


def frozen_ball(d):
    """氷に閉じこめた球。"""
    shape(d, ICE, (6, 2), (17, 1), (22, 8), (20, 18), (12, 22), (4, 19), (1, 10))
    shape(d, ICE_DARK, (4, 19), (12, 22), (20, 18), (18, 16), (12, 19), (6, 17))
    disc(d, 6, 6, 16, 16, WHITE)
    d.arc([0, 5, 9, 17], 300, 60, fill=RED)
    d.arc([13, 5, 22, 17], 120, 240, fill=RED)
    line(d, 5, 5, 3, 10, WHITE)
    line(d, 16, 3, 19, 7, WHITE)
    line(d, 18, 11, 18, 14, ICE_DARK)


ICONS = {
    'resolve': headband,
    'banter': paper_fan,
    'order': whistle,
    'yield': rice_bowl,
    'ricebag': rice_bale,
    'retort': sharp_talk,
    'ditching': parachute,
    'dash': running_boot,
    'hasty': wrong_map,
    'absent': cloud,
    'yes': flipping_card,
    'devotion': steel_helmet,
    'reading': wind_vane,
    'quickdraw': holster,
    'freeze': frozen_ball,
}


def outlined(draw_shape):
    """形を描き、まわりに1ドットの輪郭線を付ける。"""
    art = Image.new('RGBA', (SIZE, SIZE))
    draw_shape(ImageDraw.Draw(art))
    out = art.copy()
    for y in range(SIZE):
        for x in range(SIZE):
            near = [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
            if not art.getpixel((x, y))[3] and any(0 <= a < SIZE and 0 <= b < SIZE and art.getpixel((a, b))[3] for a, b in near):
                out.putpixel((x, y), INK + (255,))
    return out


def main():
    sheet = Image.new('RGBA', (SIZE * len(ICONS), SIZE))
    for i, draw_shape in enumerate(ICONS.values()):
        sheet.paste(outlined(draw_shape), (i * SIZE, 0))
    sheet.save(OUT, optimize=True)
    print('moves', sheet.size, os.path.getsize(OUT))


if __name__ == '__main__':
    main()
