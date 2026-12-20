# 背景2枚（野営地の夕方、密林に囲まれた野球場）を描く。240x160、人物は含めない。
# 人物の足元の位置は js/pixels.js の STAGE と合わせる（camp 主人公 76,148 ／ field 主人公 64,150・他部隊 176,150）。
import random
from PIL import Image, ImageDraw
from px import C, dark

W, H = 240, 160
OUT = C("#1a1420")


def _rect(d, x0, y0, x1, y1, col):
    d.rectangle([x0, y0, x1, y1], fill=col)


def _plane(d, x, y, col):
    """遠くの機影（7x5ほどの十字形）。進行方向は右。"""
    d.line([(x, y + 2), (x + 6, y + 2)], fill=col)          # 胴体
    d.line([(x + 2, y), (x + 2, y + 4)], fill=col)          # 主翼
    d.line([(x + 5, y + 1), (x + 5, y + 3)], fill=col)      # 尾翼


def camp():
    im = Image.new('RGB', (W, H), C("#000000")); d = ImageDraw.Draw(im)
    bands = ["#584a88", "#806098", "#b06890", "#e07880", "#f89870", "#ffb878", "#ffd890"]
    for i, c in enumerate(bands):
        _rect(d, 0, i * 12, W, i * 12 + 11, C(c))
    # 夕日
    d.ellipse([150, 56, 192, 98], fill=C("#ffe9a8")); d.ellipse([155, 61, 187, 93], fill=C("#fff8d0"))
    # 空の遠くの機影（5機の編隊。上の空の、暗い色のところに置く）
    pc = C("#3a2c58")
    for (x, y) in [(60, 18), (48, 25), (72, 25), (36, 32), (84, 32)]:
        _plane(d, x, y, pc)
    # 遠い山
    d.polygon([(0, 84), (30, 64), (60, 78), (96, 60), (140, 80), (190, 66), (240, 82), (240, 96), (0, 96)], fill=C("#6a4c84"))
    d.polygon([(0, 96), (24, 84), (70, 92), (120, 82), (170, 94), (210, 86), (240, 94), (240, 104), (0, 104)], fill=C("#4a3c74"))
    # 椰子の木（影絵）
    dk = C("#2e2850")

    def palm(x, y, h, lean):
        d.line([(x, y), (x + lean, y - h)], fill=dk, width=4)
        tx, ty = x + lean, y - h
        for ang in [(-16, 4), (-12, -4), (-6, -10), (0, -11), (6, -10), (12, -4), (16, 4)]:
            d.line([(tx, ty), (tx + ang[0], ty + ang[1])], fill=dk, width=3)
            d.line([(tx + ang[0], ty + ang[1]), (tx + int(ang[0] * 1.3), ty + ang[1] + 5)], fill=dk, width=2)
    palm(18, 112, 56, 6); palm(222, 114, 62, -8); palm(206, 112, 40, -4)
    # 地面
    _rect(d, 0, 104, W, 160, C("#b88a58"))
    rr = random.Random(3)
    for _ in range(90):
        x = rr.randint(0, W); y = rr.randint(106, 156); w = rr.randint(3, 9)
        _rect(d, x, y, x + w, y + 1, C("#9a7040") if rr.random() < 0.6 else C("#cfa46e"))
    for y in (104, 105):
        _rect(d, 0, y, W, y, C("#8a6030"))
    # テント（主人公の右うしろ）
    d.polygon([(116, 106), (152, 70), (188, 106)], fill=C("#d8c890")); d.polygon([(152, 70), (188, 106), (162, 106)], fill=C("#b0a068"))
    d.polygon([(144, 106), (152, 88), (160, 106)], fill=C("#3a2a30"))
    d.line([(116, 106), (152, 70), (188, 106)], fill=OUT, width=1); d.line([(152, 70), (152, 106)], fill=C("#8a7a48"))
    # 土のう
    for (x, y) in [(196, 114), (212, 114), (204, 108), (220, 108), (228, 114)]:
        d.ellipse([x - 8, y - 4, x + 8, y + 3], fill=OUT); d.ellipse([x - 7, y - 3, x + 7, y + 2], fill=C("#cdb07a")); _rect(d, x - 6, y + 1, x + 6, y + 2, C("#a88a54"))
    # たき火（主人公とテントのあいだ）
    fx, fy = 122, 118
    _rect(d, fx - 8, fy, fx + 8, fy + 3, C("#5a3a1c")); _rect(d, fx - 6, fy - 1, fx + 6, fy, C("#7a5028"))
    d.polygon([(fx - 5, fy), (fx, fy - 12), (fx + 5, fy)], fill=C("#e85a28")); d.polygon([(fx - 3, fy), (fx, fy - 8), (fx + 3, fy)], fill=C("#ffa830")); d.polygon([(fx - 1, fy), (fx, fy - 4), (fx + 1, fy)], fill=C("#fff0a0"))
    return im


def _leaf_blob(d, x, y, r, cols, rr):
    """葉のかたまり。大きな楕円の上に、小さな楕円を重ねる。"""
    d.ellipse([x - r, y - r * 0.7, x + r, y + r * 0.7], fill=cols[0])
    d.ellipse([x - r * 0.75, y - r * 0.75, x + r * 0.4, y + r * 0.2], fill=cols[1])
    for _ in range(2):
        px = x + rr.randint(-r // 2, r // 2); py = y + rr.randint(-r // 2, 0)
        d.ellipse([px - 3, py - 2, px + 3, py + 1], fill=cols[2])


def field():
    im = Image.new('RGB', (W, H), C("#000000")); d = ImageDraw.Draw(im)
    # 空
    for i, c in enumerate(["#58b8f0", "#70c8f4", "#88d4f8", "#a0e0fa", "#b8e8fa"]):
        _rect(d, 0, i * 9, W, i * 9 + 8, C(c))
    _rect(d, 0, 45, W, 80, C("#b8e8fa"))      # 遠いもや山の後ろまで、空の色を延ばす（透けて地の色が出ないように）

    def cloud(x, y, w):
        d.ellipse([x, y + 4, x + w, y + 12], fill=C("#ffffff")); d.ellipse([x + 6, y, x + w - 8, y + 10], fill=C("#ffffff")); _rect(d, x + 4, y + 10, x + w - 4, y + 12, C("#c8e4f8"))
    cloud(20, 8, 44); cloud(150, 4, 52); cloud(104, 18, 30)
    # 遠いもや山
    d.polygon([(0, 52), (26, 38), (58, 50), (96, 36), (140, 52), (186, 38), (240, 54), (240, 64), (0, 64)], fill=C("#7cb4a0"))
    d.polygon([(0, 60), (40, 48), (84, 58), (128, 46), (176, 58), (214, 48), (240, 58), (240, 70), (0, 70)], fill=C("#5a9a84"))
    # 密林の壁（奥から手前へ、葉のかたまりを重ねる）
    rr = random.Random(11)
    layers = [
        (58, [C("#3f8a4a"), C("#58a85a"), C("#7cc66a")], 15, 15),
        (68, [C("#2f7040"), C("#3f8a4a"), C("#58a85a")], 14, 14),
        (78, [C("#1f5233"), C("#2f7040"), C("#3f8a4a")], 13, 13),
    ]
    for (y, cols, r, step) in layers:
        x = -6
        while x < W + 10:
            _leaf_blob(d, x + rr.randint(-3, 3), y + rr.randint(-4, 4), r + rr.randint(-3, 3), cols, rr)
            x += step
    # 椰子の木（壁から頭を出す影絵）
    dk = C("#1c4a2c"); dk2 = C("#2a6a3c")

    def palm(x, y, h, lean):
        d.line([(x, y), (x + lean, y - h)], fill=C("#4a3a28"), width=3)
        tx, ty = x + lean, y - h
        for ang in [(-17, 4), (-12, -4), (-6, -9), (0, -10), (6, -9), (12, -4), (17, 4)]:
            d.line([(tx, ty), (tx + ang[0], ty + ang[1])], fill=dk, width=3)
            d.line([(tx + ang[0], ty + ang[1]), (tx + int(ang[0] * 1.25), ty + ang[1] + 5)], fill=dk2, width=2)
    palm(30, 78, 44, 4); palm(96, 76, 38, -3); palm(158, 77, 46, 5); palm(212, 78, 40, -4)
    # 手前の下草（壁の足もとの暗い帯）
    _rect(d, 0, 78, W, 86, C("#245a34"))
    for x in range(0, W, 7):
        d.ellipse([x, 76 + rr.randint(0, 3), x + 9, 85], fill=C("#2f7040"))
    for x in range(3, W, 11):
        _rect(d, x, 84, x + 1, 86, C("#1f5233"))
    # 左右の大木の幹（密林に囲まれている、という印。空に近いほど細く、葉が茂る）
    for (x0, x1) in [(0, 9), (231, 240)]:
        _rect(d, x0, 10, x1, 110, C("#4a3a28")); _rect(d, x0, 10, x0 + 2, 110, C("#6a5238")); _rect(d, x1 - 2, 10, x1, 110, C("#33281c"))
    for (x, y, r) in [(6, 18, 13), (14, 40, 11), (8, 60, 12), (234, 16, 13), (226, 38, 11), (232, 62, 12)]:
        _leaf_blob(d, x, y, r, [C("#245a34"), C("#2f7040"), C("#58a85a")], rr)
    # 垂れ下がるつる
    for x in (16, 36, 200, 222):
        d.line([(x, 14), (x + 1, 28 + (x % 7))], fill=C("#2f7040"), width=1)
    # 外野の芝（手前ほど縞が太い）
    y = 87; h = 3; k = 0
    while y < H:
        _rect(d, 0, y, W, min(H - 1, y + h - 1), C("#58b848") if k % 2 == 0 else C("#4aa83c"))
        y += h; k += 1; h = min(h + 1 if k % 2 == 0 else h, 8)
    # 土（内野）
    d.polygon([(92, 90), (148, 90), (232, 160), (8, 160)], fill=C("#d8a868"))
    d.polygon([(92, 90), (148, 90), (232, 160), (214, 160), (136, 98), (104, 98), (26, 160), (8, 160)], fill=C("#c8985a"))
    d.polygon([(104, 98), (136, 98), (214, 160), (26, 160)], fill=C("#d8a868"))
    r2 = random.Random(2)
    for _ in range(110):
        x = r2.randint(30, 210); yy = r2.randint(104, 158)
        if im.getpixel((x, yy)) in (C("#d8a868"), C("#c8985a")):
            _rect(d, x, yy, x + r2.randint(1, 3), yy, C("#b8884a"))
    # 白線（ファウルライン）
    d.line([(120, 150), (12, 90)], fill=C("#f8f8f0")); d.line([(120, 150), (228, 90)], fill=C("#f8f8f0"))
    # マウンド
    d.ellipse([100, 93, 140, 107], fill=OUT); d.ellipse([101, 94, 139, 106], fill=C("#e0b878")); d.ellipse([101, 102, 139, 106], fill=C("#c8985a"))
    _rect(d, 116, 99, 124, 100, C("#f8f8f0"))
    # ホームベース（2つの部隊のあいだ）
    d.polygon([(110, 142), (130, 142), (130, 148), (120, 154), (110, 148)], fill=OUT)
    d.polygon([(111, 143), (129, 143), (129, 147), (120, 152), (111, 147)], fill=C("#f8f8f0"))
    for (x0, x1) in [(86, 104), (136, 154)]:
        d.rectangle([x0, 124, x1, 154], outline=C("#f8f8f0"))
    return im
