"""あとから足した良い能力（丙・乙・甲）の絵。両面のある能力もここ。人や動物は描かず、道具や物で表す。"""
from ability_brush import *  # noqa: F403


# ===== 丙 =====
def hunting_bow(d):
    """左腕狩リ。引きしぼった狩りの弓。"""
    d.arc([1, 3, 16, 20], 285, 75, fill=BROWN, width=2)
    d.arc([1, 3, 15, 20], 300, 60, fill=BROWN_LIGHT)
    line(d, 11, 4, 6, 11, CREAM)
    line(d, 6, 12, 11, 19, CREAM)
    line(d, 6, 11, 17, 11, STRAW, 2)
    shape(d, STEEL_LIGHT, (16, 8), (19, 11), (19, 12), (16, 15))
    line(d, 4, 9, 7, 11, RED, 2)
    line(d, 4, 14, 7, 12, RED, 2)


def burst_gate(d):
    """正面突破。真ん中を破られた木の門。"""
    box(d, 4, 4, 19, 19, BROWN)
    for x in (4, 8, 15, 19):
        line(d, x, 4, x, 19, BROWN_DARK)
    box(d, 4, 6, 19, 7, STEEL_DARK)
    box(d, 4, 16, 19, 17, STEEL_DARK)
    shape(d, INK, (11, 6), (13, 9), (17, 8), (15, 12), (17, 16), (12, 15), (8, 17), (9, 13), (6, 10), (10, 9))
    shape(d, GOLD_LIGHT, (12, 9), (13, 11), (15, 10), (14, 12), (15, 14), (12, 14), (10, 15), (10, 12), (9, 11), (11, 11))


def flank_arrow(d):
    """側面攻撃。陣の横腹を突く矢印。"""
    box(d, 5, 4, 10, 19, BLUE)
    line(d, 5, 4, 5, 19, BLUE_LIGHT)
    for y in (7, 11, 15):
        line(d, 6, y, 10, y, BLUE_DARK)
    shape(d, RED, (9, 11), (14, 6), (14, 9), (19, 9), (19, 14), (14, 14), (14, 17))
    line(d, 14, 9, 19, 9, RED_LIGHT)
    line(d, 10, 11, 13, 8, RED_LIGHT)


def barbed_wire(d):
    """匍匐前進。草の上に張った鉄条網。"""
    for x in (5, 17):
        box(d, x, 4, x + 1, 16, BROWN)
        line(d, x, 4, x, 16, BROWN_LIGHT)
    for y in (6, 11):
        line(d, 4, y, 19, y, STEEL_DARK)
        for x in (9, 14):
            line(d, x - 1, y - 1, x + 1, y + 1, STEEL_DARK)
            line(d, x - 1, y + 1, x + 1, y - 1, STEEL_DARK)
    box(d, 4, 17, 19, 19, GREEN)
    for x in (4, 8, 11, 15, 18):
        line(d, x, 15, x, 17, GREEN_LIGHT)


def pickaxe(d):
    """工兵魂。つるはし。"""
    line(d, 6, 18, 14, 9, BROWN, 2)
    line(d, 6, 17, 13, 9, BROWN_LIGHT)
    shape(d, STEEL, (6, 5), (11, 4), (16, 7), (19, 12), (18, 17), (16, 12), (13, 9), (10, 7))
    line(d, 7, 5, 11, 5, STEEL_LIGHT)
    line(d, 12, 5, 16, 8, STEEL_LIGHT)
    box(d, 13, 7, 15, 9, STEEL_DARK)


def split_shield(d):
    """捨テ身。二つに割れて捨てられた盾。"""
    shape(d, STEEL, (4, 5), (11, 4), (9, 8), (12, 11), (9, 14), (10, 18), (5, 13))
    line(d, 4, 5, 10, 4, STEEL_LIGHT)
    line(d, 4, 6, 5, 12, STEEL_LIGHT)
    shape(d, STEEL_DARK, (14, 6), (19, 7), (19, 14), (14, 19), (13, 15), (15, 12), (13, 9))
    line(d, 14, 6, 19, 7, STEEL)
    box(d, 6, 8, 7, 9, GOLD_LIGHT)
    box(d, 16, 10, 17, 11, GOLD_LIGHT)


def great_axe(d):
    """荒武者。大まさかり。"""
    line(d, 14, 4, 14, 19, BROWN, 2)
    line(d, 13, 4, 13, 19, BROWN_LIGHT)
    shape(d, STEEL, (12, 6), (8, 5), (5, 3), (5, 16), (8, 13), (12, 12))
    line(d, 4, 5, 4, 14, STEEL_LIGHT, 2)
    line(d, 5, 4, 8, 6, STEEL_LIGHT)
    box(d, 15, 7, 18, 11, STEEL_DARK)
    box(d, 12, 16, 15, 17, RED)


def padlock(d):
    """左封ジ。大きな錠前。"""
    d.arc([7, 3, 16, 15], 180, 360, fill=STEEL, width=2)
    d.arc([7, 3, 16, 15], 190, 260, fill=STEEL_LIGHT)
    box(d, 5, 10, 18, 19, GOLD)
    line(d, 5, 10, 17, 10, GOLD_LIGHT)
    line(d, 5, 10, 5, 18, GOLD_LIGHT)
    line(d, 6, 19, 18, 19, GOLD_DARK)
    box(d, 10, 12, 13, 14, INK)
    box(d, 11, 11, 12, 17, INK)
    box(d, 10, 16, 13, 17, INK)


def mortar_arc(d):
    """間接射撃。丘を越える弾道。"""
    shape(d, GREEN, (8, 19), (12, 11), (14, 11), (18, 19))
    line(d, 9, 17, 12, 11, GREEN_LIGHT)
    line(d, 4, 17, 7, 11, OLIVE_DARK, 3)
    line(d, 4, 15, 6, 11, OLIVE_LIGHT)
    box(d, 4, 18, 8, 19, OLIVE)
    dots(d, RED, (8, 8), (9, 7), (11, 5), (12, 5), (14, 5), (15, 6))
    disc(d, 16, 7, 19, 11, STEEL_DARK)
    dots(d, STEEL_LIGHT, (17, 8))


def periscope(d):
    """待チ伏セ。草むらから出た潜望鏡。"""
    box(d, 7, 8, 10, 17, STEEL)
    line(d, 7, 8, 7, 17, STEEL_LIGHT)
    line(d, 10, 10, 10, 17, STEEL_DARK)
    box(d, 7, 4, 14, 9, STEEL)
    line(d, 7, 4, 14, 4, STEEL_LIGHT)
    box(d, 14, 3, 18, 10, STEEL_DARK)
    box(d, 16, 4, 18, 9, BLUE_LIGHT)
    dots(d, WHITE, (17, 5), (16, 6), (17, 6))
    shape(d, GREEN, (4, 19), (4, 13), (6, 17), (9, 14), (11, 17), (14, 13), (15, 17), (19, 14), (19, 19))
    line(d, 4, 14, 5, 17, GREEN_LIGHT)
    line(d, 14, 14, 14, 17, GREEN_LIGHT)


def mess_pot(d):
    """炊事当番。火にかけた鍋。"""
    d.arc([6, 3, 17, 14], 180, 360, fill=STEEL_DARK)
    box(d, 5, 9, 18, 10, STEEL_LIGHT)
    shape(d, STEEL_DARK, (5, 11), (18, 11), (17, 15), (15, 16), (8, 16), (6, 15))
    line(d, 6, 11, 7, 14, STEEL)
    line(d, 9, 8, 14, 8, WHITE)
    for x in (6, 10, 14):
        shape(d, ORANGE, (x + 1, 16), (x + 3, 19), (x - 1, 19))
        dots(d, GOLD_LIGHT, (x + 1, 19), (x + 1, 18))


def tea_stalk(d):
    """験担ギ。茶柱の立った湯のみ。"""
    shape(d, BLUE, (5, 9), (18, 9), (17, 18), (15, 19), (8, 19), (6, 18))
    line(d, 6, 11, 7, 17, BLUE_LIGHT)
    line(d, 6, 14, 17, 14, WHITE)
    disc(d, 5, 6, 18, 12, CREAM)
    disc(d, 6, 7, 17, 11, GREEN)
    line(d, 11, 4, 11, 9, BROWN_LIGHT, 2)
    line(d, 9, 8, 9, 8, GREEN_LIGHT)


def song_sheet(d):
    """軍歌演習。歌の譜面。"""
    box(d, 4, 4, 19, 19, CREAM)
    line(d, 5, 19, 19, 19, STONE_LIGHT)
    for y in (7, 10, 13, 16):
        line(d, 5, y, 18, y, STONE_LIGHT)
    for x, y in ((6, 13), (13, 11)):
        disc(d, x, y, x + 3, y + 3, INK)
    line(d, 9, 6, 9, 14, INK)
    line(d, 16, 5, 16, 12, INK)
    line(d, 9, 6, 16, 5, RED, 2)


# ===== 乙 =====
def mountain_road(d):
    """迂回攻撃。山を回りこむ矢印。"""
    shape(d, GREEN_DARK, (7, 19), (11, 10), (12, 10), (16, 19))
    line(d, 9, 17, 11, 11, GREEN)
    box(d, 11, 10, 12, 11, WHITE)
    d.arc([4, 4, 18, 22], 180, 345, fill=RED, width=2)
    d.arc([4, 4, 18, 22], 190, 270, fill=RED_LIGHT)
    shape(d, RED, (13, 12), (20, 12), (17, 17), (16, 17))


def center_wedge(d):
    """中央突破。列を割って進む矢印。"""
    for x0, x1 in ((4, 7), (16, 19)):
        for y in (8, 12, 16):
            box(d, x0, y, x1, y + 2, BLUE)
            line(d, x0, y, x1, y, BLUE_LIGHT)
    shape(d, RED, (11, 4), (12, 4), (17, 10), (14, 10), (14, 19), (9, 19), (9, 10), (6, 10))
    line(d, 9, 11, 9, 19, RED_LIGHT)
    line(d, 7, 10, 11, 5, RED_LIGHT)


def signal_whistle(d):
    """呼応突撃。合図の笛。"""
    disc(d, 4, 8, 13, 17, GOLD)
    d.arc([4, 8, 13, 17], 170, 270, fill=GOLD_LIGHT)
    box(d, 8, 8, 19, 12, GOLD)
    line(d, 8, 8, 19, 8, GOLD_LIGHT)
    line(d, 13, 12, 19, 12, GOLD_DARK)
    box(d, 11, 8, 13, 10, INK)
    disc(d, 7, 11, 10, 14, GOLD_DARK)
    for x0, y0, x1, y1 in ((9, 6, 8, 4), (12, 6, 12, 4), (15, 6, 16, 4)):
        line(d, x0, y0, x1, y1, RED)
    line(d, 6, 17, 6, 19, BROWN)


def bamboo_lance(d):
    """竹槍術。高めの球へ向けた竹槍。"""
    line(d, 4, 19, 13, 10, GREEN, 3)
    line(d, 4, 17, 12, 9, GREEN_LIGHT)
    for x, y in ((6, 16), (10, 12)):
        line(d, x - 1, y - 1, x + 2, y + 2, GREEN_DARK)
    shape(d, STRAW_LIGHT, (12, 8), (19, 4), (15, 11))
    line(d, 15, 10, 19, 4, STRAW_DARK)
    ball(d, 4, 4)


def locomotive(d):
    """猪突猛進。正面から見た機関車。"""
    box(d, 10, 3, 13, 5, STEEL_DARK)
    disc(d, 5, 5, 18, 17, STEEL_DARK)
    d.arc([5, 5, 18, 17], 180, 280, fill=STEEL_LIGHT)
    disc(d, 9, 8, 14, 13, GOLD_LIGHT)
    box(d, 11, 9, 12, 10, WHITE)
    box(d, 4, 15, 19, 16, RED)
    line(d, 4, 15, 19, 15, RED_LIGHT)
    shape(d, STEEL, (6, 17), (17, 17), (19, 19), (4, 19))
    for x in (8, 12, 16):
        line(d, x, 17, x, 19, INK)


def flashlight(d):
    """夜戦専門。闇を照らす携帯電灯。"""
    shape(d, GOLD_LIGHT, (11, 10), (17, 4), (19, 4), (19, 14), (13, 13))
    shape(d, WHITE, (12, 10), (18, 6), (18, 11), (13, 12))
    line(d, 5, 18, 10, 13, OLIVE, 3)
    line(d, 4, 17, 9, 12, OLIVE_LIGHT)
    shape(d, STEEL, (9, 10), (14, 14), (12, 16), (7, 12))
    line(d, 8, 11, 9, 10, STEEL_LIGHT)
    dots(d, RED, (7, 15), (8, 15))


def scrub_bucket(d):
    """蛆虫根性。しごきの雑巾がけのバケツ。"""
    d.arc([6, 3, 17, 13], 180, 360, fill=STEEL_DARK)
    shape(d, STEEL, (5, 9), (18, 9), (16, 19), (7, 19))
    line(d, 6, 10, 8, 18, STEEL_LIGHT)
    line(d, 16, 11, 15, 18, STEEL_DARK)
    box(d, 5, 8, 18, 9, BLUE_LIGHT)
    shape(d, CREAM, (10, 8), (18, 8), (19, 14), (16, 13), (15, 15), (13, 12), (11, 13))
    line(d, 12, 10, 14, 10, STONE)
    line(d, 16, 10, 17, 12, STONE)


def lone_tent(d):
    """一匹狼。月の下に、ひとつだけの天幕。"""
    disc(d, 14, 4, 18, 8, GOLD_LIGHT)
    shape(d, OLIVE, (9, 7), (10, 7), (16, 17), (4, 17))
    shape(d, OLIVE_LIGHT, (9, 7), (4, 17), (7, 17))
    shape(d, INK, (10, 11), (12, 17), (8, 17))
    box(d, 4, 18, 19, 19, GREEN_DARK)
    line(d, 17, 15, 17, 17, ORANGE)
    dots(d, GOLD_LIGHT, (17, 17), (6, 5), (12, 5))


def twin_edge(d):
    """諸刃ノ剣。自分も傷つける剣。"""
    shape(d, STEEL_LIGHT, (11, 3), (9, 6), (9, 13), (11, 13))
    shape(d, STEEL, (12, 3), (14, 6), (14, 13), (12, 13))
    line(d, 14, 6, 14, 12, RED)
    line(d, 9, 6, 9, 12, RED)
    box(d, 6, 14, 17, 15, GOLD)
    line(d, 6, 14, 17, 14, GOLD_LIGHT)
    box(d, 11, 16, 12, 18, BROWN)
    box(d, 10, 19, 13, 19, GOLD)
    dots(d, RED, (16, 10), (16, 11), (7, 8), (7, 9))


def rolling_waves(d):
    """波状攻撃。続けて寄せる波。"""
    for y, color, light in ((4, BLUE_LIGHT, WHITE), (9, BLUE, WHITE), (14, BLUE_DARK, BLUE_LIGHT)):
        for x in (4, 12):
            shape(d, color, (x, y + 5), (x, y + 3), (x + 3, y), (x + 6, y), (x + 5, y + 2), (x + 7, y + 4), (x + 7, y + 5))
            line(d, x + 2, y + 1, x + 6, y, light)
            line(d, x, y + 3, x + 1, y + 2, light)


def paper_seal(d):
    """奇策封ジ。貼り付けた封じ札。"""
    box(d, 4, 9, 19, 14, STEEL_DARK)
    line(d, 4, 9, 19, 9, STEEL)
    for x in (5, 17):
        line(d, x, 11, x, 12, INK)
    box(d, 8, 4, 15, 19, WHITE)
    line(d, 9, 19, 15, 19, STONE_LIGHT)
    box(d, 9, 5, 14, 6, RED)
    for y in (8, 11, 14):
        line(d, 10, y, 13, y, INK)
        dots(d, INK, (13, y + 1) if y != 11 else (10, y + 1))
    dots(d, INK, (12, 10), (11, 13))
    box(d, 10, 16, 13, 17, RED)


def buried_mines(d):
    """地雷原。土に埋めて並べた地雷を、上から見た所。"""
    box(d, 4, 4, 19, 19, BROWN)
    dots(d, BROWN_DARK, (5, 13), (6, 18), (11, 5), (12, 12), (18, 12), (18, 18), (17, 5))
    dots(d, BROWN_LIGHT, (13, 6), (4, 15), (12, 19), (19, 11))
    for x, y in ((4, 5), (12, 6), (8, 13)):
        disc(d, x - 1, y - 1, x + 7, y + 7, INK)
        disc(d, x, y, x + 6, y + 6, STEEL)
        d.arc([x, y, x + 6, y + 6], 170, 290, fill=STEEL_LIGHT)
        box(d, x + 2, y + 2, x + 4, y + 4, RED)


def lit_match(d):
    """短期決戦。燃えつきる前のマッチ。"""
    line(d, 6, 19, 12, 11, STRAW, 2)
    line(d, 6, 18, 11, 11, STRAW_LIGHT)
    line(d, 11, 13, 13, 10, BROWN_DARK, 2)
    flame(d, 10, 3, (ORANGE, GOLD, WHITE))
    box(d, 12, 15, 19, 19, RED)
    box(d, 12, 17, 19, 19, BROWN)
    line(d, 12, 15, 19, 15, RED_LIGHT)


def crossed_rifles(d):
    """白兵戦。着剣して交えた二丁の銃。"""
    for a, b, c, e in ((4, 8, 14, 19), (19, 15, 9, 4)):
        line(d, a, 18, b, 13, BROWN, 3)
        line(d, b, 13, c, 7, STEEL_DARK, 2)
        line(d, c, 7, e, 3, STEEL_LIGHT)
    dots(d, GOLD, (7, 14), (16, 14), (13, 8), (10, 8))
    line(d, 5, 16, 7, 14, BROWN_LIGHT)


def smoke_can(d):
    """陽動作戦。煙がたなびく発煙筒。"""
    for x, y, size, color in ((8, 10, 4, STONE_LIGHT), (10, 7, 6, WHITE), (13, 4, 6, STONE_LIGHT), (8, 3, 6, WHITE), (4, 4, 4, STONE_LIGHT)):
        disc(d, x, y, x + size, y + size, color)
    line(d, 14, 9, 17, 9, STONE)
    line(d, 9, 8, 12, 8, STONE)
    line(d, 5, 18, 9, 14, RED, 4)
    line(d, 4, 16, 8, 12, RED_LIGHT)
    line(d, 6, 14, 9, 17, GOLD_LIGHT)
    dots(d, ORANGE, (10, 12), (11, 12), (11, 13))


def open_gate(d):
    """木戸御免。片方が開いた木戸。"""
    box(d, 4, 4, 19, 6, BROWN_DARK)
    line(d, 4, 4, 19, 4, BROWN_LIGHT)
    for x in (5, 17):
        box(d, x, 7, x + 1, 19, BROWN_DARK)
    box(d, 7, 7, 16, 19, GOLD_LIGHT)
    box(d, 7, 16, 16, 19, STRAW)
    shape(d, BROWN, (7, 7), (11, 9), (11, 19), (7, 19))
    line(d, 9, 9, 9, 19, BROWN_DARK)
    line(d, 7, 8, 7, 19, BROWN_LIGHT)
    line(d, 7, 13, 11, 14, BROWN_DARK)
    box(d, 13, 7, 16, 11, RED)
    line(d, 15, 9, 15, 11, RED_DARK)


def votive_tablet(d):
    """必勝祈願。球を描いた絵馬。"""
    line(d, 11, 4, 10, 7, RED)
    line(d, 12, 4, 13, 7, RED)
    shape(d, STRAW, (4, 10), (11, 7), (12, 7), (19, 10), (19, 18), (4, 18))
    line(d, 4, 10, 11, 7, BROWN)
    line(d, 12, 7, 19, 10, BROWN)
    line(d, 4, 18, 19, 18, STRAW_DARK)
    line(d, 4, 11, 4, 17, STRAW_LIGHT)
    box(d, 11, 8, 12, 8, BROWN_DARK)
    ball(d, 5, 11)
    line(d, 14, 11, 14, 16, RED, 2)
    line(d, 17, 11, 17, 15, BROWN_DARK)


def megaphone(d):
    """音頭取リ。声を届けるメガホン。"""
    shape(d, RED, (7, 10), (15, 4), (15, 18), (7, 13))
    line(d, 7, 10, 14, 5, RED_LIGHT)
    box(d, 4, 9, 7, 14, CREAM)
    disc(d, 13, 4, 17, 18, CREAM)
    disc(d, 14, 6, 16, 16, BROWN_DARK)
    box(d, 8, 14, 10, 17, BROWN)
    dots(d, GOLD, (19, 7), (19, 11), (19, 15))


def go_board(d):
    """機略縦横。碁盤と石。"""
    box(d, 4, 4, 19, 19, STRAW)
    for i in (6, 10, 14, 18):
        line(d, i, 4, i, 19, STRAW_DARK)
        line(d, 4, i, 19, i, STRAW_DARK)
    for x, y, color, light in ((4, 4, INK, STEEL), (12, 4, WHITE, WHITE), (8, 8, WHITE, WHITE), (12, 12, INK, STEEL), (4, 12, WHITE, WHITE), (8, 15, INK, STEEL)):
        disc(d, x, y, x + 4, y + 4, color)
        dots(d, light, (x + 1, y + 1))
        if color == WHITE:
            line(d, x + 1, y + 4, x + 3, y + 4, STONE)


# ===== 甲 =====
def half_ring(d):
    """片翼包囲。片側から大きく囲む矢印。"""
    d.arc([4, 4, 19, 19], 90, 300, fill=RED, width=3)
    d.arc([4, 4, 19, 19], 170, 270, fill=RED_LIGHT)
    shape(d, RED, (15, 3), (20, 8), (13, 9))
    box(d, 10, 10, 14, 14, BLUE)
    line(d, 10, 10, 14, 10, BLUE_LIGHT)
    shape(d, RED, (11, 14), (17, 17), (11, 20))


def signal_flare(d):
    """総攻撃。突撃を知らせる信号弾。"""
    d.arc([5, 7, 27, 33], 185, 262, fill=STONE_LIGHT, width=2)
    shape(d, RED, (13, 3), (15, 6), (19, 8), (15, 10), (13, 14), (11, 10), (7, 8), (11, 6))
    disc(d, 11, 6, 15, 10, ORANGE)
    box(d, 12, 7, 14, 9, GOLD_LIGHT)
    dots(d, WHITE, (13, 8))
    dots(d, RED_LIGHT, (8, 4), (18, 4), (18, 12), (9, 12), (17, 16), (13, 17))
    box(d, 4, 18, 8, 19, OLIVE)


def crossfire(d):
    """集中砲火。一点に集まる砲弾。"""
    for x0, y0, x1, y1 in ((4, 4, 8, 8), (19, 4, 15, 8), (4, 19, 8, 15), (19, 19, 15, 15)):
        line(d, x0, y0, x1, y1, GOLD, 2)
        dots(d, RED_LIGHT, (x1, y1))
    shape(d, ORANGE, (11, 5), (13, 9), (18, 11), (13, 14), (11, 18), (9, 14), (5, 11), (9, 9))
    disc(d, 9, 9, 13, 13, GOLD_LIGHT)
    box(d, 11, 11, 11, 11, WHITE)


def great_cup(d):
    """大胆不敵。なみなみとついだ大杯。"""
    shape(d, RED, (4, 8), (19, 8), (16, 13), (13, 15), (10, 15), (7, 13))
    line(d, 6, 12, 9, 14, RED_LIGHT)
    disc(d, 4, 5, 19, 11, RED_DARK)
    disc(d, 5, 6, 18, 10, GOLD)
    line(d, 8, 7, 13, 7, GOLD_LIGHT)
    dots(d, WHITE, (9, 8), (14, 9))
    box(d, 10, 15, 13, 17, RED)
    box(d, 8, 18, 15, 19, RED_DARK)


def sunlit_cloud(d):
    """天佑神助。雲の切れ間に出た日。"""
    for x0, y0, x1, y1 in ((11, 3, 11, 4), (5, 5, 6, 6), (18, 5, 17, 6), (4, 10, 5, 10), (18, 10, 19, 10)):
        line(d, x0, y0, x1, y1, GOLD_LIGHT)
    disc(d, 7, 6, 16, 15, GOLD)
    d.arc([7, 6, 16, 15], 180, 280, fill=GOLD_LIGHT)
    for x, y, w, h in ((4, 14, 7, 5), (10, 12, 7, 7), (13, 15, 6, 4)):
        disc(d, x, y, x + w, y + h, WHITE)
    box(d, 6, 17, 17, 19, WHITE)
    line(d, 6, 19, 17, 19, BLUE_LIGHT)


def signpost(d):
    """独断専行。逆を向いた道しるべ。"""
    box(d, 11, 4, 12, 19, BROWN_DARK)
    shape(d, STRAW, (5, 5), (15, 5), (18, 7), (18, 8), (15, 10), (5, 10))
    line(d, 5, 5, 15, 5, STRAW_LIGHT)
    line(d, 7, 7, 13, 7, STRAW_DARK)
    shape(d, RED, (18, 12), (8, 12), (4, 14), (4, 15), (8, 17), (18, 17))
    line(d, 8, 12, 18, 12, RED_LIGHT)
    line(d, 8, 14, 15, 14, WHITE)


def beach_block(d):
    """水際作戦。波打ちぎわの防ぎの柵。"""
    box(d, 4, 16, 19, 19, STRAW)
    box(d, 4, 13, 19, 15, BLUE)
    for x in (4, 10, 16):
        line(d, x, 15, x + 2, 15, WHITE)
        line(d, x, 13, x + 3, 13, BLUE_LIGHT)
    line(d, 6, 4, 17, 17, STEEL_DARK, 3)
    line(d, 17, 4, 6, 17, STEEL, 3)
    line(d, 16, 4, 7, 15, STEEL_LIGHT)
    box(d, 10, 9, 13, 12, RED)


def one_and_six(d):
    """一六勝負。1の札と6の札。"""
    box(d, 4, 4, 11, 15, WHITE)
    line(d, 4, 15, 11, 15, STONE_LIGHT)
    box(d, 6, 7, 9, 12, RED)
    box(d, 5, 8, 10, 11, RED)
    dots(d, RED_LIGHT, (7, 8), (6, 9))
    d.rectangle([11, 7, 20, 20], fill=INK)
    box(d, 12, 8, 19, 19, WHITE)
    line(d, 12, 19, 19, 19, STONE_LIGHT)
    for x in (13, 17):
        for y in (10, 13, 16):
            box(d, x, y, x + 1, y + 1, BLUE_DARK)


def full_basket(d):
    """現地調達。山で集めた食べ物のかご。"""
    shape(d, WHITE, (6, 5), (9, 4), (10, 12), (7, 12))
    line(d, 5, 3, 7, 5, GREEN_LIGHT)
    line(d, 8, 3, 8, 4, GREEN)
    disc(d, 10, 6, 14, 11, RED)
    dots(d, RED_LIGHT, (11, 7))
    disc(d, 14, 5, 18, 10, ORANGE)
    dots(d, GOLD_LIGHT, (15, 6))
    line(d, 16, 4, 17, 4, GREEN)
    shape(d, STRAW, (4, 11), (19, 11), (17, 19), (6, 19))
    line(d, 4, 11, 19, 11, STRAW_LIGHT)
    for y in (13, 16):
        for x in range(6 + (y == 16), 18, 3):
            box(d, x, y, x + 1, y + 1, STRAW_DARK)


def green_arch(d):
    """凱旋。葉で飾った出迎えの門。"""
    d.arc([4, 4, 19, 22], 180, 360, fill=GREEN, width=4)
    box(d, 4, 13, 7, 19, GREEN)
    box(d, 16, 13, 19, 19, GREEN)
    for x, y in ((5, 15), (6, 10), (9, 6), (14, 6), (17, 10), (18, 15), (17, 18), (6, 18)):
        dots(d, GREEN_LIGHT, (x, y), (x - 1, y))
    box(d, 8, 9, 15, 11, WHITE)
    line(d, 9, 10, 14, 10, RED)
    for x, y, color in ((10, 14, RED), (13, 13, GOLD), (11, 17, BLUE), (14, 17, RED)):
        dots(d, color, (x, y))
