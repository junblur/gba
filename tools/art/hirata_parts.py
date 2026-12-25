#!/usr/bin/env python3
"""平田専用の部品を、作者の絵（tools/art/source/hirata.webp）と
hirata_back.webp（投手の後ろ姿）から作り、js/hirata_art.js に書く。

使い方: python3 tools/art/hirata_parts.py
自軍の平田だけに使う。作り方は summer_cap.py にある。
後ろ姿は頭だけに、本塁のほうへ少し向いた「にやり」を使う。胴・靴・グラブは自軍の共通の絵を使う。
"""
import os

from PIL import Image

import soldier_parts as base
import summer_back
import summer_cap

BACK_SOURCE = os.path.join(base.HERE, 'source', 'hirata_back.webp')
SKIN, SKIN_SHADE = (236, 150, 100), (208, 116, 72)
HAIR, HAIR_DARK, HAIR_LIGHT = (90, 66, 60), (68, 44, 42), (150, 122, 116)
EYE, MOUTH, SHOE = (122, 74, 54), (160, 78, 48), (122, 70, 32)
CAP_SHADE = summer_cap.CLOTH[1]
EYE_ROWS = range(35, 44)
BESIDE_EYES = (14, 35, 50, 47)         # 顔の、服の色が入らない範囲（左, 上, 右, 下）
# 後ろ姿の切り出し。HEAD_ROWS 行までは全部、その下は垂れ布と襟だけを残す
HEAD_ROWS = 50
FLAPS = (range(0, 18), range(45, 64))
COLLAR = range(24, 41)                 # 頭と一緒に動かし、胴とのすき間をふさぐ
BUTTONS = [(9, 23), (9, 24), (54, 23), (54, 24)]     # 帽子の横の金具。縮めるとつぶれるので引き直す


def repaint(im, new_color):
    """new_color(x, y, 色) が色を返したドットだけを、その色に変える。"""
    out = im.copy()
    for y in range(im.height):
        for x in range(im.width):
            color = im.getpixel((x, y))
            changed = color[3] and new_color(x, y, color[:3])
            if changed:
                out.putpixel((x, y), changed + (255,))
    return out


def clean_face(im):
    """髪に混ざった瞳の色と、目の横に混ざった服の色、輪郭線の外の粒を直す。"""
    def fixed(x, y, color):
        if color == EYE and y < EYE_ROWS.start:
            return HAIR
        if color in summer_cap.CLOTH and summer_cap.is_in(BESIDE_EYES, x, y):
            return SKIN
        return None
    return summer_back.without_fringe(repaint(im, fixed))


def clean_back(im):
    """帽子に混ざった髪と靴の色、襟に混ざった肌の色を直し、金具を引き直す。"""
    def fixed(x, y, color):
        if color in (HAIR, HAIR_DARK) and y < 10:
            return summer_cap.INK
        if color in (SHOE, EYE) and y < 28:
            return CAP_SHADE
        if color in (EYE, MOUTH, SKIN_SHADE) and y >= HEAD_ROWS:
            return summer_cap.INK
        return None
    out = repaint(im, fixed)
    summer_back.paint(out, BUTTONS, summer_cap.GOLD)
    return out


def back_head(cell):
    is_below = lambda x: x in COLLAR or any(x in columns for columns in FLAPS)
    cut = base.take(clean_back(cell), lambda x, y: y < HEAD_ROWS or y < base.HEAD_BOTTOM and is_below(x))
    return summer_back.without_fringe(summer_back.closed_below(cut, HEAD_ROWS - 3))


def back_parts(person, near):
    sheet = Image.open(BACK_SOURCE).convert('RGB')
    return {f'near_head_back_{person.look}': near(back_head(summer_cap.cell(person, sheet, 'smirk')), summer_cap.NECK)}


HIRATA = summer_cap.Person(
    look='hirata',
    label='平田',
    script='hirata_parts.py',
    frame=summer_cap.INK,                                        # 眼鏡はかけていない
    back_parts=back_parts,
    finish_face=clean_face,
    palette=[
        summer_cap.INK, *summer_cap.CLOTH,
        HAIR, HAIR_DARK, HAIR_LIGHT,
        SKIN, SKIN_SHADE, MOUTH,                               # 肌・影・口
        (255, 255, 255), (212, 212, 230), EYE,             # 白目・その影・瞳
        summer_cap.GOLD, (211, 59, 53), (91, 53, 20), SHOE,   # 星と金具・襟章・ベルト・靴
        (94, 202, 250), (182, 233, 252), (254, 94, 94),          # 涙・その光・口の中
    ],
)

if __name__ == '__main__':
    summer_cap.write(HIRATA)
