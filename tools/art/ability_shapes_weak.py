"""あとから足した弱点の絵。人や動物は描かず、道具や物で表す。"""
from ability_brush import *  # noqa: F403
from ability_shapes import binoculars


def wild_swing(d):
    """大振リ。球の上を大きく空振りした棒。"""
    d.arc([5, 3, 23, 21], 170, 280, fill=STONE_LIGHT, width=2)
    d.arc([8, 6, 23, 21], 180, 270, fill=STONE)
    line(d, 9, 13, 18, 5, BROWN, 3)
    line(d, 9, 12, 17, 4, BROWN_LIGHT)
    ball(d, 11, 14)


def bent_nail(d):
    """不器用。曲がった釘と金づち。"""
    line(d, 7, 18, 13, 9, BROWN, 2)
    line(d, 7, 17, 12, 9, BROWN_LIGHT)
    shape(d, STEEL_DARK, (8, 4), (18, 9), (16, 13), (6, 8))
    line(d, 8, 4, 18, 9, STEEL_LIGHT)
    line(d, 13, 19, 14, 16, STEEL, 2)
    line(d, 14, 16, 18, 16, STEEL, 2)
    box(d, 18, 14, 19, 18, STEEL_LIGHT)


def torn_order(d):
    """命令違反。二つに破られた命令書。"""
    shape(d, CREAM, (4, 5), (12, 5), (9, 8), (11, 11), (8, 14), (10, 18), (4, 18))
    shape(d, WHITE, (15, 4), (19, 5), (19, 18), (13, 19), (12, 15), (14, 12), (12, 9))
    for y in (8, 11, 14):
        line(d, 5, y, 7, y, STONE_DARK)
        line(d, 16, y, 17, y, STONE_DARK)
    box(d, 16, 15, 18, 17, RED)


def broken_sword(d):
    """敗戦思想。二つに折れた刀。"""
    line(d, 4, 19, 7, 16, BROWN_DARK, 2)
    line(d, 6, 13, 10, 17, GOLD, 2)
    line(d, 9, 14, 12, 11, STEEL_LIGHT, 3)
    line(d, 10, 15, 13, 12, STEEL)
    shape(d, STEEL_LIGHT, (12, 4), (14, 7), (19, 8), (19, 6), (15, 4))
    line(d, 14, 7, 19, 8, STEEL)
    dots(d, RED, (15, 10), (17, 11), (11, 7), (9, 6))
    line(d, 14, 18, 18, 18, STONE)


def torn_umbrella(d):
    """対空不備。破れて骨の見える傘。"""
    shape(d, BLUE, (11, 4), (12, 4), (17, 7), (19, 12), (17, 11), (15, 12), (13, 11), (10, 11), (8, 12), (6, 11), (4, 12), (6, 7))
    line(d, 11, 5, 8, 11, BLUE_DARK)
    line(d, 12, 5, 15, 11, BLUE_DARK)
    line(d, 6, 8, 9, 5, BLUE_LIGHT)
    d.polygon([(13, 6), (17, 8), (18, 11), (14, 9)], fill=(0, 0, 0, 0))
    line(d, 13, 6, 18, 11, STEEL_DARK)
    line(d, 11, 11, 11, 18, STEEL_DARK)
    d.arc([7, 15, 11, 19], 0, 180, fill=BROWN)


def dropped_pack(d):
    """落伍兵。道に置き去りの背嚢。"""
    disc(d, 5, 4, 18, 9, STRAW)
    line(d, 7, 5, 15, 5, STRAW_LIGHT)
    box(d, 6, 8, 17, 17, OLIVE)
    line(d, 6, 8, 6, 17, OLIVE_LIGHT)
    box(d, 6, 8, 17, 11, OLIVE_DARK)
    for x in (8, 14):
        box(d, x, 5, x + 1, 13, BROWN)
        dots(d, GOLD, (x, 13), (x + 1, 13))
    line(d, 4, 18, 19, 18, BROWN_LIGHT)
    line(d, 4, 19, 19, 19, BROWN)
    line(d, 18, 12, 19, 16, BROWN)


def cracked_binoculars(d):
    """誤認報告。ひびの入った双眼鏡。"""
    binoculars(d)
    for x in (5, 14):
        line(d, x + 2, 13, x + 1, 15, INK)
        line(d, x + 1, 15, x + 3, 16, INK)
        line(d, x + 3, 16, x + 2, 18, INK)
    dots(d, RED, (11, 4), (12, 4), (11, 5), (12, 5), (11, 7), (12, 7))


def chained_ball(d):
    """金縛リ。鎖でぐるぐる巻きの球。"""
    disc(d, 5, 5, 18, 18, WHITE)
    d.arc([5, 5, 18, 18], 0, 90, fill=STONE)
    for start in (0, 1):
        for i in range(8):
            x = 4 + i * 2
            y = 4 + i * 2 if start == 0 else 18 - i * 2
            box(d, x, y, x + 1, y + 1, STEEL_DARK if i % 2 else STEEL)
    box(d, 9, 10, 14, 15, INK)
    box(d, 10, 11, 13, 14, GOLD)
    dots(d, INK, (11, 12), (12, 12), (11, 13), (12, 13))


def ball_away(d):
    """逃ゲ腰。本塁の板をよけて、外へ逃げる球。"""
    shape(d, WHITE, (4, 12), (12, 12), (12, 16), (8, 19), (4, 16))
    line(d, 4, 16, 8, 19, STONE_LIGHT)
    line(d, 9, 19, 12, 16, STONE_LIGHT)
    for x, y in ((4, 6), (8, 7), (11, 8), (14, 10)):
        box(d, x, y, x + 1, y, RED)
    ball(d, 14, 12)


def straight_ball(d):
    """棒球。棒のようにまっすぐ来る球。"""
    box(d, 4, 10, 13, 13, BROWN)
    line(d, 4, 10, 13, 10, BROWN_LIGHT)
    line(d, 4, 13, 13, 13, BROWN_DARK)
    ball(d, 10, 7, 10)
    for y in (6, 17):
        line(d, 4, y, 8, y, STONE_DARK)


def empty_ammo_box(d):
    """弾薬欠乏。空になった弾薬箱。"""
    shape(d, OLIVE_DARK, (4, 3), (17, 3), (19, 8), (6, 8))
    line(d, 4, 3, 17, 3, OLIVE_LIGHT)
    shape(d, INK, (4, 9), (19, 9), (19, 14), (4, 14))
    line(d, 4, 9, 4, 13, OLIVE)
    line(d, 19, 9, 19, 13, OLIVE)
    line(d, 6, 11, 17, 11, BROWN_DARK)
    box(d, 4, 14, 19, 19, OLIVE)
    line(d, 4, 14, 19, 14, OLIVE_LIGHT)
    box(d, 7, 16, 12, 17, GOLD)
    dots(d, (196, 104, 60), (13, 16), (13, 17))
    line(d, 6, 18, 15, 15, RED)


def riddled_board(d):
    """乱射。的を外れて穴だらけの板。"""
    box(d, 4, 4, 19, 19, STRAW)
    for y in (9, 14):
        line(d, 4, y, 19, y, STRAW_DARK)
    disc(d, 7, 7, 16, 16, WHITE)
    disc(d, 9, 9, 14, 14, RED)
    for x, y in ((5, 5), (11, 5), (17, 6), (5, 12), (17, 12), (7, 17), (14, 17)):
        box(d, x, y, x + 1, y + 1, INK)
        dots(d, STRAW_LIGHT, (x - 1, y))


def tilted_scale(d):
    """動揺癖。大きく傾いた天秤。"""
    line(d, 11, 5, 11, 17, GOLD_DARK, 2)
    box(d, 7, 18, 16, 19, GOLD)
    line(d, 5, 10, 18, 4, GOLD, 2)
    line(d, 5, 9, 17, 4, GOLD_LIGHT)
    for x, y in ((3, 14), (14, 8)):
        line(d, x + 1, y, x + 2, y - 3, STEEL)
        line(d, x + 5, y, x + 3, y - 3, STEEL)
        shape(d, STEEL_LIGHT, (x, y), (x + 5, y), (x + 4, y + 2), (x + 1, y + 2))
    dots(d, RED, (5, 13), (6, 13), (5, 12), (6, 12))


def keyhole_view(d):
    """視野狭窄。鍵穴からのぞいた景色。"""
    box(d, 4, 4, 19, 19, NIGHT)
    disc(d, 7, 4, 16, 13, BLUE_LIGHT)
    shape(d, GREEN, (10, 11), (13, 11), (16, 19), (7, 19))
    shape(d, BLUE_LIGHT, (10, 9), (13, 9), (14, 13), (9, 13))
    shape(d, GREEN_LIGHT, (9, 13), (12, 11), (14, 13), (14, 14), (9, 14))
    disc(d, 12, 6, 14, 8, GOLD)


def open_codebook(d):
    """暗号漏洩。錠の外れた暗号帳。"""
    box(d, 4, 4, 15, 18, BLUE_DARK)
    line(d, 4, 4, 4, 18, BLUE)
    line(d, 5, 18, 15, 18, CREAM)
    line(d, 5, 17, 15, 17, STONE_LIGHT)
    box(d, 7, 6, 12, 8, CREAM)
    dots(d, INK, (8, 7), (10, 7), (11, 7))
    d.arc([12, 7, 18, 13], 180, 340, fill=STEEL_LIGHT, width=1)
    box(d, 11, 12, 19, 19, INK)
    box(d, 12, 13, 19, 19, GOLD)
    line(d, 12, 13, 18, 13, GOLD_LIGHT)
    box(d, 15, 15, 16, 17, INK)


def hand_mirror(d):
    """慢心。うっとり見る手鏡。"""
    disc(d, 5, 3, 18, 15, RED)
    d.arc([5, 3, 18, 15], 170, 280, fill=RED_LIGHT)
    disc(d, 7, 5, 16, 13, BLUE_LIGHT)
    line(d, 9, 10, 13, 6, WHITE, 2)
    dots(d, WHITE, (14, 11))
    box(d, 11, 15, 12, 19, RED_DARK)
    shape(d, GOLD, (17, 14), (18, 16), (20, 17), (18, 18), (17, 20), (16, 18), (14, 17), (16, 16))
    dots(d, WHITE, (17, 17))


def stacked_bowls(d):
    """大食漢。空の茶わんの山。"""
    for y, color, dark in ((14, BLUE, BLUE_DARK), (9, WHITE, STONE_LIGHT), (4, RED, RED_DARK)):
        shape(d, color, (6, y), (17, y), (16, y + 3), (14, y + 4), (9, y + 4), (7, y + 3))
        line(d, 9, y + 4, 14, y + 4, dark)
        line(d, 6, y, 17, y, STRAW_LIGHT if color != WHITE else STONE_LIGHT)
        line(d, 7, y + 5, 16, y + 5, INK)
    line(d, 13, 3, 19, 8, BROWN)


def rocking_boat(d):
    """船酔イ。大波の上で、大きく傾いた小舟。"""
    line(d, 13, 4, 10, 11, BROWN_DARK)
    shape(d, WHITE, (13, 4), (19, 9), (11, 10))
    shape(d, BROWN_LIGHT, (4, 7), (18, 12), (14, 16), (7, 14))
    line(d, 4, 7, 18, 12, STRAW_LIGHT)
    shape(d, BLUE, (4, 14), (8, 17), (12, 17), (17, 13), (19, 15), (19, 19), (4, 19))
    line(d, 4, 14, 8, 17, WHITE)
    line(d, 12, 17, 17, 13, WHITE)
    line(d, 7, 19, 13, 19, BLUE_LIGHT)
