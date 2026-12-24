"""ガスパルの投手の部品。作者の絵（tools/art/source/gaspar_pitcher.webp）から作る。

並びとドットの大きさは soldier_pitcher.webp と同じなので、同じ切り出し方をする。胴には、腰の小物入れがない。
頭は右の本塁を見ている「構え」だけを使う。「投球」の頭は左を向いているので使わない。
「他部隊」の絵は読まない。グラブと靴の裏は、自軍の共通の絵を使う。
"""
import os

from PIL import Image

import soldier_parts as base
import soldier_pitcher as shared

SOURCE = os.path.join(base.HERE, 'source', 'gaspar_pitcher.webp')
HAT_ROWS = 30                                # 帽子のつばの下の端まで。この下は髪と顔
BAND_BOX = (6, 14, 48, 25)                   # 帽子の帯があるところ（左, 上, 右, 下）
HEAD_RIGHT = {45: 43, 46: 41, 47: 39}        # あごの下は、右どなりのグラブを入れない（行ごとの右端の列）
HEAD_WIDTH = 62                              # 帽子のつばの先まで（その右は、見本の外にはみ出す）


def head(sheet, hat_colors, band_color, face_colors):
    hat = shared.dots(sheet, 'set', (0, 0, HEAD_WIDTH, HAT_ROWS), hat_colors)
    band = shared.dots(sheet, 'set', BAND_BOX, [*hat_colors, band_color])     # 帯の色は、つばの光と似ているので帯だけに使う
    hat.paste(band, (0, 0), band)
    face = shared.dots(sheet, 'set', (0, HAT_ROWS, HEAD_WIDTH, shared.HEAD_ROWS + 1), face_colors)
    out = base.take(face, lambda x, y: x <= HEAD_RIGHT.get(y, HEAD_WIDTH))
    out.paste(hat, (0, 0), hat)
    return out


def parts(hat_colors, band_color, face_colors, skin, shoe_colors):
    sheet = Image.open(SOURCE).convert('RGB')
    return {
        'near_head_back': shared.near(head(sheet, hat_colors, band_color, face_colors), shared.NECK),
        **{f'near_core_back_{view}': shared.near(shared.coat(sheet, view, has_pouch=False), shared.COATS[view][1]) for view in shared.COATS},
        'near_foot_right': shared.near(shared.dots(sheet, 'base', shared.FOOT_BOX, shoe_colors), shared.FOOT),
        'near_hand_right': shared.near(shared.hand(sheet, skin), shared.HAND),
    }
