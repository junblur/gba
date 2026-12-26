"""特殊能力の絵（ability_icons.py）で使う色と、くり返し使う形。座標は24ドット四方の枠の中で、4〜19に収める。"""
WHITE, CREAM = (255, 252, 240), (240, 230, 204)
GOLD, GOLD_DARK, GOLD_LIGHT = (240, 184, 56), (180, 118, 34), (255, 232, 146)
STEEL, STEEL_DARK, STEEL_LIGHT = (150, 160, 168), (92, 100, 112), (214, 222, 226)
OLIVE, OLIVE_DARK, OLIVE_LIGHT = (122, 122, 62), (84, 86, 44), (164, 162, 92)
BROWN, BROWN_DARK, BROWN_LIGHT = (140, 92, 52), (96, 60, 36), (190, 136, 84)
RED, RED_DARK, RED_LIGHT = (204, 56, 46), (150, 34, 38), (240, 122, 98)
STRAW, STRAW_DARK, STRAW_LIGHT = (206, 176, 116), (160, 126, 74), (232, 208, 156)
BLUE, BLUE_DARK, BLUE_LIGHT = (60, 120, 168), (38, 76, 124), (140, 196, 224)
GREEN, GREEN_DARK, GREEN_LIGHT = (88, 142, 66), (56, 98, 54), (150, 192, 96)
PURPLE, PINK, PINK_LIGHT = (107, 63, 143), (226, 128, 150), (250, 196, 204)
ORANGE, STONE, STONE_DARK, STONE_LIGHT = (236, 104, 44), (158, 146, 128), (112, 100, 90), (200, 190, 168)
INK, NIGHT, DUSK = (43, 27, 20), (38, 48, 84), (92, 34, 30)


def line(d, x0, y0, x1, y1, color, width=1):
    d.line([(x0, y0), (x1, y1)], fill=color, width=width)


def box(d, x0, y0, x1, y1, color):
    d.rectangle([x0, y0, x1, y1], fill=color)


def disc(d, x0, y0, x1, y1, color):
    d.ellipse([x0, y0, x1, y1], fill=color)


def shape(d, color, *points):
    d.polygon(points, fill=color)


def dots(d, color, *points):
    d.point(points, fill=color)


def ball(d, x, y, size=6):
    """野球の球。(x, y) は左上。"""
    end = size - 1
    disc(d, x, y, x + end, y + end, WHITE)
    line(d, x + end, y + 2, x + end, y + end - 2, (200, 190, 176))
    dots(d, RED, (x + 1, y + 2), (x + 2, y + 3), (x + end - 1, y + 1))


def bolt(d, x, y, color=GOLD, light=GOLD_LIGHT):
    """稲妻。横6・縦13。"""
    shape(d, color, (x + 3, y), (x + 6, y), (x + 4, y + 4), (x + 6, y + 4), (x + 1, y + 12), (x + 2, y + 7), (x, y + 7))
    line(d, x + 3, y, x + 1, y + 6, light)


def bullet(d, x, y, height=12):
    """立てた弾。横4。"""
    box(d, x, y + 4, x + 3, y + height, GOLD)
    line(d, x, y + 4, x, y + height, GOLD_LIGHT)
    line(d, x + 3, y + 4, x + 3, y + height, GOLD_DARK)
    box(d, x, y + 2, x + 3, y + 4, (196, 104, 60))
    box(d, x + 1, y, x + 2, y + 2, (226, 142, 92))
    line(d, x, y + height - 1, x + 3, y + height - 1, GOLD_DARK)


def bayonet(d, x, top, bottom):
    """立てた銃剣。横2。"""
    box(d, x, top, x + 1, top + 6, STEEL_LIGHT)
    line(d, x + 1, top + 1, x + 1, top + 6, STEEL)
    box(d, x, top + 7, x + 1, bottom, BROWN)
    line(d, x + 1, top + 7, x + 1, bottom, BROWN_DARK)


def helmet(d, x, y):
    """鉄帽。横12・縦7。"""
    disc(d, x + 1, y, x + 10, y + 11, OLIVE)
    d.rectangle([x, y + 7, x + 11, y + 12], fill=(0, 0, 0, 0))
    box(d, x, y + 5, x + 11, y + 6, OLIVE_DARK)
    line(d, x + 3, y + 1, x + 6, y + 1, OLIVE_LIGHT)
    line(d, x + 2, y + 2, x + 2, y + 3, OLIVE_LIGHT)


def boot(d, x, y, color=BROWN, dark=BROWN_DARK, light=BROWN_LIGHT):
    """右を向いた軍靴。横12・縦11。"""
    box(d, x, y, x + 5, y + 8, color)
    shape(d, color, (x + 5, y + 5), (x + 9, y + 5), (x + 11, y + 7), (x + 11, y + 8), (x + 5, y + 8))
    line(d, x, y, x, y + 7, light)
    line(d, x + 6, y + 5, x + 8, y + 5, light)
    box(d, x, y + 9, x + 11, y + 10, dark)
    dots(d, GOLD_LIGHT, (x + 4, y + 2), (x + 4, y + 4))


def target(d, ring, core):
    disc(d, 4, 4, 19, 19, WHITE)
    disc(d, 6, 6, 17, 17, ring)
    disc(d, 8, 8, 15, 15, WHITE)
    disc(d, 10, 10, 13, 13, core)


def bases(d, colors, home):
    """塁。colors は 1塁・2塁・3塁の色。"""
    for (x, y), color in zip(((16, 11), (11, 6), (6, 11), (11, 16)), (*colors, home)):
        shape(d, color, (x, y - 2), (x + 1, y - 2), (x + 3, y), (x + 3, y + 1), (x + 1, y + 3), (x, y + 3), (x - 2, y + 1), (x - 2, y))


def arrow(d, x, y, color, light, is_up):
    """上か下を向いた矢印。横7・縦10。"""
    if is_up:
        shape(d, color, (x + 3, y), (x + 6, y + 4), (x, y + 4))
        box(d, x + 2, y + 4, x + 4, y + 9, color)
        line(d, x + 2, y + 2, x + 2, y + 9, light)
    else:
        shape(d, color, (x + 3, y + 9), (x + 6, y + 5), (x, y + 5))
        box(d, x + 2, y, x + 4, y + 5, color)
        line(d, x + 2, y, x + 2, y + 6, light)


def flame(d, x, y, colors):
    """炎。横8・縦11。colors は外・中・芯。"""
    outer, middle, core = colors
    shape(d, outer, (x + 4, y), (x + 6, y + 4), (x + 7, y + 7), (x + 5, y + 10), (x + 2, y + 10), (x, y + 7), (x + 2, y + 5))
    shape(d, middle, (x + 4, y + 4), (x + 5, y + 7), (x + 4, y + 9), (x + 3, y + 9), (x + 2, y + 7))
    box(d, x + 3, y + 8, x + 4, y + 9, core)


def bugle(d, y, cord):
    shape(d, GOLD, (4, y), (8, y + 2), (8, y + 5), (4, y + 7))
    line(d, 4, y, 4, y + 7, GOLD_LIGHT)
    line(d, 8, y + 3, 18, y + 3, GOLD)
    line(d, 8, y + 4, 18, y + 4, GOLD_DARK)
    d.rectangle([10, y + 5, 16, y + 9], outline=GOLD_DARK)
    line(d, 10, y + 6, 10, y + 8, GOLD)
    line(d, 19, y + 2, 19, y + 5, GOLD_LIGHT)
    line(d, 12, y + 9, 12, y + 11, cord)
    line(d, 14, y + 9, 14, y + 11, cord)
