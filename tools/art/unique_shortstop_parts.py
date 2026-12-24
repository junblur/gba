#!/usr/bin/env python3
"""堰口専用の部品を、作者の絵（tools/art/source/unique_shortstop.webp）から作り、js/unique_shortstop_art.js に書く。

使い方: python3 tools/art/unique_shortstop_parts.py
自軍の堰口だけに使う。作り方は summer_cap.py にある。
"""
import summer_cap

FRAME = (45, 48, 46)
SKIN, SKIN_SHADE = (240, 161, 113), (218, 125, 81)
TEMPLE_ROW, TEMPLE = 36, range(43, 54)   # ななめ後ろから見える、眼鏡のつる


def with_temple(head):
    out = head.copy()
    for x in TEMPLE:
        if head.getpixel((x, TEMPLE_ROW))[:3] in (SKIN, SKIN_SHADE):
            out.putpixel((x, TEMPLE_ROW), FRAME + (255,))
    return out


UNIQUE_SHORTSTOP = summer_cap.Person(
    look='unique_shortstop',
    label='堰口',
    script='unique_shortstop_parts.py',
    frame=FRAME,
    finish_back=with_temple,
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
