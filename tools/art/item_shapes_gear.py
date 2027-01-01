"""道具袋の絵のうち、任務や試合の前に使う備えと、珍しい物の形。item_icons.py の outlined() で輪郭を付けて使う。

決まりは item_icons.py と同じ（32ドット四方、光は左上から）。人や動物の形は描かない。鉢巻と千人針に、旗に見える印は入れない
"""
from item_shapes_new import CLEAR, GRAY, INK, LEAF, LEAF_DARK, LEAF_LIGHT, PAPER, STRAW, STRAW_DARK, STRAW_LIGHT, WHITE

RED, RED_DARK, RED_LIGHT = (204, 62, 50), (146, 38, 40), (240, 128, 100)
GOLD, GOLD_DARK, GOLD_LIGHT = (240, 188, 66), (180, 120, 38), (255, 234, 150)
METAL, METAL_DARK, METAL_LIGHT = (172, 180, 184), (112, 122, 132), (228, 234, 234)
WOOD, WOOD_DARK, WOOD_LIGHT = (176, 122, 70), (122, 78, 48), (220, 170, 108)


def old_map(d):
    """端のやぶれた、古びた地図。道と、目当ての印。"""
    d.polygon([(2, 6), (10, 3), (20, 6), (29, 3), (30, 25), (21, 29), (11, 26), (3, 29)], fill=(226, 196, 134))
    d.polygon([(10, 3), (20, 6), (21, 29), (11, 26)], fill=(200, 164, 102))
    d.polygon([(28, 3), (30, 3), (30, 9), (27, 7)], fill=CLEAR)
    d.polygon([(2, 20), (5, 22), (2, 24)], fill=CLEAR)
    d.line([(4, 9), (8, 8)], fill=(250, 228, 176))
    d.polygon([(22, 12), (25, 7), (28, 12)], fill=LEAF_DARK)                     # 山
    d.line([(24, 9), (25, 8)], fill=LEAF_LIGHT)
    d.line([(4, 14), (9, 11), (14, 12), (19, 9)], fill=(86, 138, 168), width=2)   # 川
    for x, y in ((6, 24), (9, 21), (12, 19), (15, 18), (18, 20)):
        d.rectangle([x, y, x + 1, y], fill=INK)
    d.line([(21, 18), (26, 23)], fill=RED, width=2)
    d.line([(26, 18), (21, 23)], fill=RED, width=2)


def oil_coat(d):
    """油紙で作った、雨よけの外套。"""
    face, dark, light = (214, 158, 70), (158, 104, 48), (246, 206, 122)
    d.polygon([(12, 4), (20, 4), (25, 9), (30, 27), (24, 30), (8, 30), (2, 27), (7, 9)], fill=face)
    d.polygon([(20, 4), (25, 9), (30, 27), (24, 30), (18, 30), (21, 12)], fill=dark)
    d.polygon([(11, 3), (21, 3), (23, 9), (16, 13), (9, 9)], fill=light)          # えり
    d.polygon([(13, 4), (19, 4), (16, 9)], fill=INK)
    for x, foot in ((8, 28), (12, 29)):
        d.line([(x + 1, 12), (x - 1, foot)], fill=dark)
    d.line([(16, 13), (16, 30)], fill=INK)
    for y in (15, 21):
        d.rectangle([14, y, 18, y + 1], fill=PAPER)
    d.line([(6, 14), (4, 24)], fill=light)
    for x, y in ((3, 4), (28, 5), (1, 12), (30, 14)):                             # 雨
        d.line([(x, y), (x - 1, y + 3)], fill=(122, 176, 214))


def thousand_stitches(d):
    """赤い糸の結び目が並ぶ、千人針の布。針と糸を添える。"""
    d.polygon([(2, 9), (24, 5), (27, 23), (5, 27)], fill=WHITE)
    d.polygon([(5, 27), (27, 23), (26, 20), (5, 24)], fill=GRAY)
    d.line([(2, 9), (24, 5)], fill=(255, 255, 255))
    for row in range(4):
        for col in range(5):
            x, y = 5 + col * 4 + row, 11 + row * 4 - col // 2
            d.rectangle([x, y, x + 1, y + 1], fill=RED if (row + col) % 4 else RED_DARK)
    d.line([(20, 28), (29, 12)], fill=INK, width=3)
    d.line([(20, 28), (29, 12)], fill=METAL_LIGHT)                               # 針
    d.line([(29, 12), (30, 7), (27, 3), (23, 2)], fill=RED)


def headband(d):
    """前で固く結んだ、必勝の鉢巻。"""
    d.ellipse([1, 2, 30, 17], fill=GRAY)
    d.ellipse([2, 2, 29, 15], fill=PAPER)
    d.ellipse([5, 5, 26, 12], fill=INK)
    d.ellipse([6, 6, 25, 11], fill=CLEAR)
    d.line([(4, 6), (10, 3), (16, 2)], fill=WHITE)
    for sign in (-1, 1):                                                         # 垂れた両端
        d.polygon([(16, 14), (16 + sign * 5, 17), (16 + sign * 12, 28), (16 + sign * 5, 31), (16 + sign * 2, 20)], fill=INK)
        d.polygon([(16, 15), (16 + sign * 4, 18), (16 + sign * 10, 28), (16 + sign * 6, 29), (16 + sign * 2, 20)], fill=WHITE if sign < 0 else PAPER)
        for y in (21, 24):
            x = 16 + sign * (y - 15)
            d.line([(x - 1, y), (x + 1, y + 1)], fill=RED)
    d.rectangle([11, 11, 21, 19], fill=INK)
    d.rectangle([12, 12, 20, 18], fill=WHITE)                                    # 結び目
    d.line([(19, 12), (20, 18)], fill=GRAY, width=2)
    d.line([(14, 13), (14, 17)], fill=GRAY)


def rosin_bag(d):
    """白い粉の立つ、松脂の袋。"""
    d.ellipse([4, 12, 27, 29], fill=(206, 192, 164))
    d.ellipse([4, 12, 24, 26], fill=(240, 230, 206))
    d.polygon([(11, 5), (21, 5), (19, 11), (22, 14), (10, 14), (13, 11)], fill=(240, 230, 206))
    d.line([(17, 6), (17, 13)], fill=(206, 192, 164))
    d.rectangle([12, 10, 20, 11], fill=(150, 90, 48))
    d.line([(8, 18), (7, 22)], fill=WHITE, width=2)
    d.polygon([(16, 16), (21, 23), (18, 23), (18, 26), (15, 26), (15, 23), (11, 23)], fill=LEAF_DARK)   # 松の印
    d.line([(16, 17), (13, 22)], fill=LEAF)
    for x, y in ((3, 8), (6, 5), (25, 7), (28, 11), (2, 13)):
        d.rectangle([x, y, x + 1, y + 1], fill=WHITE)


def plum_jar(d):
    """紙でふたをした、梅干の壺。"""
    pot, dark, light = (142, 86, 60), (94, 54, 48), (196, 138, 96)
    d.polygon([(8, 10), (22, 10), (27, 16), (26, 25), (21, 29), (9, 29), (4, 25), (3, 16)], fill=pot)
    d.polygon([(22, 10), (27, 16), (26, 25), (21, 29), (15, 29), (22, 22)], fill=dark)
    d.line([(6, 16), (6, 23)], fill=light, width=2)
    d.polygon([(7, 3), (22, 3), (25, 10), (4, 10)], fill=PAPER)
    d.polygon([(18, 3), (22, 3), (25, 10), (19, 10)], fill=GRAY)
    d.rectangle([6, 8, 23, 9], fill=STRAW_DARK)
    for x, y in ((14, 19), (22, 22)):
        d.ellipse([x - 1, y - 1, x + 9, y + 9], fill=INK)
        d.ellipse([x, y, x + 8, y + 8], fill=RED_DARK)
        d.ellipse([x, y, x + 6, y + 6], fill=RED)
        d.line([(x + 2, y + 5), (x + 4, y + 3)], fill=RED_DARK)
        d.point([(x + 2, y + 2), (x + 3, y + 1)], fill=RED_LIGHT)


def spirit_charm(d):
    """青い火の浮く、式神の札。"""
    for x, y in ((0, 16), (23, 5), (22, 21)):                                    # ゆらめく鬼火
        d.polygon([(x + 6, y - 5), (x + 5, y - 1), (x + 8, y + 2), (x + 7, y + 7), (x + 3, y + 9), (x, y + 6), (x, y + 2), (x + 2, y + 3), (x + 2, y - 1)], fill=(106, 82, 198))
        d.polygon([(x + 4, y + 1), (x + 6, y + 4), (x + 5, y + 7), (x + 2, y + 7), (x + 2, y + 5)], fill=(130, 214, 236))
        d.rectangle([x + 3, y + 5, x + 4, y + 7], fill=(236, 255, 250))
    d.polygon([(10, 1), (22, 3), (20, 31), (8, 29)], fill=PAPER)
    d.polygon([(20, 3), (22, 3), (20, 31), (18, 31)], fill=(206, 184, 140))
    d.line([(10, 2), (8, 28)], fill=WHITE)
    d.line([(12, 5), (19, 6)], fill=RED, width=2)
    d.ellipse([11, 9, 18, 16], outline=RED)                                      # まじないの渦
    d.rectangle([14, 12, 15, 13], fill=RED)
    d.line([(15, 16), (14, 26)], fill=INK, width=2)
    d.line([(11, 19), (18, 20)], fill=INK)
    d.line([(11, 23), (17, 22)], fill=INK)
    d.line([(11, 27), (17, 26)], fill=INK)


def smelly_sock(d):
    """においの立つ、つぎの当たった靴下。"""
    wool, dark, light = (176, 164, 128), (124, 110, 88), (214, 204, 168)
    d.polygon([(11, 3), (22, 3), (22, 17), (26, 21), (26, 27), (22, 30), (5, 30), (2, 27), (3, 23), (11, 18)], fill=wool)
    d.polygon([(20, 3), (22, 3), (22, 17), (26, 21), (26, 27), (22, 30), (13, 30), (20, 25), (18, 17)], fill=dark)
    d.rectangle([11, 3, 22, 7], fill=(96, 118, 92))
    for x in (13, 16, 19):
        d.line([(x, 3), (x, 7)], fill=(68, 86, 74))
    d.line([(12, 9), (12, 17)], fill=light)
    d.polygon([(4, 24), (9, 22), (10, 28), (5, 28)], fill=(196, 108, 72))         # つぎ
    d.point([(4, 22), (7, 21), (10, 21), (11, 25), (11, 28)], fill=INK)
    d.ellipse([20, 21, 24, 25], fill=INK)                                        # かかとの穴
    for x, y in ((4, 4), (27, 6)):                                               # におい
        d.line([(x, y), (x + 1, y + 2), (x, y + 5), (x + 1, y + 8), (x, y + 11)], fill=(150, 176, 62), width=2)


def fried_tofu(d):
    """竹の皮にのせた、三角の油揚げ。"""
    face, dark, light = (226, 158, 66), (168, 100, 44), (250, 210, 126)
    d.polygon([(1, 23), (6, 19), (30, 19), (27, 29), (4, 29)], fill=(150, 160, 92))
    d.polygon([(4, 29), (27, 29), (28, 26), (3, 26)], fill=(104, 116, 66))
    for ox, oy in ((9, -2), (0, 3)):
        d.polygon([(ox + 10, oy + 3), (ox + 21, oy + 19), (ox + 20, oy + 24), (ox + 3, oy + 24), (ox + 1, oy + 20)], fill=INK)
        d.polygon([(ox + 10, oy + 5), (ox + 19, oy + 19), (ox + 3, oy + 19)], fill=face)
        d.polygon([(ox + 3, oy + 20), (ox + 19, oy + 20), (ox + 19, oy + 23), (ox + 4, oy + 23)], fill=(252, 232, 178))
        d.line([(ox + 10, oy + 6), (ox + 4, oy + 18)], fill=light)
        d.point([(ox + 10, oy + 12), (ox + 13, oy + 15), (ox + 8, oy + 16), (ox + 14, oy + 17), (ox + 11, oy + 17)], fill=dark)


def nameless_can(d):
    """札のはがれた、名無しの缶詰。"""
    d.rectangle([5, 7, 26, 26], fill=METAL)
    d.rectangle([21, 7, 26, 26], fill=METAL_DARK)
    d.ellipse([5, 22, 26, 30], fill=METAL_DARK)
    d.chord([5, 21, 21, 29], 90, 180, fill=METAL)
    d.line([(7, 9), (7, 25)], fill=METAL_LIGHT, width=2)
    d.ellipse([5, 2, 26, 11], fill=METAL_LIGHT)
    d.ellipse([8, 4, 23, 9], fill=METAL)
    d.arc([8, 4, 23, 9], 180, 360, fill=METAL_DARK)
    d.polygon([(10, 13), (26, 13), (26, 24), (12, 25), (14, 21), (10, 18)], fill=PAPER)   # はがれかけの札
    d.rectangle([24, 13, 26, 24], fill=GRAY)
    for x, y in ((17, 14), (18, 14), (19, 14), (16, 15), (20, 15), (20, 16), (19, 17), (18, 18), (18, 19), (18, 22)):   # はてな
        d.rectangle([x, y, x + 1, y], fill=RED)


def yokan(d):
    """包みを開いた、軍曹の羊羹。"""
    bean, dark, light = (118, 52, 62), (76, 32, 48), (190, 104, 104)
    d.polygon([(1, 20), (7, 13), (30, 14), (26, 29), (5, 29)], fill=(206, 214, 214))      # 銀紙
    d.polygon([(5, 29), (26, 29), (27, 25), (4, 25)], fill=METAL)
    d.line([(4, 19), (8, 15)], fill=WHITE)
    d.polygon([(3, 12), (9, 5), (28, 7), (23, 15)], fill=light)
    d.polygon([(3, 12), (23, 15), (23, 25), (3, 22)], fill=bean)
    d.polygon([(23, 15), (28, 7), (28, 17), (23, 25)], fill=dark)
    d.line([(8, 9), (12, 6)], fill=(240, 176, 164))
    d.line([(13, 14), (13, 23)], fill=dark)                                      # 切れ目
    d.line([(13, 13), (18, 6)], fill=dark)
    d.point([(6, 16), (9, 19), (17, 18), (20, 21)], fill=light)
    d.line([(20, 4), (30, 1)], fill=WOOD_LIGHT, width=2)                         # 楊枝


def bent_bugle(d):
    """へこんで曲がった、音痴な喇叭。"""
    d.polygon([(1, 8), (7, 11), (7, 20), (1, 25)], fill=GOLD)
    d.polygon([(1, 25), (7, 20), (7, 17), (1, 20)], fill=GOLD_DARK)
    d.line([(1, 8), (1, 25)], fill=GOLD_LIGHT)
    d.line([(7, 14), (14, 13), (18, 17), (23, 12), (29, 11)], fill=GOLD_DARK, width=5)
    d.line([(7, 13), (14, 12), (18, 16), (23, 11), (29, 10)], fill=GOLD, width=3)
    d.arc([10, 14, 25, 27], 340, 200, fill=GOLD_DARK, width=4)
    d.arc([10, 14, 25, 27], 340, 200, fill=GOLD, width=2)
    d.rectangle([28, 8, 30, 14], fill=GOLD_LIGHT)
    d.line([(17, 14), (19, 18)], fill=INK)                                       # へこみ
    d.line([(14, 17), (20, 25)], fill=RED, width=2)                              # ひも
    for x, y in ((9, 2), (19, 1)):                                               # 外れた音
        d.line([(x + 3, y), (x + 3, y + 6)], fill=(94, 84, 150))
        d.rectangle([x, y + 5, x + 3, y + 7], fill=(94, 84, 150))
        d.line([(x + 3, y), (x + 5, y + 2)], fill=(94, 84, 150))


def comedy_script(d):
    """扇子をはさんだ、漫才の台本。"""
    d.polygon([(4, 5), (22, 3), (25, 27), (7, 30)], fill=(86, 116, 146))
    d.polygon([(7, 30), (25, 27), (25, 25), (7, 28)], fill=PAPER)
    d.line([(4, 5), (7, 28)], fill=(50, 72, 104), width=2)
    for y in (8, 14, 20, 25):
        d.line([(4 + y // 9, y), (8 + y // 9, y)], fill=PAPER)
    d.polygon([(11, 8), (17, 7), (19, 21), (13, 22)], fill=PAPER)
    d.line([(13, 10), (16, 10)], fill=INK)
    d.line([(14, 9), (15, 13)], fill=INK)
    d.line([(14, 15), (17, 15)], fill=INK)
    d.line([(15, 15), (16, 19)], fill=INK)
    d.pieslice([12, 12, 38, 40], 200, 270, fill=INK)
    d.pieslice([13, 13, 37, 39], 202, 268, fill=RED)
    d.pieslice([19, 19, 31, 33], 202, 268, fill=WOOD_LIGHT)
    for end in ((15, 19), (19, 15)):
        d.line([(25, 26), end], fill=GOLD_LIGHT)


def prototype(d):
    """導線と歯車の付いた、博士の試作品。"""
    d.rectangle([4, 13, 27, 28], fill=(96, 120, 116))
    d.rectangle([22, 13, 27, 28], fill=(62, 82, 88))
    d.line([(4, 13), (27, 13)], fill=(160, 186, 174))
    d.line([(4, 14), (4, 27)], fill=(160, 186, 174))
    d.ellipse([7, 16, 16, 25], fill=INK)
    d.ellipse([8, 17, 15, 24], fill=PAPER)
    d.line([(11, 21), (14, 18)], fill=RED)                                       # 振り切れた針
    for y, color in ((17, RED), (22, GOLD)):
        d.rectangle([19, y, 22, y + 2], fill=color)
    d.ellipse([9, 1, 20, 12], fill=(140, 220, 172))                              # 光る管
    d.ellipse([9, 1, 17, 9], fill=(212, 255, 214))
    d.rectangle([11, 10, 18, 13], fill=GOLD_DARK)
    d.line([(13, 9), (14, 5), (16, 9)], fill=RED)
    d.line([(24, 13), (28, 8), (25, 4), (29, 1)], fill=RED, width=2)
    d.rectangle([6, 29, 9, 30], fill=INK)
    d.rectangle([21, 29, 24, 30], fill=INK)
    for x, y in ((4, 5), (23, 8), (6, 9)):                                       # 火花
        d.line([(x - 1, y), (x + 1, y)], fill=GOLD_LIGHT)
        d.line([(x, y - 1), (x, y + 1)], fill=GOLD_LIGHT)


def comfort_bag(d):
    """花柄の布で縫った、慰問袋。"""
    cloth, dark, light = (222, 132, 126), (170, 84, 92), (250, 190, 176)
    d.polygon([(6, 11), (25, 11), (28, 27), (24, 30), (7, 30), (3, 27)], fill=cloth)
    d.polygon([(22, 11), (25, 11), (28, 27), (24, 30), (18, 30), (23, 24)], fill=dark)
    d.polygon([(5, 4), (9, 6), (12, 3), (16, 6), (20, 3), (23, 6), (27, 4), (24, 10), (7, 10)], fill=light)
    d.rectangle([7, 9, 24, 11], fill=WHITE)
    d.line([(7, 11), (24, 11)], fill=GRAY)
    d.line([(24, 10), (29, 13), (28, 18)], fill=WHITE)
    d.line([(6, 15), (5, 25)], fill=light)
    for x, y in ((9, 15), (18, 18), (10, 24)):
        for dx, dy in ((0, 1), (2, 0), (4, 1), (1, 3), (3, 3)):
            d.rectangle([x + dx, y + dy, x + dx + 1, y + dy + 1], fill=WHITE)
        d.rectangle([x + 2, y + 2, x + 3, y + 2], fill=GOLD)


def secret_book(d):
    """金の光をまとう、撃球奥義書の巻物。"""
    for x0, y0, x1, y1 in ((16, 0, 16, 2), (2, 5, 4, 7), (30, 5, 28, 7), (0, 16, 1, 16), (30, 16, 31, 16), (2, 29, 4, 27), (30, 29, 28, 27)):
        d.line([(x0, y0), (x1, y1)], fill=GOLD_LIGHT)
    d.rectangle([7, 8, 24, 25], fill=(250, 238, 200))
    d.rectangle([21, 8, 24, 25], fill=(220, 198, 150))
    d.line([(20, 10), (20, 22)], fill=INK, width=2)                              # 読めない筆の跡
    d.line([(17, 11), (17, 18)], fill=INK)
    d.ellipse([9, 12, 15, 18], fill=INK)                                         # 球の図
    d.ellipse([10, 13, 14, 17], fill=WHITE)
    d.line([(11, 14), (11, 16)], fill=RED)
    d.line([(13, 14), (13, 16)], fill=RED)
    d.rectangle([10, 20, 13, 23], fill=RED)
    for y in (4, 25):                                                            # 軸
        d.rectangle([5, y, 26, y + 4], fill=INK)
        d.rectangle([6, y, 25, y + 4], fill=(104, 62, 140))
        d.line([(6, y), (25, y)], fill=(170, 124, 200))
        d.rectangle([2, y + 1, 5, y + 3], fill=GOLD)
        d.rectangle([26, y + 1, 29, y + 3], fill=GOLD_DARK)


def kujo_tea(d):
    """紙で包んだ、九条の茶葉。口を紐で結び、札に葉を1枚。紋は入れない。"""
    paper, dark, light = (232, 216, 180), (190, 166, 122), (250, 240, 214)
    leaf, leaf_dark, leaf_light = (92, 138, 74), (54, 92, 56), (150, 186, 108)
    d.polygon([(9, 3), (13, 5), (16, 2), (19, 5), (23, 3), (21, 9), (11, 9)], fill=light)
    d.line([(19, 5), (19, 9)], fill=dark)
    d.polygon([(11, 11), (21, 11), (26, 16), (27, 27), (24, 30), (8, 30), (5, 27), (6, 16)], fill=paper)
    d.polygon([(21, 11), (26, 16), (27, 27), (24, 30), (20, 30), (23, 26), (22, 16)], fill=dark)
    d.line([(8, 16), (7, 26)], fill=light)
    d.rectangle([10, 9, 22, 11], fill=RED)
    d.line([(10, 11), (22, 11)], fill=RED_DARK)
    d.line([(21, 11), (24, 15)], fill=RED)
    d.polygon([(10, 26), (10, 21), (14, 17), (20, 16), (19, 21), (15, 26)], fill=leaf)
    d.line([(10, 26), (18, 18)], fill=leaf_dark)
    d.line([(12, 20), (16, 17)], fill=leaf_light)
    d.point([(14, 24), (16, 22), (13, 20)], fill=leaf_dark)


GEAR_SHAPES = {
    'old_map': old_map, 'oil_coat': oil_coat, 'thousand_stitches': thousand_stitches,
    'headband': headband, 'rosin_bag': rosin_bag, 'plum_jar': plum_jar, 'spirit_charm': spirit_charm,
    'smelly_sock': smelly_sock, 'fried_tofu': fried_tofu,
    'nameless_can': nameless_can, 'sergeant_yokan': yokan, 'bent_bugle': bent_bugle, 'comedy_script': comedy_script,
    'prototype': prototype, 'comfort_bag': comfort_bag, 'secret_book': secret_book, 'kujo_tea': kujo_tea,
}
