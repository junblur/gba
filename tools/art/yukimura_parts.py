#!/usr/bin/env python3
"""雪村（北嶺守備隊の宿敵）の、会話の画面の立ち絵を、作者の絵（tools/art/source/yukimura.webp）から作る。

使い方: python3 tools/art/talk_parts.py （このファイルの figures を使い、img/talk/yukimura.png に書く）
襟章は、見本の6番目「他部隊の兵」と同じ青にする。後ろ姿の yukimura_back.webp は、まだ使っていない。
"""
import os
from types import SimpleNamespace

from PIL import Image

import soldier_parts as base
import summer_back
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'yukimura.webp')
INK = summer_cap.INK
CLOTH, CLOTH_SHADE = (148, 125, 45), (116, 95, 32)
FUR, FUR_SHADE, FUR_DARK = (218, 196, 158), (184, 157, 118), (140, 112, 84)
SKIN, SKIN_SHADE, STUBBLE = (253, 206, 170), (232, 162, 126), (222, 172, 142)
HAIR, EYE, MOUTH, TONGUE = (74, 66, 64), (104, 84, 78), (176, 96, 78), (226, 104, 100)
FUR_COLORS = (FUR, FUR_SHADE, FUR_DARK, CLOTH, CLOTH_SHADE)
RED, BLUE = (206, 66, 48), (40, 110, 218)
BELT, SHOE, SHOE_DARK = (82, 46, 20), (114, 66, 34), (88, 46, 24)
YUKIMURA = SimpleNamespace(frame=INK, palette=[
    INK, CLOTH, CLOTH_SHADE, FUR, FUR_SHADE, FUR_DARK, SKIN, SKIN_SHADE, STUBBLE, HAIR, EYE, MOUTH, TONGUE,
    RED, BELT, SHOE, SHOE_DARK, summer_cap.GOLD,
    (255, 255, 255), (212, 212, 230),        # 白目と靴下・その影
    (94, 202, 250), (182, 233, 252),         # 涙・その光
])
COLLAR_ROWS = range(50, 58)


CENTER = 31.5                          # 顔の中心の列（左右の列のあいだ）
CHEEK = (15, 40, 49, 50)               # ひげと口もとを引き直す範囲（左, 上, 右, 下）
KEPT = (INK, (255, 255, 255), (94, 202, 250), (182, 233, 252))     # 引き直すときに残す、輪郭と涙
# 縮めると乱れる口の線。左右をそろえて引き直す。驚きの口は、素材のまま使う
MOUTHS = {
    'base': [*((x, 45) for x in range(29, 35)), (28, 46), (35, 46)],
    'smirk': [*((x, 46) for x in range(28, 34)), (34, 45), (35, 45), (36, 44)],
    'kiai': [*((x, 45) for x in range(28, 36)), (27, 46), (36, 46)],
    'cry': [*((x, 45) for x in range(29, 35)), (28, 46), (35, 46), (27, 47), (36, 47)],
}
SHOCK_MOUTH = (26, 43, 38, 48)


def is_stubble(x, y):
    """あごの線と、口の両わきの無精ひげ。1ドットおきに置く。"""
    side = abs(x - CENTER)
    is_jaw = y >= 47 or (y >= 44 and side > 11)
    is_lip = y == 43 and 2 < side < 7
    return (is_jaw or is_lip) and (int(side) + y) % 2 == 0


def shaved(im, name):
    """口もとを肌の色に戻してから、口と無精ひげを引き直す。"""
    def fixed(x, y, color):
        is_mouth = name == 'shock' and summer_cap.is_in(SHOCK_MOUTH, x, y)
        if not summer_cap.is_in(CHEEK, x, y) or color in KEPT or color in FUR_COLORS or is_mouth:
            return None
        return STUBBLE if is_stubble(x, y) else SKIN
    out = summer_back.repaint(im, fixed)
    summer_back.paint(out, MOUTHS.get(name, []), MOUTH)
    return out


TASSELS = ((0, 48, 6, 58), (58, 48, 64, 58))     # 耳当ての先のひも。細いので、外周の粒を消す処理から外す
GAP_ROW = 70                           # 胴と靴のあいだ。見本に残る線のにじみを消す


def tidy(im):
    out = summer_back.without_fringe(im)
    for box in TASSELS:
        out.paste(im.crop(box), box[:2])
    out.paste((0, 0, 0, 0), (0, GAP_ROW, im.width, GAP_ROW + 1))
    return out


def figures():
    """表情ごとの全身。"""
    sheet = Image.open(SOURCE).convert('RGB')
    cells = {name: summer_cap.cell(YUKIMURA, sheet, name) for name in summer_cap.FACES}
    to_blue = lambda x, y, color: BLUE if color == RED and y in COLLAR_ROWS else None
    return {name: tidy(summer_back.repaint(shaved(im, name), to_blue)) for name, im in cells.items()}
