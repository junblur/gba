#!/usr/bin/env python3
"""佐伯専用の部品を、作者の絵（tools/art/source/saeki.webp）と
saeki_back.webp（投手の後ろ姿）から作り、js/saeki_art.js に書く。

使い方: python3 tools/art/saeki_parts.py
自軍の佐伯だけに使う。作り方は summer_cap.py にある。
後ろ姿は頭だけに「基本」を使う。胴・靴・グラブは自軍の共通の絵を使う。
"""
import os

from PIL import Image

import soldier_parts as base
import summer_cap
import summer_clean

BACK_SOURCE = os.path.join(base.HERE, 'source', 'saeki_back.webp')
SKIN, SKIN_SHADE = (236, 157, 106), (210, 122, 77)
HAIR, HAIR_DARK, HAIR_LIGHT = (90, 67, 66), (68, 46, 46), (140, 116, 110)
EYE, MOUTH, SHOE = (122, 68, 50), (164, 84, 50), (122, 70, 32)
BELT = (91, 53, 20)
TONES = summer_clean.Tones(SKIN, SKIN_SHADE, MOUTH, HAIR, HAIR_LIGHT, (EYE, SHOE, BELT))


def back_parts(person, near):
    sheet = Image.open(BACK_SOURCE).convert('RGB')
    head = summer_clean.back_head(summer_cap.cell(person, sheet, 'base'), TONES)
    return {f'near_head_back_{person.look}': near(head, summer_cap.NECK)}


SAEKI = summer_cap.Person(
    look='saeki',
    label='佐伯',
    script='saeki_parts.py',
    frame=summer_cap.INK,                                        # 眼鏡はかけていない
    back_parts=back_parts,
    finish_face=lambda im: summer_clean.clean_face(im, TONES),
    palette=[
        summer_cap.INK, *summer_cap.CLOTH,
        HAIR, HAIR_DARK, HAIR_LIGHT,
        SKIN, SKIN_SHADE, MOUTH,                                 # 肌・影・口
        (255, 255, 255), (212, 212, 230), EYE,                   # 白目・その影・瞳
        summer_cap.GOLD, (211, 59, 53), BELT, SHOE,              # 星と金具・襟章・ベルト・靴
        (94, 202, 250), (182, 233, 252), (254, 94, 94),          # 涙・その光・口の中
    ],
)

if __name__ == '__main__':
    summer_cap.write(SAEKI)
