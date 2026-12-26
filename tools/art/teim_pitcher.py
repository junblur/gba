"""テイムの投手の部品。作者の絵（tools/art/source/teim_pitcher.webp）から作る。

見本は1ドットが10画素。soldier_pitcher.webp と同じ体の位置で、帽子のつばが広い分だけ左から読む。
頭は右の本塁を見ている「構え」、胴は「構え」「基本」「投球」、浮いた軸足は「投球」の靴の裏を使う。
「投球」の頭は左を向いているので使わない。「他部隊」の絵は読まない。グラブは、自軍の共通の絵を使う。
"""
import os
from collections import Counter

from PIL import Image

import soldier_parts as base
import soldier_pitcher as shared

SOURCE = os.path.join(base.HERE, 'source', 'teim_pitcher.webp')
PITCH = shared.PITCH
CELLS = {'base': (0, 100), 'set': (780, 100), 'throw': (30, 1100)}      # 左上の画素
CELL_SIZE = (74, 78)
INK = (66, 21, 14)
VEST, VEST_SHADE = (205, 91, 49), (164, 61, 34)
SHIRT, SHIRT_SHADE = (250, 224, 180), (202, 170, 126)
HAIR, HAIR_SHADE, HAIR_DARK, HAIR_LIGHT = (252, 198, 98), (210, 143, 58), (116, 62, 16), (255, 234, 170)
SCARF, SCARF_SHADE = (184, 62, 62), (120, 44, 58)
SKIN, SKIN_SHADE = (254, 197, 148), (236, 146, 104)
HAT, HAT_LIGHT, HAT_SHADE, HAT_DARK = (175, 105, 52), (208, 142, 88), (134, 71, 37), (102, 50, 30)
BELT, BUCKLE = (139, 100, 60), (184, 164, 160)
WHITE = (240, 232, 228)
HAIRS = (HAIR, HAIR_SHADE, HAIR_DARK, HAIR_LIGHT)
PALETTE = [INK, HAT, HAT_LIGHT, HAT_SHADE, HAT_DARK, *HAIRS, SKIN, SKIN_SHADE, VEST, VEST_SHADE, SHIRT, SHIRT_SHADE, SCARF, SCARF_SHADE, BELT, BUCKLE]
HAT_COLORS = [INK, HAT, HAT_LIGHT, HAT_SHADE, HAT_DARK]
FACE_COLORS = [INK, *HAIRS, SKIN, SKIN_SHADE]
SHOE_COLORS = [INK, HAT_SHADE, HAT_DARK, WHITE, BUCKLE]

HEAD_ROWS = 47                               # ここまでは頭だけ。この下は、髪の先とあごの線
NECK = (34, 48)
CHIN = {47: range(38, 54), 48: range(44, 50)}
HAIR_END = 50
CROWN_LEFT = 36                              # いちばん上の2行は、ここより左に帽子がない
HAIR_ROWS = 31                               # つばの下で、ここまでは髪だけ
BRIM_BOTTOM = [(10, 33), (15, 34), (37, 34), (40, 32), (45, 31), (47, 30), (50, 29), (52, 28), (54, 27), (55, 26), (59, 27)]     # つばの下の端（列, 行）

# 胴の、行ごとの左端と右端の列。1つめの数字は最初の行
COATS = {
    'side': ('set', (32, 48), 48, [
        (24, 38), (23, 39), (23, 40), (22, 40), (22, 40), (22, 41), (21, 41), (21, 41), (21, 41), (20, 41),
        (20, 41), (20, 41), (20, 41), (20, 41), (21, 41), (21, 41), (23, 40), (25, 38)]),
    'square': ('base', (37, 48), 48, [
        (28, 46), (27, 47), (27, 47), (27, 47), (27, 47), (27, 47), (26, 48), (26, 48), (26, 48), (26, 48),
        (26, 48), (26, 49), (26, 49), (27, 49), (27, 48), (27, 48), (28, 47), (30, 44)]),
    'open': ('throw', (37, 47), 47, [
        (29, 44), (29, 45), (29, 45), (29, 46), (29, 46), (28, 47), (28, 47), (28, 47), (28, 48), (27, 48),
        (27, 48), (27, 48), (27, 48), (27, 48), (27, 47), (27, 46), (28, 43), (30, 38)]),
}
BELT_ROWS = {'side': 59, 'square': 59, 'open': 58}     # ここから下は、ベルトとズボン
CLOTHES, WAIST = (INK, VEST, VEST_SHADE, SCARF, SCARF_SHADE), (INK, HAT_SHADE, HAT_DARK, BELT)
SLEEVES = {                                  # 見本で腕に隠れているところ（行ごとの、隠れ始めの列）
    'side': {**{y: 36 for y in range(48, 58)}, 58: 38},
    'square': {},
    'open': {47: 43, 48: 44, 49: 45},
}
GUN = ('set', (38, 59, 43, 67))              # 「構え」の腰の拳銃（左, 上, 右, 下）
HAND_BOX, HAND_CENTER, HAND_R, HAND = (48, 52, 62, 66), (55, 58.6), 6.3, (55, 59)
FOOT_BOX, FOOT = (39, 67, 62, 77), (52, 77)
SOLE_BOX, SOLE = (46, 63, 63, 77), (55, 77)


def is_green(color):
    """背景の緑と、輪郭線ににじんだ緑"""
    r, g, b = color
    return g > r + 6 and g > b + 12


def nearest(color, colors):
    return min(colors, key=lambda c: base.distance(c, color))


def dots(sheet, name, box, colors):
    """見本の box（左, 上, 右, 下のドット。右と下は含まない）を、colors の色だけで読む。"""
    left, top = CELLS[name]
    out = Image.new('RGBA', CELL_SIZE)
    for y in range(box[1], box[3]):
        for x in range(box[0], box[2]):
            spots = [(left + x * PITCH + i, top + y * PITCH + j) for i in (3, 5, 7) for j in (3, 5, 7)]
            block = [sheet.getpixel(spot) for spot in spots if spot[0] < sheet.width and spot[1] < sheet.height]
            solid = [c for c in block if not is_green(c)]
            if len(solid) * 2 > len(spots):
                out.putpixel((x, y), Counter(nearest(c, colors) for c in solid).most_common(1)[0][0] + (255,))
    return out


def in_circle(im, keep):
    """手につながった袖を切り離し、切り口に輪郭線を引く。"""
    cut = base.take(im, keep)
    out = cut.copy()
    for y in range(1, im.height - 1):
        for x in range(1, im.width - 1):
            is_edge = any(not cut.getpixel(spot)[3] for spot in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
            if cut.getpixel((x, y))[3]:
                color = cut.getpixel((x, y))[:3]
                out.putpixel((x, y), (INK if is_edge else color if color in (SKIN, SKIN_SHADE) else SKIN) + (255,))
    return out


def brim_bottom(x):
    return next(row for (column, row) in reversed(BRIM_BOTTOM) if x >= column) if x >= BRIM_BOTTOM[0][0] else HEAD_ROWS


def head(sheet):
    box = (0, 0, CELL_SIZE[0], HAIR_END)
    read = lambda colors: dots(sheet, 'set', box, colors)
    hat, hair, face = read(HAT_COLORS), read([INK, *HAIRS]), read([*FACE_COLORS, SCARF, SCARF_SHADE])
    out = Image.new('RGBA', CELL_SIZE)
    for y in range(HAIR_END):
        for x in range(CELL_SIZE[0]):
            color = (hat if y < brim_bottom(x) else hair if y < HAIR_ROWS else face).getpixel((x, y))
            is_tip = x < 40 and color[:3] in HAIRS
            is_chin = x in CHIN.get(y, ()) and color[:3] in (INK, SKIN, SKIN_SHADE)
            is_speck = y < 2 and x < CROWN_LEFT
            if not is_speck and color[:3] not in (SCARF, SCARF_SHADE) and (y < HEAD_ROWS or is_tip or is_chin):
                out.putpixel((x, y), color)
    return out


def coat(sheet, view):
    name, _, top, spans = COATS[view]
    belt, end = BELT_ROWS[view], top + len(spans)
    source = dots(sheet, name, (0, top, CELL_SIZE[0], belt), [*CLOTHES, *HAIRS, SHIRT, SHIRT_SHADE])
    waist = dots(sheet, name, (0, belt, CELL_SIZE[0], end), WAIST)
    source.paste(waist, (0, 0), waist)
    out = Image.new('RGBA', CELL_SIZE)
    for y, (left, right) in enumerate(spans, top):
        for x in range(left, right + 1):
            color = source.getpixel((x, y))
            is_edge = y in (top, top + len(spans) - 1) or x in (left, right)
            is_hidden = x >= SLEEVES[view].get(y, right + 1) or color[:3] not in (*CLOTHES, *WAIST) or not color[3]
            plain = HAT_DARK if y >= belt else VEST_SHADE if x > right - 3 else VEST
            out.putpixel((x, y), (INK if is_edge else plain if is_hidden else color[:3]) + (255,))
    if view == 'side':
        gun = dots(sheet, *GUN, [INK, HAT_SHADE, HAT_DARK, BUCKLE])
        out.paste(gun, (0, 0), gun)
    return out


def parts():
    sheet = Image.open(SOURCE).convert('RGB')
    circle = lambda x, y: (x - HAND_CENTER[0]) ** 2 + (y - HAND_CENTER[1]) ** 2 <= HAND_R ** 2
    return {
        'near_head_back': shared.near(head(sheet), NECK),
        **{f'near_core_back_{view}': shared.near(coat(sheet, view), COATS[view][1]) for view in COATS},
        'near_foot_right': shared.near(dots(sheet, 'base', FOOT_BOX, SHOE_COLORS), FOOT),
        'near_foot_sole': shared.near(dots(sheet, 'throw', SOLE_BOX, SHOE_COLORS), SOLE),
        'near_hand_right': shared.near(in_circle(dots(sheet, 'base', HAND_BOX, [INK, SKIN, SKIN_SHADE]), circle), HAND),
    }
