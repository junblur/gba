"""飯盒の男（怪異ルート。密林の善の顔）専用の立ち絵を、作者の絵（tools/art/source/tin_man.webp）から作る。

会話の画面だけに使う（talk_parts.py が使い、img/talk/ に書く）。描き足しはしない。
驚きで飯盒が横に出るので、樺山と同じく、1人分の幅を84ドットにする。見本の「呆れ」は1枚だけなので、どの表情を選んでも同じ絵にする（img/talk/tin_man_calm.png）。
"""
import os

import kabayama_parts
import soldier_parts as base
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'tin_man.webp')
SMEAR = (0, 70, 84, 71)                # 飯盒の下に残る、背景のにじみ
SMEARED = ('smirk', 'cry')             # にじみが残る表情


def cleaned(im):
    out = im.copy()
    out.paste((0, 0, 0, 0), SMEAR)
    return out


def figures():
    """表情ごとの全身。"""
    whole = kabayama_parts.cells(SOURCE)
    return {name: cleaned(whole[name]) if name in SMEARED else whole[name] for name in summer_cap.FACES}


def calm_figures():
    """呆れた顔。"""
    calm = kabayama_parts.cells(SOURCE)['rival']
    return {name: calm for name in summer_cap.FACES}
