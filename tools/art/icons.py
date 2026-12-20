# 練習カードの小さな絵（16x16）。メニューid（batting / defense / pitching）と同じ名前で返す。
from PIL import Image, ImageDraw
from px import C

OUT = C("#1a1420")
WOOD = C("#e8b468"); WOOD_D = C("#b88040")
LEATHER = C("#b8743c"); LEATHER_D = C("#82501f")
WHITE = C("#ffffff"); GREY = C("#c8c8d0"); RED = C("#e83a3a"); AIR = C("#8cc8ff")


def _new():
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)


def _ball(d, cx, cy, r):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=OUT)
    d.ellipse([cx - r + 1, cy - r + 1, cx + r - 1, cy + r - 1], fill=WHITE)
    d.point((cx - r + 2, cy + r - 2), fill=GREY); d.point((cx - r + 3, cy + r - 2), fill=GREY); d.point((cx + r - 2, cy + r - 3), fill=GREY)
    d.point((cx - 1, cy - r + 1), fill=RED); d.point((cx - 1, cy + r - 1), fill=RED)


def batting():
    im, d = _new()
    d.line([(4, 12), (12, 4)], fill=OUT, width=5)          # バット（ふち）
    d.line([(4, 12), (12, 4)], fill=WOOD, width=3)
    d.line([(5, 13), (13, 5)], fill=WOOD_D, width=1)
    d.rectangle([2, 12, 3, 13], fill=OUT)                   # グリップの端
    _ball(d, 4, 4, 3)
    return im


def defense():
    im, d = _new()
    d.ellipse([3, 6, 13, 15], fill=OUT); d.ellipse([4, 7, 12, 14], fill=LEATHER)
    for x in (3, 6, 9, 12):                                   # 指
        d.rectangle([x, 1 + (x % 2), x + 2, 8], fill=OUT); d.rectangle([x + 1, 2 + (x % 2), x + 1, 8], fill=LEATHER)
    d.rectangle([4, 11, 12, 14], fill=LEATHER_D)
    d.ellipse([6, 8, 10, 12], fill=WHITE)                   # ミットの中の球
    d.point((8, 8), fill=RED); d.point((8, 12), fill=RED)
    return im


def pitching():
    im, d = _new()
    _ball(d, 10, 8, 5)
    for (y, x0) in [(4, 0), (8, 0), (12, 1)]:               # 速さの線
        d.line([(x0, y), (x0 + 3, y)], fill=AIR)
    return im


def all_icons():
    return {'batting': batting(), 'defense': defense(), 'pitching': pitching()}
