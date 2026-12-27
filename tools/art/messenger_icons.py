#!/usr/bin/env python3
"""隊員ごとの伝令の絵（img/messengers.png）を描く。1つ24ドット四方で、横に1列。枠はなし。

使い方: python3 tools/art/messenger_icons.py   （描き直したら、python3 tools/stamp_images.py も実行する）
- 並びは ICONS の順で、js/messengers.js の MESSAGES と同じにする（tests/messengers.test.js が確かめる）
- 人や動物は描かず、道具や物で表す。輪郭線は自動で付ける
"""
import os

from PIL import Image

from ability_brush import *  # noqa: F403
from move_icons import ICE, ICE_DARK, SIZE, outlined

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'messengers.png')
TEA = (150, 176, 82)


def knot(d):
    """2本のひもを結んだ輪。"""
    for color, light, x0, x1, tail in ((RED, RED_LIGHT, 1, 11, 4), (WHITE, STONE_LIGHT, 12, 22, 19)):
        d.ellipse([x0, 3, x1, 13], outline=color, width=3)
        line(d, 11 if tail < 12 else 12, 11, tail, 21, color, 3)
        line(d, x0 + 3, 4, x1 - 3, 4, light)
    box(d, 9, 8, 14, 13, RED_DARK)
    box(d, 10, 9, 13, 11, RED)
    line(d, 10, 9, 13, 9, RED_LIGHT)


def folding_fan(d):
    """開いた扇子。"""
    d.pieslice([0, 2, 23, 25], 205, 335, fill=RED)
    d.pieslice([3, 5, 20, 22], 205, 335, fill=GOLD)
    d.pieslice([7, 9, 16, 18], 180, 360, fill=CREAM)
    for x in (2, 7, 12, 17, 21):
        line(d, 12, 20, x, 8 if x in (2, 21) else 4, BROWN_DARK)
    disc(d, 10, 18, 13, 21, BROWN)


def megaphone(d):
    """右へ声を飛ばすメガホン。"""
    shape(d, CREAM, (2, 9), (15, 2), (15, 20), (2, 14))
    shape(d, STRAW, (2, 12), (15, 12), (15, 20), (2, 14))
    box(d, 1, 8, 3, 15, RED)
    line(d, 15, 2, 15, 20, RED, 2)
    box(d, 6, 15, 8, 20, BROWN)
    for y0, y1 in ((6, 4), (11, 11), (16, 18)):
        line(d, 18, y0, 22, y1, GOLD, 2)


def tea_cup(d):
    """湯気の立つ湯のみ。"""
    shape(d, BLUE, (4, 9), (19, 9), (17, 21), (6, 21))
    shape(d, BLUE_LIGHT, (5, 10), (8, 10), (9, 20), (7, 20))
    d.ellipse([4, 7, 19, 12], fill=WHITE)
    d.ellipse([6, 8, 17, 11], fill=TEA)
    line(d, 6, 16, 17, 16, WHITE)
    for x in (8, 14):
        line(d, x, 5, x + 1, 3, STEEL_LIGHT, 2)
        line(d, x + 1, 3, x, 1, STEEL_LIGHT, 2)


def heaped_rice(d):
    """山盛りの飯と、立てた箸。"""
    line(d, 17, 1, 13, 12, BROWN_DARK, 2)
    line(d, 21, 2, 16, 12, BROWN_DARK, 2)
    disc(d, 3, 2, 19, 20, WHITE)
    dots(d, STONE_LIGHT, (7, 7), (11, 5), (14, 9), (9, 11), (6, 11), (12, 12))
    disc(d, 9, 6, 12, 9, RED)
    d.pieslice([1, 5, 22, 22], 0, 180, fill=OLIVE_DARK)
    line(d, 1, 14, 22, 14, OLIVE_LIGHT)
    box(d, 8, 21, 15, 22, OLIVE_DARK)


def jeer(d):
    """荒い言葉の吹き出し。文字の代わりに、とがった線。"""
    shape(d, WHITE, (3, 2), (20, 2), (22, 4), (22, 14), (20, 16), (12, 16), (5, 22), (7, 16), (3, 16), (1, 14), (1, 4))
    for (x0, y0), (x1, y1) in zip(((4, 11), (7, 5), (10, 12), (13, 5), (16, 12)), ((7, 5), (10, 12), (13, 5), (16, 12), (19, 6))):
        line(d, x0, y0, x1, y1, RED, 2)


def folded_note(d):
    """結んだ紙片（結び文）。"""
    shape(d, CREAM, (1, 15), (5, 20), (22, 8), (18, 3))
    shape(d, STRAW_LIGHT, (3, 18), (5, 20), (22, 8), (20, 6))
    shape(d, WHITE, (6, 4), (13, 4), (17, 19), (10, 19))
    line(d, 13, 4, 17, 19, STRAW)
    line(d, 7, 10, 14, 8, STRAW_DARK)
    line(d, 9, 15, 16, 13, STRAW_DARK)


def goggles(d):
    """飛行眼鏡。"""
    line(d, 0, 8, 23, 8, BROWN_DARK, 4)
    for x in (1, 13):
        disc(d, x, 6, x + 9, 17, GOLD_DARK)
        disc(d, x + 2, 8, x + 7, 15, BLUE_LIGHT)
        line(d, x + 3, 12, x + 5, 9, WHITE)
    box(d, 10, 10, 13, 12, GOLD)


def satchel(d):
    """紙をのぞかせた伝令袋。"""
    d.arc([1, 0, 22, 22], 180, 360, fill=BROWN_DARK, width=2)
    box(d, 7, 5, 16, 11, WHITE)
    line(d, 9, 7, 14, 7, STONE)
    box(d, 2, 9, 21, 21, BROWN)
    shape(d, BROWN_LIGHT, (2, 9), (21, 9), (21, 13), (12, 17), (2, 13))
    box(d, 6, 14, 7, 18, GOLD)
    box(d, 16, 14, 17, 18, GOLD)


def note(d):
    """音符。"""
    box(d, 7, 3, 9, 17, BLUE_DARK)
    box(d, 18, 1, 20, 15, BLUE_DARK)
    shape(d, BLUE_DARK, (7, 3), (20, 1), (20, 6), (7, 8))
    line(d, 9, 4, 18, 2, BLUE_LIGHT)
    disc(d, 2, 14, 9, 20, BLUE)
    disc(d, 13, 12, 20, 18, BLUE)
    dots(d, BLUE_LIGHT, (4, 16), (5, 15), (15, 14), (16, 13))


def icicles(d):
    """軒の雪から下がる氷柱。"""
    for x, end in ((2, 14), (8, 21), (15, 17)):
        shape(d, ICE, (x, 5), (x + 6, 5), (x + 3, end))
        line(d, x + 4, 7, x + 3, end - 1, ICE_DARK)
        line(d, x + 2, 7, x + 3, end - 3, WHITE)
    box(d, 1, 2, 22, 6, WHITE)
    line(d, 1, 7, 22, 7, ICE)


def upside_down_order(d):
    """上下が逆の命令書。丸い判が左上に来て、「？」が付く。"""
    box(d, 2, 1, 15, 22, CREAM)
    line(d, 2, 1, 15, 1, WHITE)
    d.ellipse([4, 3, 8, 7], outline=RED, fill=CREAM)
    dots(d, RED, (6, 5))
    line(d, 5, 10, 5, 17, STONE_DARK)
    line(d, 9, 9, 9, 17, STONE_DARK)
    line(d, 12, 4, 12, 17, STONE_DARK)
    box(d, 4, 19, 13, 20, INK)
    for x0, y0, x1, y1 in ((17, 7, 18, 9), (18, 5, 21, 6), (21, 6, 22, 9), (19, 10, 21, 11), (19, 11, 20, 13), (19, 16, 20, 17)):
        box(d, x0, y0, x1, y1, RED)


def blank_paper(d):
    """何も書いていない、角のめくれた紙。"""
    shape(d, WHITE, (3, 3), (19, 1), (21, 15), (15, 22), (5, 22))
    shape(d, STONE_LIGHT, (21, 15), (15, 22), (14, 16))
    line(d, 6, 8, 7, 18, (222, 214, 196))
    dots(d, STONE, (10, 11), (13, 11), (16, 11))


def two_stamps(d):
    """判を2つ押した紙と、判子。"""
    box(d, 1, 8, 17, 22, WHITE)
    line(d, 1, 22, 17, 22, STONE_LIGHT)
    for x in (2, 10):
        d.ellipse([x, 13, x + 6, 19], outline=RED, width=2)
    box(d, 14, 1, 20, 9, BROWN)
    line(d, 15, 1, 15, 9, BROWN_LIGHT)
    box(d, 14, 10, 20, 11, RED)


def gripped_ball(d):
    """縫い目の見える球。"""
    disc(d, 2, 2, 21, 21, WHITE)
    d.arc([2, 2, 21, 21], 20, 120, fill=STONE_LIGHT, width=2)
    d.arc([-7, 2, 8, 21], 300, 60, fill=RED, width=1)
    d.arc([15, 2, 30, 21], 120, 240, fill=RED, width=1)
    for y in (7, 11, 15):
        line(d, 6, y, 9, y, RED)
        line(d, 14, y, 17, y, RED)


def swung_bat(d):
    """振ったバットと、風を切る線。"""
    line(d, 4, 20, 9, 15, BROWN_DARK, 3)
    line(d, 9, 15, 19, 4, BROWN_LIGHT, 5)
    line(d, 10, 13, 18, 4, STRAW_LIGHT)
    disc(d, 2, 18, 5, 21, BROWN)
    d.arc([0, 0, 20, 20], 175, 245, fill=BLUE_LIGHT, width=2)
    d.arc([5, 5, 23, 23], 5, 70, fill=BLUE_LIGHT, width=2)


def water_flask(d):
    """水筒と、こぼれる一滴。"""
    box(d, 8, 1, 13, 4, BROWN)
    disc(d, 3, 4, 18, 21, OLIVE)
    d.arc([3, 4, 18, 21], 190, 280, fill=OLIVE_LIGHT, width=2)
    line(d, 4, 12, 17, 12, BROWN_DARK, 2)
    line(d, 10, 5, 10, 20, BROWN_DARK, 2)
    shape(d, BLUE_LIGHT, (20, 9), (22, 14), (20, 16), (18, 14))


def hand_bell(d):
    """手で振る鈴。"""
    box(d, 10, 1, 13, 7, BROWN)
    shape(d, GOLD, (8, 7), (15, 7), (18, 16), (20, 18), (3, 18), (5, 16))
    line(d, 8, 8, 6, 16, GOLD_LIGHT, 2)
    line(d, 3, 18, 20, 18, GOLD_DARK)
    disc(d, 10, 18, 13, 21, GOLD_DARK)
    for x0, x1 in ((3, 1), (20, 22)):
        line(d, x0, 8, x1, 11, WHITE, 2)


def clappers(d):
    """ひもでつないだ拍子木と、打った音。"""
    d.arc([5, 11, 18, 23], 0, 180, fill=RED, width=2)
    shape(d, BROWN, (2, 5), (7, 3), (11, 16), (6, 18))
    line(d, 3, 6, 7, 17, BROWN_LIGHT, 2)
    shape(d, BROWN, (21, 5), (16, 3), (12, 16), (17, 18))
    line(d, 17, 4, 13, 15, BROWN_LIGHT, 2)
    line(d, 11, 1, 11, 4, GOLD, 2)


ICONS = {
    'bond': knot, 'laughter': folding_fan, 'shout': megaphone, 'breath': tea_cup, 'feast': heaped_rice, 'jeer': jeer, 'whisper': folded_note,
    'survivor': goggles, 'sprint': satchel, 'whistle': note, 'silence': icicles, 'misreport': upside_down_order, 'forgotten': blank_paper,
    'yesyes': two_stamps, 'grip': gripped_ball, 'swing': swung_bat, 'water': water_flask, 'voice': hand_bell, 'cheer': clappers,
}


def main():
    sheet = Image.new('RGBA', (SIZE * len(ICONS), SIZE))
    for i, draw_shape in enumerate(ICONS.values()):
        sheet.paste(outlined(draw_shape), (i * SIZE, 0))
    sheet.save(OUT, optimize=True)
    print('messengers', sheet.size, os.path.getsize(OUT))


if __name__ == '__main__':
    main()
