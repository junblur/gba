"""泉水の後ろ姿（投手）の部品。作者の絵（tools/art/source/unique_pitcher_back.webp）から作る。

頭は、右の本塁を見ている「にやり」を使う。胴と靴は「基本」を使い、胴は投球フォームに合わせて回す。
見本の6番目（他部隊の兵）は読まない。
"""
import os

from PIL import Image

import soldier_parts as base
import summer_back
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'unique_pitcher_back.webp')
# 胴の向きと、小物入れの左端の列。side=三塁側、square=本塁に正対、open=一塁側（小物入れは体の陰に隠れる）
VIEWS = (('side', 40, 29), ('square', 0, 35), ('open', -30, None))
FLAPS = (range(0, 14), range(36, 64))  # 垂れ布の列
COLLAR = range(22, 37)                 # 襟の列。頭と一緒に動かし、胴とのすき間をふさぐ
HAIR_BOTTOM = 48                       # これより下は、垂れ布と襟だけを残す
# 縮めるとつぶれる小さな部分。見本で測った位置に引き直す
RIM = [(56, 30), (57, 31), (57, 32), (57, 33), (57, 34), (57, 35), (57, 36), (56, 37)]
LENS = [(56, y) for y in range(31, 37)]
BUTTON = [(52, 23), (52, 24)]


def head(cell, person):
    is_below = lambda x: x in COLLAR or any(x in columns for columns in FLAPS)
    cut = base.take(cell, lambda x, y: y < HAIR_BOTTOM or y < base.HEAD_BOTTOM and is_below(x))
    out = summer_back.without_fringe(summer_back.closed_below(cut, HAIR_BOTTOM - 1))
    summer_back.paint(out, RIM, person.frame)
    summer_back.paint(out, LENS, (255, 255, 255))
    summer_back.paint(out, BUTTON, summer_cap.GOLD)
    return out


def parts(person, near):
    sheet = Image.open(SOURCE).convert('RGB')
    cells = {name: summer_cap.cell(person, sheet, name) for name in ('base', 'smirk')}
    return {
        f'near_head_back_{person.look}': near(head(cells['smirk'], person), summer_cap.NECK),
        **summer_back.body_parts(person.look, cells['base'], 'right', VIEWS, near),
    }
