"""主人公（専用の絵がない自軍の隊員も共通）の投手の部品。作者の絵（tools/art/source/soldier_pitcher.webp）から作る。

見本は1ドットが10画素なので、縮めずにそのまま読む。
頭は右の本塁を見ている「構え」だけを使う。「投球」の頭は左を向いているので使わない。
「他部隊」の絵は読まない。腕は動きに合わせられないので、胴だけを切り出す。
"""
import os
from collections import Counter

from PIL import Image

import soldier_parts as base
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'soldier_pitcher.webp')
PITCH = 10                      # 見本の1ドットの画素数
SCALE = 1.4                     # 見本の頭身を、ほかの投手の大きさに合わせる倍率
GLOVE_SCALE = 1.6               # グラブは、ほかの投手のものと同じ大きさにする
CELLS = {'base': (90, 110), 'set': (840, 110), 'throw': (70, 1100)}      # 左上の画素
CELL_SIZE = (68, 78)
HEAD_ROWS = 47                  # 頭の行数。この下は胴
NECK = (28, HEAD_ROWS)
INK, GOLD = summer_cap.INK, summer_cap.GOLD
CAP, CAP_SHADE, FLAP, FLAP_SHADE = summer_cap.CLOTH
BELT, SHOE = (91, 53, 20), (121, 72, 36)
SKIN, SKIN_SHADE = (253, 203, 151), (230, 158, 122)
HAIR, HAIR_LIGHT = (66, 46, 46), (86, 67, 62)
WHITE, WHITE_SHADE = (255, 255, 255), (204, 200, 228)
RED = (214, 50, 40)
LEATHER, LEATHER_SHADE = (168, 88, 40), (136, 64, 32)

CLOTH_ROW = 27                  # 帽子の下の端。ここから垂れ布と髪
CAP_COLORS = [INK, CAP, CAP_SHADE, FLAP, FLAP_SHADE, GOLD, SHOE]
CLOTH_COLORS = [INK, FLAP, FLAP_SHADE, HAIR, HAIR_LIGHT]
COAT_COLORS = [INK, CAP, CAP_SHADE, BELT]
SHOE_COLORS = [INK, BELT, SHOE, WHITE, WHITE_SHADE]
GLOVE_COLORS = [INK, LEATHER, LEATHER_SHADE, SKIN]

# 胴の、行ごとの左端と右端の列（腕との境の線まで）。1つめの数字は最初の行
COATS = {
    'side': ('set', (26, HEAD_ROWS), 47, [
        (18, 31), (18, 32), (17, 33), (16, 34), (16, 34), (16, 35), (15, 35), (14, 35), (14, 35), (14, 35),
        (14, 35), (14, 35), (14, 35), (15, 36), (16, 36), (16, 35), (17, 35), (19, 33), (25, 32)]),
    'square': ('base', (28, HEAD_ROWS), 47, [
        (19, 36), (19, 36), (18, 36), (18, 37), (18, 37), (17, 38), (17, 38), (17, 38), (17, 38), (17, 38),
        (17, 38), (17, 38), (16, 39), (16, 39), (16, 39), (18, 37), (19, 36), (21, 34)]),
    'open': ('throw', (34, HEAD_ROWS), 48, [
        (26, 40), (25, 41), (25, 41), (25, 42), (25, 42), (24, 43), (24, 43), (23, 43), (23, 44), (23, 44),
        (23, 45), (23, 45), (23, 43), (23, 42), (23, 41), (25, 37), (27, 33)]),
}
# 見本で腕に隠れているところ（行ごとの、隠れ始めの列）と、ベルトの行。服とベルトの色で埋める
HIDDEN = {
    'side': {**dict(zip(range(48, 60), (31, 31, 30, 30, 31, 31, 32, 33, 32, 33, 32, 32))), 60: 33},
    'square': {56: 36, 57: 36, 58: 36},
    'open': {53: 41, 54: 40, 55: 40},
}
BELT_ROWS = {'side': range(57, 60), 'square': range(56, 59), 'open': range(53, 56)}
COLLAR_TABS = {'square': [(22, 48), (23, 48), (32, 48), (33, 48)]}     # 赤い襟章
# 腰の小物入れは、見本のにじみを除いて描き直す（左端の列, 上端の行, 形）
SMALL_POUCH = ('######', '#cccc#', '#cssc#', '#cccc#', '######')
POUCH = ('#######', '#ccccc#', '#csssc#', '#ccccc#', '#######')
POUCHES = {'side': (14, 54, SMALL_POUCH), 'square': (18, 55, POUCH), 'open': (26, 55, POUCH)}
MARKS = {'#': INK, 'c': CAP, 's': CAP_SHADE}
# 「基本」の手と右の靴の範囲（左, 上, 右, 下）、手を切り出す円（中心, 半径）、部品の基準点
HAND_BOX, HAND_CIRCLE, HAND = (40, 52, 53, 64), ((45.5, 57.5), 6.1), (46, 58)
FOOT_BOX, FOOT = (30, 66, 55, 76), (43, 76)
SOLE, GLOVE = (51, 77), (10, 59)


def near(im, anchor, scale=SCALE):
    return base.encode(base.enlarge(im, scale), [v * scale for v in anchor])


def dots(sheet, name, box, colors):
    """見本の box（左, 上, 右, 下のドット。右と下は含まない）を、colors の色だけで読む。"""
    left, top = CELLS[name]
    out = Image.new('RGBA', CELL_SIZE)
    for y in range(box[1], box[3]):
        for x in range(box[0], box[2]):
            block = [sheet.getpixel((left + x * PITCH + i, top + y * PITCH + j)) for i in (3, 5, 7) for j in (3, 5, 7)]
            solid = [c for c in block if not base.is_background(c)]
            if len(solid) * 2 > len(block):
                nearest = Counter(min(colors, key=lambda c: base.distance(c, pixel)) for pixel in solid)
                out.putpixel((x, y), nearest.most_common(1)[0][0] + (255,))
    return out


def coat(sheet, view, has_pouch=True):
    name, _, top, spans = COATS[view]
    source = dots(sheet, name, (min(left for left, _ in spans), top, max(right for _, right in spans) + 1, top + len(spans)), COAT_COLORS)
    out = Image.new('RGBA', CELL_SIZE)
    for y, (left, right) in enumerate(spans, top):
        is_end = y in (top, top + len(spans) - 1)
        for x in range(left, right + 1):
            is_edge = is_end or x in (left, right)
            is_hidden = x >= HIDDEN[view].get(y, right)
            plain = BELT if y in BELT_ROWS[view] else CAP_SHADE if x > right - 3 else CAP
            color = INK + (255,) if is_edge else plain + (255,) if is_hidden else source.getpixel((x, y))
            is_stray = has_pouch and color[:3] == BELT and y > POUCHES[view][1] + 3 and x < POUCHES[view][0] + 7     # 小物入れの下のにじみ
            out.putpixel((x, y), color if color[3] and not is_stray else CAP + (255,))
    for spot in COLLAR_TABS.get(view, []):
        out.putpixel(spot, RED + (255,))
    if not has_pouch:
        return out
    left, top, shape = POUCHES[view]
    for y, row in enumerate(shape, top):
        for x, mark in enumerate(row, left):
            out.putpixel((x, y), MARKS[mark] + (255,))
    return out


def head(sheet, skin):
    """夏帽の頭。skin は肌と、その影の色。"""
    out = dots(sheet, 'set', (0, 0, 57, CLOTH_ROW), CAP_COLORS)
    for box in ((0, CLOTH_ROW, 57, HEAD_ROWS), (0, HEAD_ROWS, 15, HEAD_ROWS + 2)):     # 左の垂れ布だけ、すそが長い
        cloth = dots(sheet, 'set', box, [*CLOTH_COLORS, *skin])
        out.paste(cloth, (0, 0), cloth)
    for x in range(14, 46):     # 襟足と右の垂れ布の、下の線
        out.putpixel((x, HEAD_ROWS), INK + (255,))
    return out


def without_shoulder(im, jaw):
    """あごの下に写った、肩と腕の線を消す。jaw は {行: あごの線の右端の列}。"""
    return base.take(im, lambda x, y: x <= jaw.get(y, im.width))


def in_circle(im, center, radius):
    """手やグラブにつながった袖を切り離し、切り口に輪郭線を引く。"""
    out = base.take(im, lambda x, y: (x - center[0]) ** 2 + (y - center[1]) ** 2 <= radius ** 2)
    cut = out.copy()
    for y in range(1, im.height - 1):
        for x in range(1, im.width - 1):
            is_edge = any(not cut.getpixel(spot)[3] for spot in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
            if cut.getpixel((x, y))[3] and is_edge:
                out.putpixel((x, y), INK + (255,))
    return out


def hand(sheet, skin):
    return in_circle(dots(sheet, 'base', HAND_BOX, [INK, *skin]), *HAND_CIRCLE)


def gear(sheet):
    """靴・靴の裏・グラブ。相手の投手も、色を変えて同じ形を使う。"""
    return {
        'foot': dots(sheet, 'base', FOOT_BOX, SHOE_COLORS),
        'sole': dots(sheet, 'throw', (42, 63, 60, 77), SHOE_COLORS),
        'glove': in_circle(dots(sheet, 'base', (3, 52, 17, 66), GLOVE_COLORS), (9.5, 58.5), 7),
    }


def parts():
    sheet = Image.open(SOURCE).convert('RGB')
    skin = (SKIN, SKIN_SHADE)
    worn = gear(sheet)
    return {
        'near_head_back_own': near(head(sheet, skin), NECK),
        **{f'near_core_back_{view}_own': near(coat(sheet, view), COATS[view][1]) for view in COATS},
        'near_foot_right_own': near(worn['foot'], FOOT),
        'near_foot_sole_own': near(worn['sole'], SOLE),
        'near_hand_right_own': near(hand(sheet, skin), HAND),
        'near_glove_own': near(worn['glove'], GLOVE, GLOVE_SCALE),
    }
