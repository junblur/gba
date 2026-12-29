"""任務と試合でもらえる特殊能力（丙・乙・甲・特）の絵。人や動物は描かず、道具や物で表す。"""
from ability_brush import *  # noqa: F403


# まだ絵のない能力に使う、仮の絵（封をした命令書）
def sealed_order(d):
    box(d, 5, 6, 18, 17, CREAM)
    line(d, 5, 6, 11, 12, STONE_LIGHT)
    line(d, 18, 6, 12, 12, STONE_LIGHT)
    box(d, 10, 11, 13, 14, BROWN)


# ===== 丙 =====
def lit_bases(d):
    bases(d, (GOLD, GOLD, GOLD), WHITE)


def shield(d):
    shape(d, STEEL, (5, 4), (18, 4), (18, 12), (12, 19), (11, 19), (5, 12))
    line(d, 5, 4, 18, 4, STEEL_LIGHT)
    line(d, 5, 4, 5, 12, STEEL_LIGHT)
    shape(d, STEEL_DARK, (12, 5), (18, 5), (18, 12), (12, 18))
    for x, y in ((7, 7), (15, 7), (7, 12), (15, 12)):
        box(d, x, y, x + 1, y + 1, GOLD_LIGHT)


def bat_and_ball(d):
    line(d, 6, 18, 16, 7, BROWN, 3)
    line(d, 11, 12, 17, 6, STRAW, 4)
    line(d, 10, 11, 15, 5, STRAW_LIGHT)
    box(d, 4, 17, 6, 19, BROWN_DARK)
    ball(d, 5, 5)


def binoculars(d):
    for x in (4, 13):
        box(d, x + 1, 5, x + 4, 11, OLIVE)
        box(d, x, 11, x + 6, 17, OLIVE_DARK)
        line(d, x + 1, 5, x + 1, 11, OLIVE_LIGHT)
        disc(d, x + 1, 13, x + 5, 18, BLUE_LIGHT)
        dots(d, WHITE, (x + 2, 14), (x + 3, 14))
    box(d, 10, 9, 13, 11, STEEL_DARK)


def rifle(d):
    line(d, 9, 13, 15, 7, STEEL_DARK, 2)
    line(d, 15, 7, 19, 3, STEEL_LIGHT, 2)
    shape(d, BROWN, (4, 17), (9, 11), (13, 11), (8, 16), (6, 19), (4, 19))
    line(d, 4, 17, 9, 12, BROWN_LIGHT)
    dots(d, GOLD, (14, 8), (15, 8), (11, 13), (11, 14))


def gunnery_book(d):
    box(d, 4, 6, 19, 18, BLUE_DARK)
    box(d, 5, 5, 11, 16, CREAM)
    box(d, 12, 5, 18, 16, WHITE)
    line(d, 11, 5, 11, 17, STONE)
    for y in (8, 10, 12):
        line(d, 6, y, 9, y, STONE_DARK)
    box(d, 14, 9, 16, 14, GOLD)
    line(d, 14, 9, 14, 14, GOLD_DARK)
    shape(d, RED, (15, 6), (16, 8), (14, 8))


def sandbags(d):
    for x, y in ((4, 15), (12, 15), (8, 10), (8, 5)):
        box(d, x + 1, y, x + 6, y + 4, STRAW)
        box(d, x, y + 1, x + 7, y + 3, STRAW)
        line(d, x + 1, y, x + 5, y, STRAW_LIGHT)
        line(d, x + 1, y + 4, x + 6, y + 4, STRAW_DARK)
        line(d, x + 3, y + 1, x + 3, y + 3, STRAW_DARK)


def boot_in_mud(d):
    boot(d, 6, 4)
    shape(d, BROWN_DARK, (4, 16), (8, 13), (13, 15), (19, 14), (19, 19), (4, 19))
    line(d, 5, 16, 8, 14, BROWN)
    line(d, 13, 16, 17, 15, BROWN)


def bandage(d):
    box(d, 4, 14, 18, 18, CREAM)
    line(d, 4, 18, 18, 18, STONE_LIGHT)
    disc(d, 4, 5, 15, 17, WHITE)
    disc(d, 6, 7, 13, 15, STONE_LIGHT)
    disc(d, 7, 8, 12, 14, CREAM)
    disc(d, 8, 9, 11, 13, STONE)
    shape(d, GREEN, (14, 5), (19, 4), (18, 9), (15, 10))
    line(d, 15, 9, 18, 5, GREEN_LIGHT)


def reveille(d):
    bugle(d, 7, RED)


def trench(d):
    shape(d, BROWN, (4, 14), (8, 11), (13, 13), (19, 11), (19, 19), (4, 19))
    line(d, 5, 13, 8, 12, BROWN_LIGHT)
    shape(d, BROWN_DARK, (7, 19), (9, 15), (16, 15), (18, 19))
    line(d, 13, 4, 13, 12, STRAW, 2)
    line(d, 10, 4, 15, 4, STRAW_DARK, 2)
    shape(d, STEEL, (10, 10), (16, 10), (16, 14), (13, 17), (10, 14))
    line(d, 10, 10, 10, 14, STEEL_LIGHT)


# ===== 乙 =====
def river_sword(d):
    box(d, 11, 4, 12, 12, STEEL_LIGHT)
    line(d, 12, 4, 12, 12, STEEL)
    box(d, 8, 5, 15, 6, GOLD)
    box(d, 11, 3, 12, 4, RED)
    box(d, 4, 13, 19, 19, BLUE)
    for x, y in ((4, 13), (10, 13), (16, 13), (7, 16), (13, 16)):
        line(d, x, y, x + 3, y, BLUE_LIGHT)
        dots(d, WHITE, (x + 1, y))


def drum(d):
    disc(d, 4, 4, 19, 19, BROWN)
    d.arc([4, 4, 19, 19], 170, 290, fill=BROWN_LIGHT)
    disc(d, 7, 7, 16, 16, CREAM)
    for x, y in ((11, 5), (5, 11), (18, 11), (6, 7), (16, 7), (6, 16), (16, 16)):
        box(d, x, y, x, y + 1, GOLD_LIGHT)
    for x0, x1 in ((4, 8), (18, 14)):
        line(d, x0, 19, x1, 12, STRAW, 2)
        dots(d, WHITE, (x1, 12))


def sprout(d):
    shape(d, STONE, (4, 15), (7, 12), (17, 12), (19, 15), (19, 19), (4, 19))
    line(d, 5, 14, 8, 12, STONE_LIGHT)
    shape(d, STONE_DARK, (10, 12), (13, 12), (12, 15), (14, 18), (11, 18), (10, 15))
    line(d, 11, 7, 11, 14, GREEN, 2)
    shape(d, GREEN, (11, 9), (5, 8), (4, 4), (9, 5))
    shape(d, GREEN_LIGHT, (12, 8), (14, 4), (19, 4), (17, 8))


def base_dash(d):
    shape(d, WHITE, (10, 14), (17, 14), (19, 18), (12, 18))
    line(d, 12, 18, 18, 18, STONE_LIGHT)
    for y, x in ((9, 4), (12, 6), (15, 4)):
        line(d, x, y, x + 3, y, BLUE)
    bolt(d, 11, 4)


def night_raid(d):
    disc(d, 5, 4, 11, 10, GOLD_LIGHT)
    dots(d, GOLD, (9, 7), (8, 8))
    box(d, 4, 18, 19, 20, OLIVE_DARK)
    helmet(d, 4, 12)
    bayonet(d, 16, 4, 17)


def covering_fire(d):
    for x in (4, 10, 16):
        bullet(d, x, 6 if x == 10 else 7, 12)


def ambush(d):
    bayonet(d, 14, 4, 14)
    helmet(d, 5, 8)
    for x in range(4, 20, 3):
        shape(d, GREEN, (x, 19), (x + 1, 12), (x + 2, 19))
        line(d, x + 1, 13, x + 1, 17, GREEN_LIGHT)
    box(d, 4, 17, 19, 19, GREEN_DARK)


def rice_bale(d):
    disc(d, 4, 6, 9, 17, STRAW_DARK)
    box(d, 7, 6, 17, 17, STRAW)
    disc(d, 14, 6, 19, 17, STRAW)
    line(d, 7, 6, 16, 6, STRAW_LIGHT)
    line(d, 7, 8, 16, 8, STRAW_LIGHT)
    for x in (9, 13):
        line(d, x, 6, x, 17, BROWN, 2)
    disc(d, 5, 9, 8, 14, STRAW_LIGHT)


def charm(d):
    shape(d, RED, (8, 8), (15, 8), (17, 11), (17, 19), (6, 19), (6, 11))
    line(d, 6, 11, 6, 19, RED_LIGHT)
    box(d, 10, 11, 13, 17, CREAM)
    line(d, 11, 12, 11, 16, STONE_DARK)
    line(d, 7, 8, 16, 8, GOLD)
    d.arc([8, 3, 15, 10], 180, 360, fill=WHITE)
    dots(d, GOLD_LIGHT, (8, 13), (15, 15), (8, 17))


def iron_club(d):
    line(d, 5, 18, 9, 14, BROWN, 2)
    shape(d, STEEL_DARK, (8, 12), (15, 4), (19, 8), (12, 16))
    line(d, 8, 12, 15, 4, STEEL)
    for x, y in ((11, 11), (13, 8), (16, 6), (14, 11), (16, 9)):
        dots(d, STEEL_LIGHT, (x, y))
    box(d, 4, 18, 5, 19, GOLD)


def anvil(d):
    box(d, 6, 10, 18, 13, STEEL)
    shape(d, STEEL, (4, 10), (7, 10), (7, 13))
    line(d, 4, 10, 18, 10, STEEL_LIGHT)
    box(d, 9, 13, 15, 16, STEEL_DARK)
    box(d, 7, 16, 17, 18, STEEL)
    line(d, 7, 18, 17, 18, STEEL_DARK)
    line(d, 9, 8, 16, 5, BROWN, 2)
    box(d, 7, 5, 10, 9, STEEL_DARK)
    dots(d, GOLD, (5, 8), (4, 6), (12, 9))


def scope(d):
    disc(d, 4, 4, 19, 19, STEEL_DARK)
    disc(d, 6, 6, 17, 17, (196, 224, 216))
    d.arc([6, 6, 17, 17], 180, 270, fill=WHITE)
    line(d, 12, 6, 12, 17, INK)
    line(d, 6, 12, 17, 12, INK)
    box(d, 11, 11, 13, 13, RED)
    dots(d, RED_LIGHT, (12, 12))


def barrage(d):
    for x, y in ((15, 4), (9, 5), (17, 10), (11, 11), (5, 11), (13, 17), (7, 17)):
        disc(d, x, y, x + 2, y + 2, GOLD)
        dots(d, WHITE, (x, y))
        dots(d, ORANGE, (x - 1, y + 3))


# ===== 甲 =====
def crossed_swords(d):
    for flip in (lambda x: x, lambda x: 23 - x):
        line(d, flip(5), 4, flip(15), 14, STEEL_LIGHT)
        line(d, flip(6), 4, flip(16), 14, STEEL)
        dots(d, WHITE, (flip(4), 4))
        line(d, flip(13), 17, flip(18), 12, GOLD)
        line(d, flip(16), 16, flip(19), 19, BROWN_DARK)
        line(d, flip(17), 16, flip(19), 18, RED)


def cannon(d):
    shape(d, STEEL_DARK, (7, 12), (17, 4), (20, 7), (11, 16))
    line(d, 7, 12, 17, 4, STEEL_LIGHT)
    line(d, 8, 13, 18, 5, STEEL)
    line(d, 17, 4, 20, 7, INK)
    disc(d, 5, 10, 14, 19, BROWN)
    line(d, 9, 11, 9, 18, BROWN_DARK)
    line(d, 6, 14, 13, 14, BROWN_DARK)
    d.arc([5, 10, 14, 19], 180, 280, fill=BROWN_LIGHT)
    box(d, 8, 13, 10, 15, GOLD)
    dots(d, GOLD_LIGHT, (8, 13))


def arrow_target(d):
    target(d, RED, RED)
    line(d, 12, 11, 18, 5, BROWN_DARK, 2)
    shape(d, GOLD, (16, 5), (19, 3), (19, 6), (18, 8))


def swift_boot(d):
    boot(d, 8, 7)
    for y, x in ((5, 4), (9, 3), (13, 4)):
        line(d, x, y, x + 3, y, BLUE)
    shape(d, WHITE, (8, 9), (3, 6), (4, 10), (8, 12))
    line(d, 5, 8, 8, 10, STONE_LIGHT)


def juggling(d):
    ball(d, 4, 7, 5)
    ball(d, 10, 3, 5)
    ball(d, 16, 7, 5)
    disc(d, 7, 12, 16, 19, BROWN)
    for x in (8, 10, 12):
        box(d, x, 10, x + 1, 15, BROWN)
        dots(d, BROWN_LIGHT, (x, 10), (x, 11))
    disc(d, 9, 14, 13, 18, BROWN_DARK)
    box(d, 15, 13, 17, 15, BROWN)


def war_map(d):
    box(d, 5, 6, 18, 17, STRAW_LIGHT)
    box(d, 4, 4, 5, 19, BROWN)
    box(d, 18, 4, 19, 19, BROWN)
    shape(d, GREEN_LIGHT, (6, 6), (12, 6), (10, 10), (6, 11))
    shape(d, BLUE_LIGHT, (13, 17), (15, 12), (17, 11), (17, 17))
    for x, y in ((8, 15), (10, 14), (12, 12), (14, 10)):
        dots(d, RED, (x, y), (x + 1, y))
    line(d, 15, 6, 15, 9, INK)
    box(d, 14, 5, 16, 7, RED)


def dice(d):
    box(d, 9, 4, 18, 13, WHITE)
    box(d, 17, 5, 18, 13, STONE_LIGHT)
    for x, y in ((11, 6), (15, 6), (11, 10), (15, 10)):
        box(d, x, y, x + 1, y + 1, INK)
    box(d, 4, 11, 12, 19, WHITE)
    line(d, 4, 19, 12, 19, STONE_LIGHT)
    line(d, 12, 11, 12, 19, STONE)
    box(d, 7, 14, 9, 16, RED)


def war_helmet(d):
    shape(d, GOLD, (4, 4), (6, 4), (9, 9), (14, 9), (17, 4), (19, 4), (17, 10), (14, 12), (9, 12), (6, 10))
    line(d, 5, 5, 8, 10, GOLD_LIGHT)
    disc(d, 6, 9, 17, 19, NIGHT)
    d.rectangle([4, 16, 19, 20], fill=(0, 0, 0, 0))
    box(d, 6, 14, 17, 15, GOLD)
    shape(d, RED, (5, 16), (18, 16), (19, 19), (4, 19))
    line(d, 5, 17, 18, 17, RED_DARK)
    box(d, 10, 11, 13, 13, GOLD_LIGHT)


def storm(d):
    bolt(d, 5, 8)
    bolt(d, 12, 8)
    disc(d, 4, 5, 10, 11, STEEL_DARK)
    disc(d, 8, 3, 15, 10, STEEL)
    disc(d, 13, 5, 19, 11, STEEL_DARK)
    line(d, 10, 4, 12, 4, STEEL_LIGHT)


def heart(d):
    disc(d, 4, 5, 12, 12, RED)
    disc(d, 11, 5, 19, 12, RED)
    shape(d, RED, (4, 10), (19, 10), (12, 19), (11, 19))
    line(d, 6, 7, 7, 6, RED_LIGHT)
    line(d, 5, 8, 5, 10, RED_LIGHT)
    line(d, 9, 15, 15, 9, STRAW_LIGHT, 3)
    dots(d, STRAW_DARK, (11, 12), (13, 12), (12, 11), (12, 13))


def iron_ball(d):
    shape(d, ORANGE, (4, 4), (11, 6), (7, 12))
    shape(d, GOLD, (5, 5), (12, 8), (9, 12))
    line(d, 4, 10, 7, 13, ORANGE)
    disc(d, 7, 7, 19, 19, STEEL_DARK)
    d.arc([8, 8, 18, 18], 180, 280, fill=STEEL_LIGHT)
    box(d, 10, 10, 11, 11, WHITE)


def daruma(d):
    disc(d, 4, 4, 19, 19, RED)
    line(d, 6, 6, 5, 9, RED_LIGHT)
    disc(d, 7, 6, 16, 13, CREAM)
    line(d, 8, 8, 10, 8, INK)
    line(d, 13, 8, 15, 8, INK)
    box(d, 9, 9, 10, 10, INK)
    box(d, 13, 9, 14, 10, INK)
    line(d, 10, 12, 13, 12, INK)
    line(d, 9, 15, 9, 17, GOLD)
    line(d, 14, 15, 14, 17, GOLD)


def last_candle(d):
    flame(d, 8, 3, (ORANGE, GOLD, WHITE))
    box(d, 8, 13, 15, 16, WHITE)
    line(d, 15, 13, 15, 16, STONE_LIGHT)
    line(d, 9, 13, 9, 15, CREAM)
    box(d, 5, 17, 18, 18, GOLD)
    line(d, 7, 19, 16, 19, GOLD_DARK)


def canteen(d):
    box(d, 9, 4, 13, 6, STEEL)
    disc(d, 5, 6, 17, 19, OLIVE)
    d.arc([6, 7, 16, 18], 170, 270, fill=OLIVE_LIGHT)
    line(d, 7, 12, 15, 12, BROWN, 2)
    line(d, 11, 7, 11, 18, BROWN)
    shape(d, BLUE, (18, 10), (19, 13), (19, 15), (17, 15), (17, 13))
    dots(d, WHITE, (17, 13))


def ghost_fire(d):
    flame(d, 8, 4, (BLUE, BLUE_LIGHT, WHITE))
    for x, y in ((4, 11), (16, 9)):
        shape(d, BLUE, (x + 1, y), (x + 3, y + 4), (x + 2, y + 6), (x, y + 6), (x, y + 3))
        dots(d, BLUE_LIGHT, (x + 1, y + 4), (x + 1, y + 5))
    line(d, 8, 18, 15, 18, BLUE_DARK)


def castle(d):
    box(d, 5, 9, 18, 19, STONE)
    for x in (5, 10, 16):
        box(d, x, 5, x + (3 if x == 10 else 2), 9, STONE)
        line(d, x, 5, x + 2, 5, STONE_LIGHT)
    line(d, 5, 5, 5, 19, STONE_LIGHT)
    for x, y in ((7, 11), (14, 11), (6, 15), (15, 15)):
        line(d, x, y, x + 2, y, STONE_DARK)
    box(d, 10, 14, 13, 19, BROWN_DARK)
    line(d, 11, 13, 12, 13, BROWN_DARK)
    line(d, 11, 14, 11, 19, BROWN)


def worn_sword(d):
    line(d, 7, 14, 18, 3, STEEL_LIGHT, 2)
    line(d, 8, 14, 18, 4, STEEL)
    dots(d, INK, (12, 8), (15, 5))
    line(d, 6, 11, 10, 15, GOLD, 2)
    line(d, 4, 17, 7, 14, RED, 2)
    box(d, 11, 16, 19, 19, STONE)  # 砥石
    line(d, 11, 16, 19, 16, STONE_LIGHT)


# ===== 特 =====
def armor_sleeve(d):
    for i, y in enumerate((4, 8, 12, 16)):
        box(d, 5, y, 18, y + 3, RED if i % 2 == 0 else GOLD)
        line(d, 5, y, 18, y, RED_LIGHT if i % 2 == 0 else GOLD_LIGHT)
        for x in range(7, 18, 3):
            line(d, x, y + 1, x, y + 3, RED_DARK if i % 2 == 0 else GOLD_DARK)


def blast(d):
    shape(d, ORANGE, (12, 3), (14, 8), (19, 5), (16, 10), (20, 13), (15, 13), (16, 17), (8, 17), (9, 13), (4, 13), (8, 10), (4, 5), (10, 8))
    shape(d, GOLD, (12, 6), (13, 10), (16, 8), (14, 12), (16, 14), (8, 14), (10, 12), (8, 8), (11, 10))
    box(d, 11, 10, 13, 13, WHITE)
    box(d, 4, 17, 19, 20, BLUE)
    for x in (4, 9, 14):
        line(d, x, 17, x + 2, 17, WHITE)


def whirlwind(d):
    for i, (x0, x1, y) in enumerate(((4, 19, 4), (6, 18, 7), (7, 16, 10), (9, 15, 13), (10, 13, 16))):
        box(d, x0, y, x1, y + 1, STEEL_LIGHT if i % 2 == 0 else BLUE_LIGHT)
        line(d, x0 + 2, y + 1, x1, y + 1, STEEL)
    dots(d, WHITE, (11, 19), (12, 19))
    bolt(d, 13, 7)


def caught_ball(d):
    for x in (7, 10, 13):
        box(d, x, 5, x + 1, 12, BROWN)
        line(d, x, 5, x, 9, BROWN_LIGHT)
    disc(d, 5, 7, 17, 19, BROWN)
    d.arc([5, 7, 17, 19], 150, 220, fill=BROWN_LIGHT)
    box(d, 17, 9, 18, 14, BROWN)
    disc(d, 7, 9, 15, 17, BROWN_DARK)
    ball(d, 8, 10, 7)
    for x, y in ((4, 4), (18, 5), (19, 18), (4, 19)):
        dots(d, GOLD_LIGHT, (x, y))


def iron_gate(d):
    box(d, 5, 7, 18, 19, GOLD_DARK)
    box(d, 5, 8, 11, 19, GOLD)
    box(d, 13, 8, 18, 19, GOLD)
    shape(d, STEEL_DARK, (6, 4), (17, 4), (19, 7), (4, 7))
    line(d, 6, 4, 17, 4, STEEL_LIGHT)
    for y in (10, 14, 18):
        for x in (6, 9, 14, 17):
            dots(d, WHITE, (x, y))
    box(d, 10, 13, 14, 15, STEEL)


def full_charge(d):
    disc(d, 6, 9, 17, 20, ORANGE)
    disc(d, 8, 11, 15, 18, GOLD)
    for x, top in ((4, 8), (8, 5), (12, 4), (16, 7)):
        bayonet(d, x, top, 19)
