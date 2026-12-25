#!/usr/bin/env python3
"""黒田専用の部品を、作者の絵（tools/art/source/kuroda.webp）と
kuroda_back.webp（投手の後ろ姿）から作り、js/kuroda_art.js に書く。

使い方: python3 tools/art/kuroda_parts.py
自軍の黒田だけに使う。作り方は summer_cap.py にある。
後ろ姿は頭だけに「基本」を使う（「にやり」は頭が傾いている）。胴・靴・グラブは自軍の共通の絵を使う。
"""
import os

from PIL import Image

import soldier_parts as base
import summer_back
import summer_cap

BACK_SOURCE = os.path.join(base.HERE, 'source', 'kuroda_back.webp')
SKIN, SKIN_SHADE = (231, 153, 103), (200, 118, 72)
HAIR, HAIR_DARK, HAIR_LIGHT = (86, 68, 58), (68, 46, 38), (132, 110, 102)
WHITE = (255, 255, 255)
EYE, BELT, SHOE = (104, 62, 46), (91, 53, 20), (122, 70, 32)
GUMS, GUMS_SHADE, RED = (216, 96, 96), (154, 64, 64), (211, 59, 53)
CAP, CAP_SHADE = summer_cap.CLOTH[:2]
CAP_BOTTOM = 28                        # これより上は帽子
FACE = (14, 28, 50, 49)                # 顔（左, 上, 右, 下）
BESIDE_EYES = (14, 28, 50, 44)         # 顔のうち、服の色が入らない範囲
OPEN_MOUTH = 12                        # 口の中の色がこれより多ければ、口を開けている
# 「にやり」の口。右の端が上がった線
SMIRK = [*((x, 46) for x in range(28, 34)), (34, 45), (35, 45), (36, 44), (37, 44)]
SPECK_ROW = 70                         # 靴の上に残る、ズボンのすその線
# 正面の星と金具は、見本が小さくて形がくずれるので、測った位置に引き直す
STAR_TOP = 10
STAR_ROWS = ((31, 32), (31, 32), range(28, 36), range(28, 36), range(30, 34), range(30, 34), (29, 30, 33, 34), (29, 34))
STAR = [(x, STAR_TOP + y) for y, row in enumerate(STAR_ROWS) for x in row]
FRONT_BUTTONS = [(9, 23), (9, 24), (54, 23), (54, 24)]
HEAD_ROWS = 50
FLAPS = (range(0, 18), range(45, 64))  # 垂れ布の列
COLLAR = range(24, 41)                 # 襟の列。頭と一緒に動かし、胴とのすき間をふさぐ


def with_star(im):
    out = im.copy()
    for y in range(STAR_TOP - 1, STAR_TOP + 9):
        for x in range(26, 39):
            if im.getpixel((x, y))[:3] == summer_cap.GOLD:
                out.putpixel((x, y), CAP + (255,))
    summer_back.paint(out, STAR, summer_cap.GOLD)
    return out


def mouth_color(color, is_open, is_smirk):
    """口のまわりの色をそろえる。変えないなら None。"""
    is_line = color in (EYE, BELT, SHOE)
    if is_open:
        return summer_cap.INK if is_line else GUMS_SHADE if color == RED else None
    if is_line or color in (GUMS, GUMS_SHADE):
        return SKIN if is_smirk else summer_cap.INK
    return None


def clean_face(im):
    """混ざった色の粒を直し、星と金具を引き直す。"""
    mouth = [im.getpixel((x, y))[:3] for x in range(24, 40) for y in range(42, 50)]
    is_open = sum(color in (GUMS, GUMS_SHADE, WHITE) for color in mouth) > OPEN_MOUTH
    is_smirk = not is_open and im.getpixel((29, 45))[:3] in (SKIN, SKIN_SHADE)      # 口の線が、水平ではない

    def fixed(x, y, color):
        if y < CAP_BOTTOM:
            return summer_cap.INK if color in (EYE, BELT, SHOE, GUMS_SHADE, HAIR, HAIR_DARK) else None
        if color in (HAIR_LIGHT, *summer_cap.CLOTH) and summer_cap.is_in(BESIDE_EYES, x, y):
            return SKIN
        if y < base.HEAD_BOTTOM and color in (HAIR, HAIR_DARK, HAIR_LIGHT) and y > 46:
            return summer_cap.INK
        if summer_cap.is_in(summer_cap.MOUTH_BOX, x, y):
            return mouth_color(color, is_open, is_smirk)
        if y < base.HEAD_BOTTOM - 2 and color in (BELT, SHOE, GUMS, GUMS_SHADE):
            return SKIN_SHADE if summer_cap.is_in(FACE, x, y) else HAIR_DARK
        return None

    out = summer_back.without_fringe(summer_back.repaint(im, fixed))
    for x in range(im.width):
        out.putpixel((x, SPECK_ROW), (0, 0, 0, 0))
    out = with_star(out)
    summer_back.paint(out, FRONT_BUTTONS, summer_cap.GOLD)
    if is_smirk:
        summer_back.paint(out, SMIRK, summer_cap.INK)
    return out


def clean_back(im):
    """帽子と垂れ布に混ざった茶色を、布の影にする。"""
    is_brown = lambda color: color in (EYE, BELT, SHOE, GUMS_SHADE)
    return summer_back.repaint(im, lambda x, y, color: CAP_SHADE if y < HEAD_ROWS and is_brown(color) else None)


def back_parts(person, near):
    sheet = Image.open(BACK_SOURCE).convert('RGB')
    cell = clean_back(summer_cap.cell(person, sheet, 'base'))
    head = summer_back.cut_head(cell, HEAD_ROWS, FLAPS, COLLAR)
    hand = summer_back.without_fringe(base.take(cell, base.in_hand('right')))     # 正面の見本より大きくて、形がきれい
    return {
        f'near_head_back_{person.look}': near(head, summer_cap.NECK),
        f'near_hand_right_{person.look}': near(hand, base.HANDS['right']),
    }


KURODA = summer_cap.Person(
    look='kuroda',
    label='黒田',
    script='kuroda_parts.py',
    frame=summer_cap.INK,                                        # 眼鏡はかけていない
    back_parts=back_parts,
    finish_face=clean_face,
    palette=[
        summer_cap.INK, *summer_cap.CLOTH,
        HAIR, HAIR_DARK, HAIR_LIGHT,
        SKIN, SKIN_SHADE,
        WHITE, (212, 212, 230), EYE,         # 白目と歯・その影・瞳
        summer_cap.GOLD, RED, BELT, SHOE,   # 星と金具・襟章・ベルト・靴
        (112, 196, 236), (186, 238, 252),                        # 涙・その光
        GUMS, GUMS_SHADE,                            # 口の中・その影
    ],
)

if __name__ == '__main__':
    summer_cap.write(KURODA)
