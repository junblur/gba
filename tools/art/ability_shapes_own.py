"""固有の特殊能力と、弱点の絵。人や動物は描かず、道具や物で表す。"""
from ability_brush import *  # noqa: F403


# ===== 固有（主人公） =====
def home_medal(d):
    shape(d, PURPLE, (7, 3), (16, 3), (14, 9), (9, 9))
    line(d, 10, 3, 11, 9, WHITE)
    line(d, 13, 3, 12, 9, WHITE)
    disc(d, 6, 9, 17, 20, GOLD_DARK)
    disc(d, 6, 9, 16, 19, GOLD)
    d.arc([6, 9, 16, 19], 170, 290, fill=GOLD_LIGHT)
    shape(d, WHITE, (8, 15), (11, 12), (12, 12), (15, 15), (15, 16), (8, 16))  # 帰る家
    box(d, 9, 16, 14, 17, WHITE)
    box(d, 11, 15, 12, 17, BROWN_DARK)


def cigarette(d):
    box(d, 8, 15, 18, 17, WHITE)
    line(d, 8, 17, 18, 17, STONE_LIGHT)
    box(d, 15, 15, 19, 17, STRAW_DARK)
    box(d, 6, 15, 8, 17, ORANGE)
    dots(d, GOLD_LIGHT, (6, 15))
    for x, y in ((7, 12), (9, 9), (7, 6), (10, 4)):
        disc(d, x - 1, y - 1, x + 2, y + 2, (196, 170, 220))
        dots(d, WHITE, (x, y - 1))


def blossom(d):
    line(d, 12, 13, 12, 19, GREEN, 2)
    shape(d, GREEN_LIGHT, (13, 17), (17, 14), (18, 17), (14, 19))
    for x, y in ((9, 3), (13, 6), (12, 10), (6, 10), (5, 6)):
        disc(d, x, y, x + 5, y + 5, PINK)
        dots(d, PINK_LIGHT, (x + 1, y + 1), (x + 2, y + 1))
    disc(d, 9, 7, 14, 12, GOLD)
    dots(d, GOLD_LIGHT, (10, 8), (11, 8))


def war_fan(d):
    d.pieslice([2, 5, 21, 26], 205, 335, fill=GOLD)
    d.pieslice([8, 12, 15, 19], 205, 335, fill=BROWN)
    for x0, y0 in ((5, 10), (9, 7), (14, 7), (18, 10)):
        line(d, x0, y0, 12, 17, GOLD_DARK)
    d.arc([3, 6, 20, 24], 208, 332, fill=GOLD_LIGHT)
    box(d, 11, 16, 12, 19, BROWN_DARK)
    dots(d, RED, (11, 18), (12, 18))


def gears(d):
    box(d, 8, 6, 10, 19, STEEL)
    box(d, 4, 11, 15, 13, STEEL)
    for x, y in ((5, 8), (12, 8), (5, 15), (12, 15)):
        box(d, x, y, x + 1, y + 1, STEEL)
    disc(d, 5, 8, 13, 16, STEEL)
    d.arc([5, 8, 13, 16], 180, 280, fill=STEEL_LIGHT)
    disc(d, 7, 10, 11, 14, INK)
    disc(d, 14, 4, 19, 9, GOLD)
    box(d, 16, 6, 17, 7, INK)
    dots(d, GOLD_LIGHT, (15, 5), (16, 4))


def snowy_pine(d):
    box(d, 11, 15, 12, 18, BROWN_DARK)
    for half, y in ((3, 4), (5, 8), (7, 12)):
        shape(d, GREEN_DARK, (11, y - 1), (12, y - 1), (12 + half, y + 4), (11 - half, y + 4))
        shape(d, WHITE, (11, y - 1), (12, y - 1), (12 + half - 2, y + 2), (11 - half + 2, y + 2))
    box(d, 4, 18, 19, 19, WHITE)
    line(d, 6, 19, 19, 19, BLUE_LIGHT)


def nine_shelves(d):
    """九つに仕切った棚。八つは道具で埋まり、最後の一つだけが空いて光る。"""
    box(d, 4, 4, 19, 19, BROWN_LIGHT)
    fills = (RED, STRAW, BLUE_LIGHT, WHITE, ORANGE, GREEN_LIGHT, STEEL_LIGHT, STRAW_LIGHT)
    for i in range(9):
        x, y = 5 + i % 3 * 5, 5 + i // 3 * 5
        box(d, x, y, x + 3, y + 3, BROWN_DARK)
        if i < 8:
            box(d, x, y + 1, x + 2 + i % 2, y + 3, fills[i])
        else:
            box(d, x, y, x + 3, y + 3, GOLD)
            box(d, x + 1, y + 1, x + 2, y + 2, GOLD_LIGHT)


# ===== 固有（隊員） =====
def marching_bugle(d):
    bugle(d, 5, RED)
    shape(d, RED, (10, 13), (16, 13), (16, 18), (13, 16), (10, 18))
    line(d, 10, 13, 16, 13, GOLD_LIGHT)
    dots(d, GOLD, (4, 15), (6, 16), (18, 15), (19, 17))


def dawn_gun(d):
    disc(d, 5, 8, 18, 21, ORANGE)
    disc(d, 7, 10, 16, 19, GOLD)
    box(d, 4, 16, 19, 19, NIGHT)
    shape(d, STEEL_DARK, (4, 14), (15, 5), (18, 8), (8, 17))
    line(d, 4, 14, 15, 5, STEEL_LIGHT)
    line(d, 15, 4, 19, 8, STEEL, 2)
    box(d, 4, 15, 11, 18, STEEL_DARK)


def cold_sweat(d):
    for x, y, size in ((5, 4, 1), (13, 6, 1), (8, 11, 1)):
        shape(d, BLUE, (x + 3, y), (x + 6, y + 5), (x + 5, y + 7), (x + 1, y + 7), (x, y + 5))
        box(d, x + 1, y + 5, x + 2, y + 6, WHITE)
        dots(d, BLUE_LIGHT, (x + 3, y + 2), (x + 2, y + 3))


def ocean_shot(d):
    box(d, 4, 15, 19, 19, BLUE)
    for x in (4, 9, 14):
        shape(d, BLUE, (x, 15), (x + 3, 12), (x + 5, 15))
        dots(d, WHITE, (x + 2, 13), (x + 3, 13), (x + 1, 14))
    line(d, 5, 17, 9, 17, BLUE_LIGHT)
    line(d, 13, 18, 17, 18, BLUE_LIGHT)
    ball(d, 12, 4, 7)
    line(d, 5, 11, 7, 10, ORANGE)
    line(d, 8, 9, 10, 8, ORANGE)


def straw_sandals(d):
    for x, y in ((4, 5), (12, 7)):
        disc(d, x, y, x + 7, y + 12, STRAW)
        d.arc([x, y, x + 7, y + 12], 120, 270, fill=STRAW_LIGHT)
        for row in (3, 9):
            line(d, x + 2, y + row, x + 5, y + row, STRAW_DARK)
        line(d, x + 3, y + 2, x + 1, y + 7, RED)
        line(d, x + 4, y + 2, x + 6, y + 7, RED)


def letter(d):
    box(d, 4, 8, 17, 18, WHITE)
    line(d, 4, 18, 17, 18, STONE_LIGHT)
    line(d, 4, 8, 10, 13, STONE)
    line(d, 17, 8, 11, 13, STONE)
    disc(d, 9, 11, 12, 14, RED)
    line(d, 13, 11, 18, 5, BROWN, 2)
    box(d, 12, 11, 13, 13, INK)
    dots(d, BROWN_LIGHT, (17, 5), (16, 6))


def rear_lantern(d):
    d.arc([8, 2, 15, 9], 180, 360, fill=STEEL_DARK)
    box(d, 8, 6, 15, 8, STEEL_DARK)
    box(d, 7, 8, 16, 16, GOLD_LIGHT)
    disc(d, 9, 9, 14, 15, ORANGE)
    disc(d, 10, 11, 13, 15, GOLD)
    for x in (7, 16):
        line(d, x, 8, x, 16, STEEL_DARK)
    box(d, 6, 17, 17, 18, STEEL_DARK)
    line(d, 8, 6, 14, 6, STEEL)
    dots(d, GOLD, (4, 10), (4, 14), (19, 10), (19, 14))


def propeller(d):
    shape(d, BROWN, (9, 10), (4, 5), (5, 4), (8, 4), (13, 10))
    shape(d, BROWN, (10, 13), (15, 19), (18, 19), (19, 18), (14, 12))
    line(d, 5, 5, 10, 10, BROWN_LIGHT)
    line(d, 13, 14, 16, 18, BROWN_LIGHT)
    dots(d, GOLD, (5, 5), (6, 4), (18, 18), (17, 19))
    disc(d, 8, 8, 15, 15, STEEL)
    disc(d, 10, 10, 13, 13, STEEL_LIGHT)
    d.arc([4, 4, 19, 19], 290, 350, fill=BLUE)
    d.arc([4, 4, 19, 19], 110, 170, fill=BLUE)


def revolver(d):
    box(d, 4, 6, 18, 9, STEEL)
    line(d, 4, 6, 18, 6, STEEL_LIGHT)
    box(d, 10, 6, 14, 11, STEEL_DARK)
    dots(d, STEEL_LIGHT, (11, 8), (13, 8))
    shape(d, BROWN, (14, 10), (18, 10), (19, 18), (15, 18))
    line(d, 15, 11, 16, 17, BROWN_LIGHT)
    d.rectangle([10, 11, 13, 14], outline=STEEL_DARK)
    dots(d, STEEL_LIGHT, (4, 5), (18, 5))


def single_bullet(d):
    d.ellipse([4, 4, 19, 19], outline=RED)
    for x0, y0, x1, y1 in ((4, 11, 6, 11), (17, 11, 19, 11)):
        line(d, x0, y0, x1, y1, RED)
    bullet(d, 10, 4, 14)


# ===== 弱点 =====
def dim_bases(d):
    bases(d, (STONE, STONE, STONE), STONE_LIGHT)
    arrow(d, 9, 7, RED, RED_LIGHT, False)


def hourglass(d):
    shape(d, WHITE, (6, 6), (17, 6), (12, 12), (17, 17), (6, 17), (11, 12))
    shape(d, STRAW, (8, 8), (15, 8), (12, 11), (11, 11))
    shape(d, STRAW, (7, 17), (11, 14), (12, 14), (16, 17))
    line(d, 11, 11, 11, 15, STRAW_DARK)
    box(d, 5, 4, 18, 5, BROWN)
    box(d, 5, 18, 18, 19, BROWN)
    line(d, 5, 4, 18, 4, BROWN_LIGHT)


def wild_pitch(d):
    shape(d, WHITE, (4, 13), (13, 13), (13, 16), (9, 19), (8, 19), (4, 16))  # 本塁
    line(d, 9, 19, 13, 16, STONE_LIGHT)
    ball(d, 13, 5, 7)
    line(d, 5, 5, 9, 9, RED, 2)
    line(d, 9, 5, 5, 9, RED, 2)


def feather_ball(d):
    ball(d, 4, 12, 7)
    shape(d, WHITE, (10, 13), (11, 8), (16, 4), (19, 4), (18, 8), (14, 13))
    line(d, 9, 15, 18, 5, STONE)
    dots(d, BLUE_LIGHT, (13, 12), (15, 11), (16, 9))


def white_cloth(d):
    box(d, 5, 4, 6, 19, BROWN)
    line(d, 6, 4, 6, 19, BROWN_DARK)
    shape(d, WHITE, (7, 5), (11, 6), (15, 5), (18, 6), (17, 9), (18, 12), (15, 13), (11, 14), (7, 13))  # 白い布
    line(d, 11, 7, 11, 13, STONE_LIGHT)
    line(d, 15, 6, 15, 12, STONE_LIGHT)
    for x, y in ((10, 17), (14, 16)):
        line(d, x, y, x + 3, y, BLUE_LIGHT)


def wilted_flower(d):
    d.arc([6, 6, 16, 18], 180, 320, fill=GREEN_DARK)
    line(d, 6, 12, 6, 17, GREEN_DARK, 2)
    shape(d, GREEN, (7, 13), (11, 15), (8, 17))
    disc(d, 12, 10, 18, 15, STONE)
    disc(d, 13, 9, 17, 12, BROWN)
    dots(d, STONE, (13, 18), (17, 18), (18, 18))
    box(d, 4, 18, 10, 19, BROWN_DARK)


def alarm_clock(d):
    disc(d, 5, 4, 10, 8, GOLD)
    disc(d, 13, 4, 18, 8, GOLD)
    disc(d, 5, 6, 18, 19, RED)
    disc(d, 7, 8, 16, 17, WHITE)
    line(d, 11, 10, 11, 13, INK)
    line(d, 11, 13, 14, 13, INK)
    line(d, 6, 19, 7, 18, STEEL_DARK)
    line(d, 17, 19, 16, 18, STEEL_DARK)


def rain_cloud(d):
    disc(d, 4, 7, 11, 13, STEEL_DARK)
    disc(d, 8, 4, 15, 12, STEEL_DARK)
    disc(d, 13, 7, 19, 13, STEEL_DARK)
    line(d, 10, 5, 13, 5, STEEL)
    line(d, 5, 9, 7, 8, STEEL)
    for x, y in ((6, 15), (10, 15), (14, 15), (18, 15), (8, 18), (12, 18), (16, 18)):
        line(d, x, y, x, y + 1, BLUE)


def up_and_down(d):
    arrow(d, 4, 4, RED, RED_LIGHT, True)
    arrow(d, 13, 9, BLUE, BLUE_LIGHT, False)


def fickle_sky(d):
    disc(d, 4, 4, 14, 14, ORANGE)
    disc(d, 6, 6, 12, 12, GOLD)
    disc(d, 7, 11, 13, 17, STEEL)
    disc(d, 11, 9, 17, 17, STEEL)
    disc(d, 14, 12, 19, 17, STEEL)
    box(d, 9, 15, 17, 17, STEEL)
    line(d, 12, 10, 14, 10, STEEL_LIGHT)
    line(d, 9, 19, 10, 19, BLUE)
    line(d, 14, 19, 15, 19, BLUE)


def ball_and_chain(d):
    disc(d, 4, 8, 14, 18, STEEL_DARK)
    d.arc([5, 9, 13, 17], 180, 280, fill=STEEL_LIGHT)
    for x, y in ((12, 7), (14, 5), (17, 7), (17, 11), (17, 15)):
        d.rectangle([x, y, x + 2, y + 2], outline=STEEL)


def dropped_ball(d):
    disc(d, 4, 11, 13, 19, BROWN)
    for x, y in ((5, 8), (8, 7), (11, 8)):
        box(d, x, y, x + 1, 14, BROWN)
        line(d, x, y, x, y + 4, BROWN_LIGHT)
    disc(d, 7, 13, 11, 17, BROWN_DARK)
    ball(d, 14, 13)
    box(d, 15, 4, 17, 10, RED)
    line(d, 15, 4, 15, 9, RED_LIGHT)
    shape(d, RED, (14, 8), (18, 8), (16, 11))


def pierced_helmet(d):
    helmet(d, 6, 8)
    for x, y in ((9, 10), (13, 9)):
        box(d, x, y, x + 1, y + 1, INK)
        dots(d, STEEL_LIGHT, (x - 1, y - 1))
    line(d, 7, 16, 16, 16, BROWN)
    for x, y in ((4, 5), (11, 4), (18, 6)):
        line(d, x, y, x + 1, y + 1, ORANGE)


def cracked_cup(d):
    box(d, 5, 6, 15, 16, WHITE)
    box(d, 13, 6, 15, 16, STONE_LIGHT)
    box(d, 7, 17, 13, 18, STONE_LIGHT)
    d.rectangle([15, 8, 18, 13], outline=WHITE)
    line(d, 5, 9, 15, 9, BLUE)
    for x, y in ((9, 6), (10, 7), (9, 8), (8, 10), (9, 11), (10, 12), (9, 14)):
        box(d, x, y, x + 1, y, INK)


def odd_or_even(d):
    """伏せた壺と、丁（偶数）の目のサイコロ。"""
    shape(d, BROWN, (6, 5), (13, 5), (15, 13), (4, 13))
    line(d, 7, 6, 6, 12, BROWN_LIGHT)
    line(d, 13, 6, 14, 12, BROWN_DARK)
    line(d, 5, 9, 14, 9, BROWN_DARK)
    box(d, 10, 11, 18, 19, WHITE)
    box(d, 18, 12, 18, 19, STONE_LIGHT)
    for x, y in ((12, 13), (15, 13), (12, 16), (15, 16)):
        box(d, x, y, x + 1, y + 1, INK)


def heaven_and_earth(d):
    """天の1と、地の6。"""
    box(d, 4, 4, 12, 12, WHITE)
    box(d, 12, 5, 12, 12, STONE_LIGHT)
    disc(d, 6, 6, 10, 10, RED)
    box(d, 10, 11, 19, 19, WHITE)
    box(d, 19, 12, 19, 19, STONE_LIGHT)
    for x in (12, 16):
        for y in (12, 15, 18):
            box(d, x, y, x + 1, y, INK)


def fox_fire(d):
    """宙に浮く青い火が3つ。"""
    blues = (BLUE, BLUE_LIGHT, WHITE)
    for x, y, r in ((11, 13, 5), (5, 9, 2), (17, 7, 2)):
        shape(d, blues[0], (x - r, y), (x, y - r * 2 + 1), (x + r, y))
        disc(d, x - r, y - r, x + r, y + r, blues[0])
        shape(d, blues[1], (x - r + 2, y), (x, y - r + 1), (x + r - 2, y))
        disc(d, x - r + 1, y - r + 3, x + r - 1, y + r - 1, blues[1])
    disc(d, 9, 13, 13, 17, blues[2])


def fox_mask(d):
    """狐の面。"""
    shape(d, WHITE, (5, 4), (9, 8), (14, 8), (18, 4), (18, 11), (14, 17), (11, 19), (9, 17), (5, 11))
    line(d, 6, 6, 7, 8, RED)
    line(d, 17, 6, 16, 8, RED)
    line(d, 7, 11, 9, 12, INK)
    line(d, 16, 11, 14, 12, INK)
    line(d, 11, 9, 12, 10, RED)
    box(d, 11, 16, 12, 17, INK)
    line(d, 7, 14, 8, 14, RED)
    line(d, 15, 14, 16, 14, RED)


def wolf_blood(d):
    """青黒い血の入った小びん。後ろに琥珀色の月。"""
    disc(d, 4, 4, 19, 19, GOLD_DARK)
    disc(d, 5, 5, 18, 18, GOLD)
    box(d, 10, 3, 13, 6, BROWN_LIGHT)
    box(d, 9, 7, 14, 19, STEEL_LIGHT)
    box(d, 10, 10, 13, 18, BLUE_DARK)
    line(d, 10, 10, 13, 10, BLUE)
    line(d, 10, 12, 10, 16, BLUE_LIGHT)


def clawed_ball(d):
    """爪の跡が3本残った球。"""
    disc(d, 4, 4, 19, 19, CREAM)
    d.arc([5, 5, 18, 18], 40, 130, fill=STONE_LIGHT)
    for x in (7, 11, 15):
        line(d, x + 2, 6, x - 1, 17, INK, 2)


def tag_and_gear(d):
    """歯車の前に下げた、爪の跡のある認識票。"""
    for x, y in ((11, 4), (11, 18), (4, 11), (18, 11), (6, 6), (16, 6), (6, 16), (16, 16)):
        box(d, x - 1, y - 1, x + 2, y + 2, GOLD_DARK)
    disc(d, 5, 5, 18, 18, GOLD_DARK)
    disc(d, 6, 6, 17, 17, GOLD)
    line(d, 9, 3, 11, 7, STEEL_DARK)
    line(d, 14, 3, 12, 7, STEEL_DARK)
    box(d, 8, 7, 15, 18, STEEL_LIGHT)
    box(d, 11, 8, 12, 9, INK)
    for x in (9, 12):
        line(d, x + 2, 11, x, 17, BLUE_DARK)


def ship_wheel(d):
    """右へ切った舵輪。輪の外に、握りが8本出ている。"""
    for x0, y0, x1, y1 in ((11, 3, 12, 20), (3, 11, 20, 12)):
        box(d, x0, y0, x1, y1, BROWN)
    line(d, 5, 5, 18, 18, BROWN)
    line(d, 5, 18, 18, 5, BROWN)
    d.ellipse([6, 6, 17, 17], outline=BROWN_LIGHT, width=2)
    disc(d, 10, 10, 13, 13, GOLD)
    dots(d, GOLD_LIGHT, (11, 11))
    dots(d, RED, (18, 5), (17, 5), (18, 6), (17, 6))     # 目印の握り


MIST, MIST_LIGHT = (142, 88, 196), (188, 140, 232)
OLD_LEATHER = [(48, 38, 56), (74, 62, 78), (112, 98, 104)]


def _ball(d, center, radius, tones):
    """影・ふつう・光の3色の球。tones は、x から3色を選ぶ。"""
    for y in range(24):
        for x in range(24):
            dx, dy = x - center, y - center
            if dx * dx + dy * dy <= radius * radius:
                d.point((x, y), fill=tones(x)[2 if dy - dx * 0.2 < -2 else 1 if dy < 3 else 0])


def unreachable_ball(d):
    """左右から来る矢が、球の手前で止まる。"""
    d.arc([3, 3, 20, 20], 30, 150, fill=MIST_LIGHT)
    d.arc([3, 3, 20, 20], 210, 330, fill=MIST_LIGHT)
    _ball(d, 11.5, 4.6, lambda x: [(112, 98, 104), (150, 136, 128), (188, 174, 152)])
    dots(d, RED, *((x, 12 if 9 < x < 14 else 11) for x in range(8, 16)))
    for tip, step, color in ((4, -1, BLUE_LIGHT), (19, 1, PINK)):
        dots(d, color, (tip, 11), (tip, 12), (tip + step, 10), (tip + step, 11), (tip + step, 12), (tip + step, 13))


def two_faced_ball(d):
    """左は白い球、右は黒ずんで目の開いた球。真ん中で分かれる。"""
    _ball(d, 11.5, 8.2, lambda x: [(206, 196, 190), (232, 226, 214), (255, 252, 240)] if x < 12 else OLD_LEATHER)
    dots(d, RED, (9, 5), (8, 6), (8, 7), (7, 8), (7, 9), (7, 10), (7, 11), (7, 12), (7, 13), (7, 14), (8, 15), (8, 16), (9, 17))  # 縫い目は1本だけ。十字に見せない
    dots(d, RED, (13, 11), (14, 10), (15, 10), (16, 10), (17, 11), (14, 13), (15, 13), (16, 13), (13, 12), (17, 12))
    dots(d, ORANGE, (14, 11), (14, 12), (16, 11), (16, 12))
    dots(d, INK, (15, 11), (15, 12))
    dots(d, MIST_LIGHT, *((12, y) for y in range(3, 21) if y % 4 < 3))
    dots(d, MIST, *((12, y) for y in range(3, 21) if y % 4 == 3))


def fang_in_void(d):
    """暗い渦の上下から閉じる、大きな牙。"""
    disc(d, 4, 4, 19, 19, PURPLE)
    disc(d, 7, 7, 16, 16, INK)
    for x in (5, 10, 15):
        shape(d, WHITE, (x, 4), (x + 4, 4), (x + 2, 11))
        shape(d, CREAM, (x - 1, 19), (x + 3, 19), (x + 1, 13))
    dots(d, BLUE_LIGHT, (12, 12), (15, 11), (8, 12))


def dripping_needle(d):
    """曲がった毒針と、先から落ちるしずく。"""
    disc(d, 4, 13, 10, 19, GOLD_DARK)
    disc(d, 4, 13, 9, 18, GOLD)
    dots(d, GOLD_LIGHT, (6, 14), (5, 15))
    shape(d, GOLD, (5, 13), (6, 8), (10, 4), (15, 5), (16, 11), (14, 7), (11, 6), (9, 9), (9, 14))
    line(d, 6, 11, 9, 5, GOLD_LIGHT)
    shape(d, PURPLE, (16, 13), (18, 17), (17, 19), (15, 19), (14, 17))
    dots(d, WHITE, (15, 17))
