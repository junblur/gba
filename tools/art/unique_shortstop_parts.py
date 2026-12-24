#!/usr/bin/env python3
"""堰口専用の部品を、作者の絵（tools/art/source/unique_shortstop.webp）と
unique_shortstop_pitcher.webp（投手）から作り、js/unique_shortstop_art.js に書く。

使い方: python3 tools/art/unique_shortstop_parts.py
自軍の堰口だけに使う。作り方は summer_cap.py にある。
"""
import os

from PIL import Image

import soldier_parts as base
import soldier_pitcher
import summer_cap

FRAME = (45, 48, 46)
SKIN, SKIN_SHADE = (240, 161, 113), (218, 125, 81)
PITCHER_SOURCE = os.path.join(base.HERE, 'source', 'unique_shortstop_pitcher.webp')


def pitcher_parts(person, _near):
    """投手の頭と手。並びは soldier_pitcher.webp と同じで、「構え」の頭を使う。胴・靴・グラブは共通の絵を使う。"""
    sheet = Image.open(PITCHER_SOURCE).convert('RGB')
    skin = (SKIN, SKIN_SHADE)
    return {
        f'near_head_back_{person.look}': soldier_pitcher.near(soldier_pitcher.head(sheet, skin), soldier_pitcher.NECK),
        f'near_hand_right_{person.look}': soldier_pitcher.near(soldier_pitcher.hand(sheet, skin), soldier_pitcher.HAND),
    }


UNIQUE_SHORTSTOP = summer_cap.Person(
    look='unique_shortstop',
    label='堰口',
    script='unique_shortstop_parts.py',
    frame=FRAME,
    back_parts=pitcher_parts,
    palette=[
        summer_cap.INK, FRAME, *summer_cap.CLOTH,
        SKIN, SKIN_SHADE, (232, 129, 105),                       # 肌・影・頬
        (255, 255, 255), (205, 196, 222), (112, 66, 58),         # 白目・その影・瞳
        summer_cap.GOLD, (211, 59, 53), (91, 53, 20), (121, 72, 36),   # 星と金具・襟章・ベルト・靴
        (100, 185, 236), (182, 233, 252), (250, 98, 97),         # 汗と涙・その光・口の中
    ],
)

if __name__ == '__main__':
    summer_cap.write(UNIQUE_SHORTSTOP)
