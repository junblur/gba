"""道具袋の絵のうち、戦線の食べ物・体力や士気の物・治す物の形。item_icons.py の outlined() で輪郭を付けて使う。

決まりは item_icons.py と同じ（32ドット四方、光は左上から）。薬の箱や包帯に、赤い十字は描かない。瓶や缶の札も架空の柄にする
"""
WHITE, PAPER, GRAY = (255, 252, 240), (238, 226, 196), (200, 190, 176)
INK = (62, 24, 20)
CLEAR = (0, 0, 0, 0)
STRAW, STRAW_DARK, STRAW_LIGHT = (222, 186, 104), (170, 128, 62), (250, 226, 156)
LEAF, LEAF_DARK, LEAF_LIGHT = (92, 150, 62), (58, 104, 54), (156, 200, 100)


def frozen_potato(d):
    """雪の上の、凍み芋。霜とつららが付いている。"""
    skin, dark, light, frost = (214, 172, 112), (162, 116, 74), (240, 208, 152), (214, 236, 250)
    d.ellipse([1, 22, 30, 30], fill=(190, 212, 234))
    d.ellipse([3, 22, 25, 28], fill=WHITE)
    for x, y, w, h in ((13, 4, 15, 13), (3, 12, 20, 14)):
        d.ellipse([x - 1, y - 1, x + w + 1, y + h + 1], fill=INK)
        d.ellipse([x, y, x + w, y + h], fill=dark)
        d.ellipse([x, y, x + w - 2, y + h - 2], fill=skin)
        d.chord([x + 1, y, x + w - 2, y + h - 2], 200, 340, fill=frost)
        d.line([(x + 4, y + 4), (x + 4, y + 6)], fill=frost)
        d.line([(x + w // 2 + 2, y + 4), (x + w // 2 + 2, y + 7)], fill=frost)
        d.point([(x + 6, y + h - 4), (x + 7, y + h - 4), (x + w - 5, y + h - 5), (x + w - 4, y + h - 5)], fill=dark)
        d.point([(x + 2, y + 7), (x + 2, y + 8)], fill=light)
    for x, y in ((6, 5), (28, 20)):                                                # 雪の結晶
        d.line([(x - 2, y), (x + 2, y)], fill=WHITE)
        d.line([(x, y - 2), (x, y + 2)], fill=WHITE)


def dried_cod(d):
    """縄でしばった、干し鱈。"""
    body, dark, light = (214, 184, 130), (158, 120, 78), (244, 226, 180)
    d.polygon([(20, 10), (24, 2), (26, 6), (30, 7), (23, 13)], fill=dark)          # 尾
    d.polygon([(8, 14), (9, 7), (15, 11)], fill=dark)                             # 背びれ
    d.polygon([(17, 22), (24, 23), (20, 17)], fill=dark)                          # 腹びれ
    d.polygon([(22, 9), (24, 12), (19, 20), (12, 27), (5, 29), (2, 27), (3, 20), (9, 13), (16, 10)], fill=body)
    d.polygon([(24, 12), (19, 20), (12, 27), (5, 29), (9, 25), (16, 18)], fill=light)   # 白い腹
    d.line([(6, 18), (12, 13), (18, 11)], fill=dark)
    d.line([(8, 19), (11, 25)], fill=dark)                                        # えら
    d.line([(7, 19), (10, 25)], fill=dark)
    d.rectangle([5, 21, 6, 22], fill=INK)
    d.point((5, 21), fill=WHITE)
    d.line([(3, 27), (6, 26)], fill=INK)
    for x, y in ((13, 16), (16, 14), (15, 19)):
        d.line([(x, y), (x + 1, y + 1)], fill=dark)
    d.line([(18, 9), (23, 15)], fill=INK, width=4)
    d.line([(18, 9), (23, 15)], fill=(196, 80, 60), width=2)                      # しばった縄
    d.line([(18, 9), (15, 4), (18, 1), (20, 5), (19, 9)], fill=(196, 80, 60))


def millet_dango(d):
    """竹の皮にのせた、串の黍団子。"""
    d.polygon([(1, 22), (7, 17), (30, 17), (27, 28), (4, 29)], fill=(188, 162, 98))
    d.polygon([(4, 29), (27, 28), (28, 25), (3, 26)], fill=(140, 110, 66))
    for x in (10, 17, 24):
        d.line([(x - 4, 26), (x - 1, 18)], fill=(214, 192, 128))
    d.line([(2, 27), (30, 5)], fill=(150, 104, 60), width=2)
    for x, y in ((4, 15), (11, 10), (18, 5)):
        d.ellipse([x - 1, y - 1, x + 10, y + 10], fill=INK)
        d.ellipse([x, y, x + 9, y + 9], fill=(204, 148, 46))
        d.ellipse([x, y, x + 7, y + 7], fill=(244, 200, 88))
        d.rectangle([x + 2, y + 2, x + 3, y + 3], fill=(255, 238, 172))


def dried_apricot(d):
    """小さな布袋からこぼれた、干し杏。"""
    d.polygon([(8, 9), (20, 9), (25, 18), (25, 26), (21, 29), (6, 29), (3, 25), (3, 18)], fill=(206, 186, 146))
    d.polygon([(20, 9), (25, 18), (25, 26), (21, 29), (15, 29), (20, 22)], fill=(162, 138, 102))
    d.polygon([(7, 3), (21, 3), (19, 8), (9, 8)], fill=(206, 186, 146))
    d.line([(10, 4), (11, 7)], fill=(162, 138, 102))
    d.line([(16, 4), (16, 7)], fill=(162, 138, 102))
    d.rectangle([8, 8, 20, 9], fill=(150, 60, 48))
    d.line([(6, 16), (6, 24)], fill=(236, 220, 184))
    for x, y in ((9, 16), (13, 21), (21, 22)):
        d.ellipse([x - 1, y - 1, x + 9, y + 8], fill=INK)
        d.ellipse([x, y, x + 8, y + 7], fill=(206, 98, 36))
        d.ellipse([x, y, x + 6, y + 5], fill=(246, 156, 58))
        d.line([(x + 3, y + 1), (x + 4, y + 4)], fill=(206, 98, 36))
        d.point((x + 1, y + 2), fill=(255, 212, 128))


def coconut(d):
    """穴をあけた、青いヤシの実。"""
    d.polygon([(4, 12), (9, 6), (23, 6), (28, 12), (28, 21), (22, 29), (10, 29), (4, 21)], fill=LEAF)
    d.polygon([(28, 12), (28, 21), (22, 29), (13, 29), (21, 24), (24, 12)], fill=LEAF_DARK)
    d.line([(7, 13), (7, 20), (11, 26)], fill=LEAF_LIGHT, width=2)
    d.line([(14, 14), (14, 27)], fill=LEAF_DARK)
    d.ellipse([6, 3, 26, 13], fill=(232, 220, 180))
    d.arc([6, 3, 26, 13], 0, 180, fill=(180, 160, 112))
    d.ellipse([10, 5, 22, 11], fill=INK)
    d.ellipse([11, 6, 21, 10], fill=(226, 240, 240))
    d.line([(17, 8), (23, 0)], fill=STRAW, width=2)                               # 麦わらの管


def green_banana(d):
    """まだ青い、三本のバナナ。"""
    green, dark, light = (126, 172, 66), (78, 122, 52), (190, 218, 104)
    for box in ([2, -14, 38, 22], [2, -9, 34, 25], [3, -4, 29, 28]):              # 房の付け根から、弓なりに垂れる
        d.arc([box[0] - 1, box[1] - 1, box[2] + 1, box[3] + 1], 70, 192, fill=INK, width=9)
        d.arc(box, 73, 190, fill=dark, width=7)
        d.arc(box, 73, 190, fill=green, width=5)
        d.arc([box[0] + 1, box[1] + 1, box[2] - 1, box[3] - 1], 95, 175, fill=light, width=2)
    for x, y in ((26, 17), (23, 21), (20, 25)):
        d.rectangle([x, y, x + 1, y + 2], fill=(84, 70, 40))
    d.polygon([(2, 1), (9, 1), (10, 8), (2, 8)], fill=(110, 92, 50))
    d.line([(3, 2), (3, 7)], fill=(160, 136, 80))


def dried_fish(d):
    """串に刺した、磯の小魚の干物。"""
    body, dark, light = (134, 152, 166), (88, 102, 124), (206, 218, 222)
    for y in (3, 12, 21):
        d.polygon([(23, y + 4), (29, y), (28, y + 4), (29, y + 8)], fill=dark)
        d.ellipse([3, y, 25, y + 8], fill=dark)
        d.ellipse([3, y, 24, y + 6], fill=body)
        d.line([(9, y + 5), (20, y + 5)], fill=light)
        d.line([(8, y + 1), (8, y + 6)], fill=dark)
        d.point([(5, y + 3)], fill=INK)
        d.point([(5, y + 2)], fill=WHITE)
    d.line([(14, 0), (14, 31)], fill=STRAW_LIGHT, width=2)
    d.line([(15, 0), (15, 31)], fill=STRAW_DARK)


def glowing_mushroom(d):
    """暗がりで光る、青緑の茸。"""
    cap, dark, glow = (74, 190, 172), (40, 122, 130), (196, 255, 226)
    for x, y, w, h, foot in ((15, 11, 14, 9, 28), (2, 4, 18, 12, 29)):
        mid = x + w // 2
        d.rectangle([mid - 3, y + h - 3, mid + 4, foot], fill=INK)
        d.rectangle([mid - 2, y + h - 3, mid + 3, foot - 1], fill=(222, 236, 214))
        d.rectangle([mid + 2, y + h - 3, mid + 3, foot - 1], fill=(158, 188, 178))
        d.chord([x - 1, y - 1, x + w + 1, y + h * 2 - 3], 180, 360, fill=INK)
        d.chord([x, y, x + w, y + h * 2 - 4], 180, 360, fill=dark)
        d.chord([x, y, x + w - 2, y + h * 2 - 6], 180, 360, fill=cap)
        for px, py in ((x + 4, y + h - 5), (mid, y + 2), (x + w - 4, y + h - 4)):
            d.rectangle([px, py, px + 1, py + 1], fill=glow)
    d.point([(24, 4), (23, 5), (25, 5), (24, 6), (28, 8), (1, 20), (4, 23), (29, 24)], fill=glow)


def brown_sugar(d):
    """紙に広げた、黒砂糖の塊。"""
    face, dark, light = (112, 66, 44), (74, 40, 36), (170, 114, 74)
    d.polygon([(1, 21), (8, 14), (30, 17), (25, 29), (6, 29)], fill=PAPER)
    d.polygon([(6, 29), (25, 29), (27, 25), (4, 26)], fill=GRAY)
    for x, y in ((12, 4), (4, 13), (16, 14)):
        d.polygon([(x - 1, y + 3), (x + 3, y - 1), (x + 10, y - 1), (x + 12, y + 3), (x + 11, y + 11), (x + 3, y + 12), (x - 1, y + 9)], fill=INK)
        d.polygon([(x, y + 4), (x + 3, y + 5), (x + 4, y + 11), (x + 1, y + 9)], fill=face)
        d.polygon([(x + 4, y + 5), (x + 11, y + 4), (x + 10, y + 10), (x + 4, y + 11)], fill=dark)
        d.polygon([(x, y + 3), (x + 3, y), (x + 9, y), (x + 11, y + 3), (x + 4, y + 4)], fill=light)
        d.point([(x + 5, y + 1), (x + 7, y + 2)], fill=(214, 166, 120))


def tonic(d):
    """茶色の瓶の、滋養酒。札は葉の柄。"""
    glass, dark, light = (150, 78, 40), (100, 46, 34), (214, 140, 80)
    d.rectangle([13, 1, 18, 4], fill=(226, 190, 96))
    d.line([(18, 1), (18, 4)], fill=(170, 122, 50))
    d.rectangle([13, 5, 18, 10], fill=glass)
    d.polygon([(13, 9), (18, 9), (24, 14), (24, 29), (7, 29), (7, 14)], fill=glass)
    d.polygon([(18, 9), (24, 14), (24, 29), (21, 29), (21, 14)], fill=dark)
    d.line([(9, 14), (9, 28)], fill=light)
    d.line([(14, 5), (14, 8)], fill=light)
    d.rectangle([7, 16, 24, 26], fill=PAPER)
    d.rectangle([21, 16, 24, 26], fill=(204, 186, 146))
    d.line([(7, 16), (24, 16)], fill=(160, 54, 44))
    d.line([(7, 26), (24, 26)], fill=(160, 54, 44))
    d.polygon([(10, 24), (10, 21), (14, 18), (19, 18), (18, 22), (14, 25)], fill=LEAF)
    d.line([(10, 25), (17, 19)], fill=LEAF_DARK)
    d.line([(12, 20), (15, 19)], fill=LEAF_LIGHT)


def hardtack(d):
    """ふたの開いた缶と、穴のあいた乾パン。"""
    metal, dark, light = (172, 180, 172), (116, 124, 124), (224, 230, 220)
    for x, y in ((6, 3), (15, 1)):
        d.rectangle([x - 1, y - 1, x + 10, y + 12], fill=INK)
        d.rectangle([x, y, x + 9, y + 11], fill=(232, 190, 114))
        d.line([(x + 9, y), (x + 9, y + 11)], fill=(184, 134, 70))
        d.point([(x + 2, y + 3), (x + 6, y + 3), (x + 2, y + 7), (x + 6, y + 7)], fill=(150, 98, 52))
    d.rectangle([3, 12, 26, 29], fill=metal)
    d.rectangle([22, 12, 26, 29], fill=dark)
    d.rectangle([3, 12, 26, 13], fill=light)
    d.line([(5, 14), (5, 28)], fill=light)
    d.rectangle([3, 17, 26, 25], fill=(92, 112, 78))
    d.rectangle([22, 17, 26, 25], fill=(64, 82, 60))
    d.rectangle([10, 19, 17, 23], fill=PAPER)
    d.point([(12, 20), (15, 20), (12, 22), (15, 22)], fill=(150, 98, 52))


def sake(d):
    """縄を巻いた、一升瓶。"""
    glass, dark, light = (62, 112, 84), (38, 74, 64), (140, 190, 146)
    d.rectangle([13, 0, 18, 2], fill=(226, 218, 196))
    d.rectangle([13, 3, 18, 10], fill=glass)
    d.polygon([(13, 9), (18, 9), (23, 14), (23, 30), (8, 30), (8, 14)], fill=glass)
    d.polygon([(18, 3), (18, 9), (23, 14), (23, 30), (20, 30), (20, 14), (17, 10)], fill=dark)
    d.line([(10, 14), (10, 29)], fill=light)
    d.line([(14, 4), (14, 9)], fill=light)
    d.rectangle([8, 17, 23, 26], fill=WHITE)
    d.rectangle([20, 17, 23, 26], fill=GRAY)
    d.line([(12, 19), (12, 24)], fill=INK)                                       # 読めない筆の跡
    d.line([(11, 21), (18, 20)], fill=INK)
    d.line([(16, 19), (17, 24)], fill=INK)
    d.rectangle([12, 10, 19, 11], fill=STRAW)
    d.line([(19, 12), (24, 17)], fill=STRAW_DARK)
    d.line([(18, 12), (21, 18)], fill=STRAW)


def letter(d):
    """何度も読んで折り目の付いた、故郷の手紙と押し花。"""
    d.polygon([(4, 9), (25, 5), (29, 23), (8, 28)], fill=(206, 176, 122))         # 封筒
    d.polygon([(8, 28), (29, 23), (28, 20), (8, 25)], fill=(160, 126, 82))
    d.polygon([(6, 2), (22, 1), (24, 19), (8, 21)], fill=INK)
    d.polygon([(7, 3), (21, 2), (23, 18), (9, 20)], fill=WHITE)
    d.line([(8, 11), (22, 10)], fill=GRAY)
    for x in (19, 16, 13):
        d.line([(x, 4), (x + 1, 16 if x != 13 else 11)], fill=(98, 88, 104))
    d.polygon([(17, 27), (12, 20), (13, 19), (19, 26)], fill=LEAF)
    for x, y in ((8, 16), (13, 15), (6, 20), (11, 21), (15, 19)):
        d.ellipse([x, y, x + 4, y + 4], fill=(236, 138, 156))
    d.rectangle([11, 18, 14, 20], fill=(250, 214, 110))


def pills(d):
    """紙の札を貼った小瓶と、こぼれた苦い丸薬。"""
    d.rectangle([8, 2, 19, 6], fill=(150, 104, 60))
    d.line([(8, 3), (18, 3)], fill=(206, 156, 98))
    d.polygon([(7, 7), (20, 7), (23, 11), (23, 28), (4, 28), (4, 11)], fill=(196, 216, 206))
    d.polygon([(20, 7), (23, 11), (23, 28), (20, 28)], fill=(142, 170, 168))
    d.rectangle([6, 13, 20, 26], fill=(94, 66, 44))                               # 中の丸薬
    for x, y in ((7, 14), (12, 13), (16, 15), (8, 23), (15, 24)):
        d.rectangle([x, y, x + 1, y + 1], fill=(152, 112, 70))
    d.line([(5, 11), (5, 26)], fill=WHITE)
    d.rectangle([4, 17, 23, 22], fill=PAPER)
    d.line([(8, 19), (18, 19)], fill=(150, 60, 48))
    d.line([(8, 21), (15, 21)], fill=(146, 104, 62))
    for x, y in ((21, 25), (26, 21), (26, 27)):
        d.ellipse([x - 1, y - 1, x + 4, y + 4], fill=INK)
        d.ellipse([x, y, x + 3, y + 3], fill=(94, 66, 44))
        d.point((x + 1, y + 1), fill=(176, 134, 88))


def bandage(d):
    """巻いた晒の包帯。端を安全ピンで留める。"""
    cloth, shade, dark, light = (240, 226, 192), (212, 190, 150), (168, 140, 104), WHITE
    d.polygon([(8, 23), (28, 23), (31, 26), (28, 29), (6, 29)], fill=cloth)       # ほどけた先
    d.line([(8, 28), (28, 28)], fill=shade)
    d.polygon([(12, 5), (22, 5), (28, 10), (28, 19), (22, 25), (12, 25)], fill=shade)
    d.polygon([(12, 5), (22, 5), (26, 9), (12, 9)], fill=light)
    d.rectangle([14, 9, 24, 17], fill=cloth)
    for y in (11, 15, 19):                                                        # 布の織り目
        for x in range(21, 27, 2):
            d.point((x, y), fill=dark)
    d.ellipse([1, 4, 21, 26], fill=INK)
    d.ellipse([2, 5, 20, 25], fill=cloth)
    for inset in (3, 6):
        d.arc([2 + inset, 5 + inset, 20 - inset, 25 - inset], 0, 360, fill=dark)
    d.rectangle([10, 14, 12, 16], fill=INK)
    d.line([(5, 9), (8, 7)], fill=light)
    d.line([(22, 8), (28, 14)], fill=INK, width=3)
    d.line([(22, 8), (28, 14)], fill=(200, 208, 216))                             # 安全ピン
    d.rectangle([21, 6, 23, 8], fill=(240, 184, 56))


def paradise_herb(d):
    """鉢ではなく根ごと抜いた、うす紫に光る極楽草。"""
    violet, pale = (164, 104, 190), (226, 178, 236)
    d.line([(16, 27), (16, 10)], fill=LEAF_DARK, width=3)
    d.line([(15, 26), (15, 11)], fill=LEAF)
    for sign in (-1, 1):
        d.polygon([(16, 24), (16 + sign * 6, 16), (16 + sign * 13, 15), (16 + sign * 10, 21)], fill=LEAF_DARK if sign > 0 else LEAF)
        d.line([(16 + sign * 2, 22), (16 + sign * 10, 17)], fill=LEAF_LIGHT)
        d.line([(16, 27), (16 + sign * 5, 30)], fill=(150, 112, 74))
    d.line([(16, 27), (16, 31)], fill=(150, 112, 74))
    for x, y in ((9, 5), (18, 5), (11, 1), (16, 1), (13, 9)):
        d.ellipse([x, y, x + 6, y + 6], fill=violet)
        d.ellipse([x, y, x + 4, y + 4], fill=pale)
    d.ellipse([13, 5, 19, 10], fill=(250, 214, 110))
    d.point([(15, 7), (17, 7), (16, 8)], fill=(180, 118, 34))
    d.point([(4, 4), (3, 5), (5, 5), (4, 6), (27, 10), (28, 3), (5, 12)], fill=pale)


SHAPES = {
    'frozen_potato': frozen_potato, 'dried_cod': dried_cod, 'millet_dango': millet_dango, 'dried_apricot': dried_apricot,
    'coconut': coconut, 'green_banana': green_banana, 'dried_fish': dried_fish, 'glowing_mushroom': glowing_mushroom,
    'brown_sugar': brown_sugar, 'tonic': tonic, 'hardtack': hardtack, 'sake': sake,
    'home_letter': letter, 'bitter_pills': pills, 'bandage': bandage, 'paradise_herb': paradise_herb,
}
