#!/usr/bin/env python3
"""補充兵の全員が使う部品を、作者の絵（tools/art/source/recruit.webp）と
recruit_back.webp（投手の後ろ姿）から作り、js/recruit_art.js に書く。

使い方: python3 tools/art/recruit_parts.py
自軍の補充兵（id が mob_ か bench_ で始まる隊員）だけに使う。主人公と相手チームには使わない。作り方は summer_cap.py にある。
後ろ姿は頭だけに「基本」を使う（見本の帽子の後ろには、横の金具がない）。胴・靴・グラブは自軍の共通の絵を使う。
"""
import os

from PIL import Image

import soldier_parts as base
import summer_cap
import summer_clean

BACK_SOURCE = os.path.join(base.HERE, 'source', 'recruit_back.webp')
SKIN, SKIN_SHADE = (254, 199, 149), (236, 150, 102)
HAIR, HAIR_DARK, HAIR_LIGHT = (86, 68, 62), (68, 46, 42), (108, 86, 94)
EYE, MOUTH, SHOE = (96, 68, 70), (148, 88, 60), (122, 70, 32)
BELT = (91, 53, 20)
SHOE_NOTCH = (16, 72)                  # 左の靴の輪郭線が、縮めると1ドット欠ける
TONES = summer_clean.Tones(SKIN, SKIN_SHADE, MOUTH, HAIR, HAIR_LIGHT, (EYE, SHOE, BELT))


def finish_face(im):
    out = summer_clean.clean_face(im, TONES)
    out.putpixel(SHOE_NOTCH, summer_cap.INK + (255,))
    return out


def back_parts(person, near):
    sheet = Image.open(BACK_SOURCE).convert('RGB')
    head = summer_clean.back_head(summer_cap.cell(person, sheet, 'base'), TONES, has_buttons=False)
    return {f'near_head_back_{person.look}': near(head, summer_cap.NECK)}


RECRUIT = summer_cap.Person(
    look='recruit',
    label='補充兵',
    script='recruit_parts.py',
    frame=summer_cap.INK,                                        # 眼鏡はかけていない
    back_parts=back_parts,
    finish_face=finish_face,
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
    summer_cap.write(RECRUIT)
