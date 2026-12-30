"""共同作業者が足した32個の能力（丙の予備隊から弱点の四番負ケまで）の絵。人や動物は描かず、道具や物で表す。"""
from ability_brush import *  # noqa: F403


# ===== 丙 =====
def spare_bats(d):
    """予備隊。立てかけて並べた、出番を待つ2本の棒。"""
    for x, lean, color, light in ((4, 4, BROWN, BROWN_LIGHT), (11, 4, STRAW_DARK, STRAW_LIGHT)):
        shape(d, color, (x, 17), (x + lean, 8), (x + lean + 3, 9), (x + 3, 18))
        line(d, x + 1, 16, x + lean, 9, light)
        line(d, x + lean + 1, 8, x + lean + 3, 4, color, 2)
        line(d, x + lean + 2, 4, x + lean + 4, 4, INK)
    box(d, 4, 19, 19, 19, STONE)


def horseshoe(d):
    """早馬。風を切る蹄鉄。"""
    d.arc([8, 4, 19, 17], 150, 30, fill=STEEL, width=3)
    box(d, 8, 11, 10, 17, STEEL)
    box(d, 17, 11, 19, 17, STEEL)
    d.arc([8, 4, 19, 17], 180, 280, fill=STEEL_LIGHT)
    box(d, 8, 17, 11, 18, STEEL_DARK)
    box(d, 16, 17, 19, 18, STEEL_DARK)
    dots(d, INK, (9, 10), (9, 14), (18, 10), (18, 14), (12, 6), (15, 6))
    for x, y in ((4, 7), (4, 11), (4, 15)):
        line(d, x, y, x + 1, y, BLUE)


def tasseled_spear(d):
    """一番槍。赤い房の付いた槍。"""
    line(d, 4, 19, 13, 10, BROWN, 2)
    line(d, 4, 18, 12, 10, BROWN_LIGHT)
    shape(d, STEEL_LIGHT, (19, 4), (18, 9), (15, 10), (13, 8), (14, 5))
    line(d, 18, 5, 14, 9, STEEL)
    shape(d, RED, (11, 9), (14, 12), (15, 16), (12, 14), (11, 17), (10, 13), (7, 12), (9, 11))
    line(d, 11, 10, 13, 12, RED_LIGHT)


def slide_trail(d):
    """滑リ込ミ。土に長く残ったすべり跡と、その先の塁。"""
    box(d, 4, 4, 19, 19, STRAW)
    box(d, 4, 9, 13, 14, BROWN)
    line(d, 4, 10, 13, 10, BROWN_DARK)
    line(d, 4, 13, 13, 13, BROWN_DARK)
    line(d, 4, 8, 11, 8, STRAW_LIGHT)
    line(d, 4, 15, 11, 15, STRAW_LIGHT)
    box(d, 12, 7, 18, 16, INK)
    box(d, 13, 8, 17, 14, WHITE)
    line(d, 13, 15, 17, 15, STONE)
    dots(d, STRAW_DARK, (6, 5), (12, 5), (17, 5), (8, 18), (15, 18))


def canvas_truck(d):
    """増援。幌をかけた輸送の車。"""
    shape(d, OLIVE, (4, 7), (6, 5), (12, 5), (12, 14), (4, 14))
    line(d, 6, 5, 11, 5, OLIVE_LIGHT)
    line(d, 7, 6, 7, 13, OLIVE_DARK)
    line(d, 10, 6, 10, 13, OLIVE_DARK)
    shape(d, OLIVE_DARK, (13, 8), (16, 8), (17, 11), (19, 11), (19, 15), (13, 15))
    box(d, 14, 9, 15, 11, BLUE_LIGHT)
    box(d, 4, 14, 19, 15, OLIVE_DARK)
    dots(d, GOLD_LIGHT, (19, 13))
    for x in (5, 14):
        disc(d, x, 14, x + 4, 18, INK)
        box(d, x + 2, 16, x + 2, 16, STEEL_LIGHT)


# ===== 乙 =====
def bench_and_voice(d):
    """控エノ声。控えの長椅子から上がる声。"""
    box(d, 4, 14, 19, 15, BROWN)
    line(d, 4, 14, 19, 14, BROWN_LIGHT)
    box(d, 5, 16, 6, 19, BROWN_DARK)
    box(d, 17, 16, 18, 19, BROWN_DARK)
    box(d, 5, 4, 18, 9, WHITE)
    shape(d, WHITE, (8, 9), (12, 9), (8, 12))
    box(d, 8, 5, 9, 7, RED)
    box(d, 11, 5, 12, 7, RED)
    box(d, 14, 5, 15, 7, RED)
    dots(d, RED, (8, 8), (11, 8), (14, 8))


def loaded_clip(d):
    """固メ撃チ。5発まとめた弾。"""
    for i in range(5):
        y = 4 + i * 3
        box(d, 7, y, 13, y + 1, GOLD)
        line(d, 7, y, 13, y, GOLD_LIGHT)
        box(d, 14, y, 17, y + 1, (196, 104, 60))
        dots(d, (226, 142, 92), (18, y), (14, y))
    box(d, 4, 4, 6, 18, STEEL_DARK)
    line(d, 4, 4, 4, 18, STEEL_LIGHT)


def tug_rope(d):
    """均衡破リ。真ん中の杭から、片側へ引かれた綱の印。"""
    box(d, 4, 9, 19, 11, STRAW_LIGHT)
    for x in range(4, 20, 3):
        line(d, x, 11, x + 1, 9, BROWN)
    box(d, 14, 8, 16, 12, RED)
    shape(d, RED, (14, 12), (16, 12), (18, 17), (15, 15), (12, 17))
    line(d, 14, 8, 14, 13, RED_LIGHT)
    box(d, 6, 4, 7, 19, BLUE)
    line(d, 6, 4, 6, 19, BLUE_LIGHT)


def lens_on_ball(d):
    """眼力。球の縫い目を大きく映す虫めがね。"""
    line(d, 14, 14, 18, 18, BROWN, 3)
    line(d, 14, 13, 18, 17, BROWN_LIGHT)
    disc(d, 4, 4, 15, 15, STEEL_DARK)
    disc(d, 5, 5, 14, 14, BLUE_LIGHT)
    disc(d, 6, 6, 13, 13, WHITE)
    line(d, 8, 7, 8, 12, RED)
    line(d, 11, 7, 11, 12, RED)
    dots(d, RED, (7, 8), (7, 11), (12, 8), (12, 11))


def smoke_coil(d):
    """持久戦。ゆっくり燃える、うずまきの線香。"""
    d.ellipse([4, 7, 19, 19], outline=GREEN_DARK, width=2)
    d.ellipse([8, 10, 15, 16], outline=GREEN, width=2)
    box(d, 5, 11, 7, 12, (0, 0, 0, 0))
    line(d, 6, 14, 8, 14, GREEN_DARK)
    box(d, 5, 10, 6, 10, ORANGE)
    dots(d, GOLD_LIGHT, (5, 10))
    line(d, 6, 7, 5, 6, STEEL_LIGHT)
    line(d, 5, 5, 7, 4, STEEL_LIGHT)


def tank(d):
    """強行突破。横から見た戦車。"""
    box(d, 7, 6, 13, 10, OLIVE)
    line(d, 7, 6, 13, 6, OLIVE_LIGHT)
    box(d, 14, 7, 19, 8, STEEL_DARK)
    line(d, 14, 7, 19, 7, STEEL)
    shape(d, OLIVE, (5, 10), (17, 10), (19, 13), (4, 13))
    line(d, 6, 10, 16, 10, OLIVE_LIGHT)
    shape(d, OLIVE_DARK, (4, 13), (19, 13), (19, 16), (17, 18), (6, 18), (4, 16))
    for x in (6, 10, 14):
        box(d, x, 15, x + 2, 16, STEEL_LIGHT)
    dots(d, INK, (9, 8))


def half_drawn_blade(d):
    """抜キ打チ。さやから抜きかけた刀。"""
    line(d, 4, 16, 9, 16, RED_DARK, 4)
    line(d, 4, 15, 9, 15, RED_LIGHT)
    box(d, 9, 14, 9, 17, GOLD)
    box(d, 10, 15, 13, 16, STEEL_LIGHT)
    line(d, 10, 16, 13, 16, STEEL)
    box(d, 14, 13, 14, 18, GOLD)
    box(d, 15, 14, 19, 17, NIGHT)
    dots(d, CREAM, (16, 15), (18, 15), (17, 16))
    shape(d, WHITE, (11, 4), (12, 7), (15, 8), (12, 9), (11, 12), (10, 9), (7, 8), (10, 7))


def watchtower(d):
    """見張リ番。高い見張り台。"""
    shape(d, BROWN_DARK, (11, 4), (12, 4), (18, 8), (5, 8))
    line(d, 7, 7, 11, 4, BROWN_LIGHT)
    box(d, 7, 9, 16, 10, NIGHT)
    box(d, 10, 9, 13, 10, GOLD_LIGHT)
    box(d, 6, 11, 17, 12, BROWN)
    line(d, 6, 11, 17, 11, BROWN_LIGHT)
    line(d, 8, 13, 6, 19, BROWN, 2)
    line(d, 15, 13, 17, 19, BROWN, 2)
    line(d, 8, 14, 16, 18, BROWN_DARK)
    line(d, 15, 14, 7, 18, BROWN_DARK)


def fast_shell(d):
    """高初速弾。尾を引いて飛ぶ、とがった弾。"""
    shape(d, STEEL, (11, 8), (15, 8), (19, 11), (19, 12), (15, 15), (11, 15))
    line(d, 11, 9, 15, 9, STEEL_LIGHT)
    line(d, 11, 14, 15, 14, STEEL_DARK)
    box(d, 9, 8, 10, 15, GOLD)
    line(d, 9, 8, 10, 8, GOLD_LIGHT)
    for y, x in ((9, 5), (11, 4), (12, 4), (14, 6)):
        line(d, x, y, 7, y, ORANGE)
    d.arc([12, 4, 20, 19], 285, 315, fill=BLUE)
    d.arc([12, 4, 20, 19], 45, 75, fill=BLUE)


def sword_guard(d):
    """業物。刀のつばを、正面から見た所。"""
    disc(d, 4, 4, 19, 19, STEEL_DARK)
    d.ellipse([4, 4, 19, 19], outline=GOLD, width=2)
    line(d, 7, 6, 10, 5, GOLD_LIGHT)
    shape(d, INK, (11, 7), (12, 7), (13, 9), (13, 15), (12, 16), (11, 16), (10, 15), (10, 9))
    line(d, 11, 9, 11, 14, STEEL_LIGHT)
    disc(d, 6, 10, 8, 13, INK)
    disc(d, 15, 10, 17, 13, INK)


def mended_cup(d):
    """立チ直リ。割れ目を金でつないだ茶わん。"""
    shape(d, CREAM, (4, 7), (19, 7), (18, 12), (15, 16), (8, 16), (5, 12))
    box(d, 9, 17, 14, 18, STONE)
    disc(d, 4, 5, 19, 9, STONE_DARK)
    line(d, 17, 13, 15, 15, STONE_LIGHT)
    d.line([(9, 9), (11, 11), (9, 13), (12, 16)], fill=GOLD, width=2)
    d.line([(11, 11), (14, 12), (17, 10)], fill=GOLD, width=1)
    line(d, 6, 5, 17, 5, WHITE)


def lit_hut(d):
    """不寝番。月夜に、窓だけ明るい番小屋。"""
    disc(d, 14, 4, 18, 8, GOLD_LIGHT)
    d.ellipse([16, 3, 20, 7], fill=(0, 0, 0, 0))
    shape(d, BROWN, (9, 6), (10, 6), (16, 11), (4, 11))
    line(d, 5, 10, 9, 6, BROWN_LIGHT)
    box(d, 5, 12, 14, 18, BROWN_DARK)
    box(d, 7, 13, 12, 16, GOLD_LIGHT)
    line(d, 9, 13, 9, 16, BROWN_DARK)
    box(d, 4, 18, 19, 19, OLIVE_DARK)
    dots(d, WHITE, (5, 5), (18, 12))


def broken_baton(d):
    """首級。折れた、大将の采配。"""
    line(d, 4, 19, 8, 15, RED_DARK, 2)
    dots(d, GOLD, (5, 18), (7, 16))
    line(d, 11, 13, 14, 8, RED_DARK, 2)
    box(d, 13, 5, 16, 7, GOLD)
    for dx, end in ((-4, 13), (-1, 15), (2, 16), (4, 14)):
        line(d, 15, 7, 15 + dx, end, WHITE, 2)
    line(d, 16, 8, 17, 15, STONE_LIGHT)
    dots(d, GOLD, (8, 12), (10, 16), (7, 13))


def jaw_trap(d):
    """仕留メ役。口を開けて待つ鉄のわな。"""
    for flip in (0, 1):
        at = (lambda x: 23 - x) if flip else (lambda x: x)
        shape(d, STEEL if flip else STEEL_LIGHT, (at(9), 16), (at(4), 11), (at(4), 5), (at(6), 5), (at(6), 10), (at(11), 15))
        for x, y in ((6, 5), (6, 8), (8, 11)):
            shape(d, WHITE, (at(x), y), (at(x + 3), y + 1), (at(x), y + 2))
    box(d, 5, 17, 18, 18, STEEL_DARK)
    box(d, 10, 15, 13, 16, RED)


def mask_and_throw(d):
    """鉄砲肩。捕手の面と、まっすぐ飛ぶ球。"""
    d.rounded_rectangle([4, 9, 12, 19], 3, fill=INK, outline=STEEL)
    line(d, 8, 10, 8, 18, STEEL)
    for y in (12, 14, 16):
        line(d, 5, y, 11, y, STEEL_LIGHT)
    ball(d, 14, 4)
    box(d, 5, 5, 12, 5, ORANGE)
    box(d, 8, 6, 12, 7, GOLD)


def glove_in_dust(d):
    """飛ビ込ミ。土けむりを上げて、球へ伸ばしたグラブ。"""
    shape(d, STRAW, (4, 19), (4, 16), (6, 17), (7, 14), (10, 17), (13, 16), (15, 17), (18, 15), (19, 19))
    line(d, 5, 18, 17, 18, STRAW_LIGHT)
    for x, top in ((7, 7), (9, 5), (11, 5)):
        box(d, x, top, x + 1, 11, BROWN)
        line(d, x, top, x, 11, BROWN_LIGHT)
    shape(d, BROWN, (7, 10), (13, 10), (17, 8), (18, 10), (14, 15), (9, 15), (7, 13))
    line(d, 9, 12, 12, 12, BROWN_DARK)
    ball(d, 13, 4)


# ===== 甲 =====
def winning_card(d):
    """切リ札。伏せた札の前に出した、光る1枚。"""
    shape(d, BLUE, (4, 8), (9, 6), (11, 17), (7, 19))
    line(d, 5, 9, 8, 17, BLUE_LIGHT)
    shape(d, BLUE_DARK, (19, 8), (14, 6), (12, 17), (16, 19))
    line(d, 18, 9, 15, 17, BLUE_LIGHT)
    box(d, 8, 4, 15, 16, WHITE)
    d.rectangle([8, 4, 15, 16], outline=GOLD)
    shape(d, GOLD, (11, 6), (12, 6), (13, 9), (14, 10), (13, 11), (12, 14), (11, 14), (10, 11), (9, 10), (10, 9))


def fire_hose(d):
    """火消シ。炎に水をかける筒先。"""
    flame(d, 11, 8, (RED, ORANGE, GOLD_LIGHT))
    box(d, 10, 19, 19, 19, BROWN_DARK)
    line(d, 4, 14, 7, 11, GOLD_DARK, 3)
    line(d, 4, 13, 7, 10, GOLD_LIGHT)
    d.arc([7, 4, 18, 18], 200, 320, fill=BLUE, width=2)
    d.arc([7, 4, 18, 18], 215, 310, fill=BLUE_LIGHT)
    dots(d, BLUE, (18, 8), (19, 10), (9, 5))


def pillbox(d):
    """最後ノ砦。土に埋まった、石の陣地。"""
    shape(d, STONE, (7, 7), (16, 7), (19, 11), (19, 16), (4, 16), (4, 11))
    line(d, 7, 7, 16, 7, STONE_LIGHT)
    line(d, 6, 8, 4, 11, STONE_LIGHT)
    box(d, 7, 11, 16, 12, INK)
    box(d, 11, 11, 19, 11, STEEL_DARK)
    line(d, 6, 14, 17, 14, STONE_DARK)
    shape(d, GREEN, (4, 15), (7, 17), (12, 16), (17, 17), (19, 15), (19, 19), (4, 19))
    line(d, 4, 16, 7, 18, GREEN_LIGHT)
    for x in (9, 13):
        dots(d, GREEN, (x, 6), (x + 1, 5))


def night_to_dawn(d):
    """夜通シ。左は月の夜、右は日の出。"""
    box(d, 4, 4, 11, 15, NIGHT)
    box(d, 12, 4, 19, 15, PINK_LIGHT)
    disc(d, 5, 5, 10, 10, GOLD_LIGHT)
    disc(d, 7, 4, 11, 8, NIGHT)
    dots(d, WHITE, (9, 12), (5, 13), (10, 6))
    d.pieslice([12, 9, 19, 19], 180, 360, fill=RED)
    line(d, 14, 10, 16, 10, RED_LIGHT)
    line(d, 13, 6, 18, 6, WHITE)
    box(d, 4, 15, 19, 19, OLIVE_DARK)
    line(d, 12, 15, 19, 15, OLIVE_LIGHT)


def cast_net(d):
    """一網打尽。投げ網にかかった、2つの球。"""
    shape(d, STRAW_LIGHT, (11, 4), (12, 4), (19, 15), (17, 18), (6, 18), (4, 15))
    ball(d, 5, 11)
    ball(d, 12, 11)
    for x in (4, 8, 15, 19):
        line(d, 11 if x < 12 else 12, 5, x, 15, BROWN)
    line(d, 9, 8, 14, 8, BROWN)
    line(d, 7, 12, 16, 12, BROWN)
    for x in (5, 9, 13, 17):
        box(d, x, 18, x + 1, 19, STEEL_DARK)
    box(d, 11, 4, 12, 5, RED)


def tracer_throw(d):
    """曳光弾。夜空を横切り、本塁へ向かう光。"""
    shape(d, WHITE, (12, 15), (18, 15), (18, 17), (15, 19), (12, 17))
    line(d, 4, 4, 13, 11, RED, 2)
    line(d, 5, 5, 13, 12, ORANGE)
    line(d, 9, 8, 14, 12, GOLD_LIGHT)
    disc(d, 12, 9, 16, 13, GOLD_LIGHT)
    disc(d, 13, 10, 15, 12, WHITE)
    dots(d, STEEL_LIGHT, (14, 5), (18, 8), (6, 12), (8, 17))


# ===== 弱点 =====
def shy_door(d):
    """人見知リ。少しだけ開いたふすま。"""
    box(d, 4, 4, 19, 19, BROWN)
    box(d, 5, 6, 9, 18, CREAM)
    box(d, 10, 6, 12, 18, NIGHT)
    box(d, 13, 6, 18, 18, CREAM)
    line(d, 9, 6, 9, 18, BROWN_DARK)
    line(d, 13, 6, 13, 18, BROWN_DARK)
    box(d, 15, 11, 16, 12, INK)
    box(d, 6, 11, 7, 12, INK)
    line(d, 14, 15, 18, 15, BLUE_LIGHT)
    line(d, 5, 16, 8, 16, BLUE_LIGHT)


def hooked_ball(d):
    """引掛ケ癖。釣り針に引っかかった球。"""
    line(d, 14, 4, 14, 7, STONE)
    d.ellipse([13, 6, 16, 9], outline=STEEL_DARK)
    ball(d, 4, 11, 8)
    line(d, 15, 9, 15, 14, STEEL_DARK, 2)
    d.arc([7, 9, 16, 19], 0, 170, fill=STEEL_DARK, width=2)
    line(d, 7, 14, 7, 11, STEEL_DARK)
    line(d, 7, 11, 9, 13, STEEL_DARK)


def overfull_box(d):
    """詰メ甘シ。ふたが閉まらず、中身がはみ出た旅行かばん。"""
    box(d, 4, 12, 19, 19, BROWN)
    line(d, 4, 12, 4, 18, BROWN_LIGHT)
    for x in (6, 16):
        box(d, x, 12, x + 1, 19, BROWN_DARK)
    box(d, 11, 14, 12, 15, GOLD)
    box(d, 5, 9, 18, 11, WHITE)
    shape(d, RED, (12, 9), (17, 9), (17, 14), (15, 16), (13, 14))
    shape(d, BROWN, (4, 7), (18, 4), (19, 7), (5, 10))
    line(d, 4, 7, 18, 4, BROWN_LIGHT)


def open_cage(d):
    """走ラレ癖。戸が開いて、空になった鳥かご。"""
    box(d, 8, 4, 9, 5, GOLD_DARK)
    d.pieslice([4, 5, 14, 15], 180, 360, fill=WHITE)
    box(d, 4, 10, 14, 17, WHITE)
    d.arc([4, 5, 14, 15], 180, 360, fill=GOLD_DARK)
    for x, top in ((4, 10), (6, 7), (8, 6), (10, 6), (12, 7), (14, 10)):
        line(d, x, top, x, 17, GOLD_DARK)
    box(d, 9, 10, 13, 16, NIGHT)
    box(d, 4, 18, 15, 19, GOLD_DARK)
    d.rectangle([15, 9, 19, 16], fill=WHITE, outline=GOLD)
    line(d, 17, 9, 17, 16, GOLD)


def crushed_by_four(d):
    """四番負ケ。「4」の札につぶされた球。"""
    box(d, 5, 4, 18, 13, BROWN)
    line(d, 5, 4, 18, 4, BROWN_LIGHT)
    line(d, 12, 5, 12, 12, WHITE, 2)
    line(d, 12, 5, 8, 9, WHITE, 2)
    line(d, 8, 10, 15, 10, WHITE, 2)
    disc(d, 4, 14, 19, 19, WHITE)
    line(d, 7, 15, 8, 18, RED)
    line(d, 16, 15, 15, 18, RED)
    line(d, 11, 14, 12, 17, INK)
