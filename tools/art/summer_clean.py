"""夏帽の隊員の絵に、縮めたときに混ざった色の粒を直す共通の手順（佐伯・補充兵）。人ごとの色は Tones に書く。"""
from dataclasses import dataclass

import summer_back
import summer_cap

CAP, CAP_SHADE = summer_cap.CLOTH[:2]
CAP_BOTTOM, EYE_TOP = 28, 35           # 帽子の下の端と、目の上の端
FACE = (15, 29, 49, 48)                # 顔の、服の色が入らない範囲（左, 上, 右, 下）。この左右はもみあげ
SPECK_ROW = 70                         # 靴の上に残る、ズボンのすその線
BUTTONS = [(9, 23), (9, 24), (54, 23), (54, 24)]     # 帽子の横の金具。縮めるとつぶれるので引き直す
# 後ろ姿の切り出し。HEAD_ROWS 行までは全部、その下は垂れ布と襟だけを残す
HEAD_ROWS = 50
FLAPS = (range(0, 21), range(43, 64))
COLLAR = range(24, 41)                 # 頭と一緒に動かし、胴とのすき間をふさぐ


@dataclass(frozen=True)
class Tones:
    skin: tuple
    skin_shade: tuple
    mouth: tuple
    hair: tuple
    hair_light: tuple
    browns: tuple            # 瞳・靴・ベルト。帽子や髪に混ざりやすい


def clean_face(im, tones):
    """帽子・もみあげ・まゆに混ざった茶色、顔に混ざった服の色、靴の上の点を直し、金具を引き直す。"""
    def fixed(x, y, color):
        if color in tones.browns and y < EYE_TOP:
            is_sideburn = not FACE[0] <= x < FACE[2]
            return summer_cap.INK if y < CAP_BOTTOM else tones.hair if is_sideburn else tones.skin_shade
        if color in summer_cap.CLOTH and summer_cap.is_in(FACE, x, y):
            return tones.skin
        return None
    out = summer_back.without_fringe(summer_back.repaint(im, fixed))
    for x in range(im.width):
        out.putpixel((x, SPECK_ROW), (0, 0, 0, 0))
    summer_back.paint(out, BUTTONS, summer_cap.GOLD)
    return out


def back_head(im, tones, has_buttons=True):
    """後ろ姿から頭を切り出す。帽子に混ざった茶色と、襟と垂れ布に混ざった肌・髪の色も直す。"""
    def fixed(x, y, color):
        if color in tones.browns and y < CAP_BOTTOM:
            return CAP_SHADE
        if y >= HEAD_ROWS - 1 and color in (*tones.browns, tones.mouth, tones.skin, tones.skin_shade, tones.hair_light):
            return summer_cap.INK
        return None
    out = summer_back.repaint(im, fixed)
    if has_buttons:
        summer_back.paint(out, BUTTONS, summer_cap.GOLD)
    return summer_back.cut_head(out, HEAD_ROWS, FLAPS, COLLAR)
