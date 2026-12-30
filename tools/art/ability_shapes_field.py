"""走塁・送球・天気の能力6つ（一気呵成・二ノ足・照準器・照準狂イ・雨中行軍・風読ミ）の絵。人や動物は描かず、道具や物で表す。"""
from ability_brush import *  # noqa: F403


# ===== 走塁 =====
def rushing_boot(d):
    """一気呵成。炎を引いて駆け抜ける軍靴。"""
    boot(d, 8, 6, RED, RED_DARK, RED_LIGHT)
    for y, x in ((7, 4), (10, 5), (13, 4)):
        line(d, x, y, 7, y, ORANGE)
        line(d, x + 1, y + 1, 7, y + 1, GOLD_LIGHT)
    line(d, 5, 18, 18, 18, GOLD_DARK)


def hesitant_steps(d):
    """二ノ足。白い線の手前で止まった、2つの足あと。"""
    box(d, 4, 4, 19, 19, STRAW)
    box(d, 16, 4, 18, 19, WHITE)
    for x, y in ((5, 11), (10, 5)):
        shape(d, BROWN_DARK, (x + 1, y), (x + 3, y), (x + 4, y + 1), (x + 3, y + 5), (x + 1, y + 5), (x, y + 1))
        box(d, x + 1, y + 7, x + 3, y + 8, BROWN_DARK)
    dots(d, STRAW_DARK, (5, 6), (7, 8), (12, 17), (14, 15), (14, 6))


# ===== 送球 =====
def ring_sight(d):
    """照準器。まんなかに球をとらえた、丸い照準。"""
    d.ellipse([5, 5, 18, 18], outline=STEEL_DARK, width=2)
    for x0, y0, x1, y1 in ((11, 4, 12, 7), (11, 16, 12, 19), (4, 11, 7, 12), (16, 11, 19, 12)):
        box(d, x0, y0, x1, y1, INK)
    ball(d, 9, 9)


def broken_sight(d):
    """照準狂イ。硝子にひびが入り、球が外れた照準。"""
    disc(d, 5, 5, 18, 18, BLUE_LIGHT)
    d.ellipse([5, 5, 18, 18], outline=STEEL_DARK, width=2)
    for x0, y0, x1, y1 in ((9, 7, 11, 10), (11, 10, 8, 13), (11, 10, 14, 9), (8, 13, 9, 16)):
        line(d, x0, y0, x1, y1, INK)
    ball(d, 14, 14, 5)


# ===== 天気 =====
def rain_boot(d):
    """雨中行軍。雨の中、水たまりを踏んで進む軍靴。"""
    boot(d, 4, 7, OLIVE, OLIVE_DARK, OLIVE_LIGHT)
    for x, y in ((13, 4), (18, 5), (17, 11)):
        line(d, x, y, x - 1, y + 3, BLUE_LIGHT)
    box(d, 4, 18, 19, 19, BLUE)
    line(d, 6, 18, 10, 18, BLUE_LIGHT)
    line(d, 15, 18, 18, 18, BLUE_LIGHT)


def windsock(d):
    """風読ミ。風を受けて、横へふくらんだ吹き流し。"""
    box(d, 5, 4, 6, 19, BROWN)
    line(d, 5, 4, 5, 19, BROWN_LIGHT)
    for i, (color, top, bottom) in enumerate(((RED, 5, 12), (WHITE, 6, 12), (RED, 7, 12), (WHITE, 8, 12))):
        box(d, 7 + i * 3, top, 9 + i * 3, bottom, color)
    line(d, 7, 5, 9, 5, RED_LIGHT)
    for x0, y, x1 in ((9, 15, 14), (12, 18, 18)):
        line(d, x0, y, x1, y, BLUE)
