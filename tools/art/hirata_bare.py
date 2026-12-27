"""軍帽が飛んだときの平田の頭を、作者の絵（tools/art/source/hirata_bare.webp）から切り出す。

見本の並びと大きさは hirata.webp と同じ。胴・手・靴は、ふだんの平田の絵を使う。
finish_parts.py（試合のあと）と alarm_parts.py（敵襲）が使う。会話と試合では、いつも軍帽をかぶる。
"""
import os
from types import SimpleNamespace

from PIL import Image

import hirata_parts
import soldier_parts as base
import summer_back
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'hirata_bare.webp')
HAIR, HAIR_DARK, HAIR_LIGHT = (92, 56, 34), (66, 42, 42), (136, 84, 52)
PERSON = SimpleNamespace(frame=summer_cap.INK, palette=[
    summer_cap.INK, HAIR, HAIR_DARK, HAIR_LIGHT,
    hirata_parts.SKIN, hirata_parts.SKIN_SHADE, hirata_parts.EYE, hirata_parts.MOUTH,
    (255, 255, 255), (212, 212, 230), (94, 202, 250), (182, 233, 252), (254, 94, 94),
])
FIST_TOP = {'kiai': 47, 'shock': 43}   # 顔の横に上げた手が始まる行
JAW, CHIN = range(14, 50), 50


def head(name):
    im = summer_cap.cell(PERSON, Image.open(SOURCE).convert('RGB'), name)
    top = FIST_TOP.get(name, CHIN)
    return summer_back.without_fringe(base.take(im, lambda x, y: y < top or (y < CHIN and x in JAW)))
