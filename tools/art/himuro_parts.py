#!/usr/bin/env python3
"""氷室大尉（黒鉄大隊の宿敵）専用の絵を、作者の絵（tools/art/source/himuro.webp と himuro_pitcher.webp）から作る。

使い方: python3 tools/art/himuro_parts.py  （試合の部品を js/himuro_art.js に書く）
- 会話の画面: 見本のままの全身（talk_parts.py が figures・watch_figures・note_figures を使い、img/talk/ の himuro・himuro_watch・himuro_note に書く）
- 試合: 頭と手と、投手の後ろ姿。帽子はかぶらない（作者の絵のとおり）。胴と靴は、対戦相手の共通の絵（rival_parts.py）を使う
  顔を横へ向けると前髪が乱れるので、いつも正面の絵にする
見本は「基本・にやり・手帳を持つ・懐中時計を持つ・冷たいツリ目」の5つ。気合には「冷たいツリ目」を使い、
驚きと男泣きの絵はないので、顔に出さない「基本」を使う。襟章は、ほかの部隊の人と同じ青にする。
後ろ姿の himuro_back.webp は、まだ使っていない。
"""
import json
import os

from PIL import Image

import rival_parts as rival
import soldier_parts as base
import soldier_pitcher as own
import summer_back
import summer_cap
import tanker_parts as shared

SOURCE = os.path.join(base.HERE, 'source', 'himuro.webp')
PITCHER_SOURCE = os.path.join(base.HERE, 'source', 'himuro_pitcher.webp')
OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', 'himuro_art.js'))
LOOK = 'himuro'
CELLS = {'base': 'base', 'smirk': 'smirk', 'note': 'kiai', 'watch': 'shock', 'cold': 'cry'}     # 見本の絵と、その場所（base.FACES の名前）
FACES = {'base': 'base', 'smirk': 'smirk', 'kiai': 'cold', 'shock': 'base', 'cry': 'base'}       # 表情と、使う見本の絵

INK = (66, 21, 14)
HAIR, HAIR_LIGHT, HAIR_SHADE, HAIR_LINE = (203, 224, 241), (236, 246, 254), (158, 185, 214), (91, 122, 150)
SKIN, SKIN_SHADE = (254, 197, 148), (236, 146, 104)
HEAD_COLORS = [INK, HAIR, HAIR_LIGHT, HAIR_SHADE, HAIR_LINE, SKIN, SKIN_SHADE]
EAR_TOP = 32                           # ここより上の外周は、全部が髪
HAIR_DARK = 260                        # 赤・緑・青の合計がこれより小さい外周は、にじんだ輪郭線とみなす
COLLAR_BOX = (24, 50, 40, 55)          # 襟章のある範囲（左, 上, 右, 下）
MOUTH_BOX = (27, 42, 40, 48)           # 口を引き直す範囲
MOUTH_SKIN, LIP = (254, 214, 178), (150, 92, 68)
MOUTHS = {
    'base': [(x, 46) for x in range(30, 34)],
    'smirk': [*((x, 46) for x in range(28, 34)), (34, 45), (35, 45), (36, 44)],
    'cold': [*((x, 45) for x in range(30, 34)), (29, 46), (34, 46)],
}
HEAD_WIDTH = 60                        # 投手の頭の、髪の先までの幅


def is_hair_line(color):
    """髪の輪郭の青。外周にあっても、服の輪郭の色には変えない。"""
    r, g, b = color
    return b > g > r



def is_outer(im, x, y):
    around = ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))
    return any(not (0 <= i < im.width and 0 <= j < im.height) or not im.getpixel((i, j))[3] for i, j in around)


def tidy(im, name):
    """縮めると乱れる所を直す。髪の輪郭は青、襟章は青にそろえ、薄くなった口を引き直す。"""
    def fixed(x, y, color):
        r, g, b = color
        if y < EAR_TOP and sum(color) < HAIR_DARK and is_outer(im, x, y):
            return HAIR_LINE
        if summer_cap.is_in(COLLAR_BOX, x, y) and r > 95 and r > g * 1.35 and r > b * 1.3:
            return shared.BLUE
        return MOUTH_SKIN if summer_cap.is_in(MOUTH_BOX, x, y) else None
    out = summer_back.repaint(shared.tidy(im), fixed)
    summer_back.paint(out, MOUTHS.get(name, MOUTHS['base']), LIP)
    return out


def cells():
    sheet = Image.open(SOURCE).convert('RGB')

    def cell(place):
        left, top = base.FACES[place]
        return base.to_dots(sheet.crop((left, top, left + base.CELL_W, top + base.CELL_H)), is_hair_line)
    return base.unify_colors({name: tidy(cell(place), name) for name, place in CELLS.items()})


def figures():
    """表情ごとの全身。"""
    people = cells()
    return {face: people[name] for face, name in FACES.items()}


def holding(name):
    """手に物を持った全身。絵は1つなので、どの表情でも同じ。"""
    im = cells()[name]
    return {face: im for face in FACES}


def watch_figures():
    return holding('watch')


def note_figures():
    return holding('note')


def head(im, model):
    whole = base.without_fists(im, model)
    return shared.with_few_colors(base.take(whole, lambda x, y: y < rival.CHIN or y <= rival.CHIN + 1 and x in rival.JAW))


BACK_JAW = {47: 43, 48: 40}     # 後ろ姿の、あごの下の行と、線の右端の列。この右は肩と腕


def pitcher_parts():
    """投手の頭と右手。頭は、右の本塁を見ている「構え」を使う。"""
    sheet = Image.open(PITCHER_SOURCE).convert('RGB')
    lowered = Image.new('RGB', (sheet.width, sheet.height + own.PITCH))     # 髪の先が切り出し範囲の1行上から始まるので、1行下げて読む
    lowered.paste(sheet, (0, own.PITCH))
    back = own.dots(lowered, 'set', (0, 0, HEAD_WIDTH, own.HEAD_ROWS + 2), HEAD_COLORS)
    back = own.without_shoulder(back, BACK_JAW)
    return {
        f'near_head_back_{LOOK}_rival': own.near(back, (own.NECK[0], own.NECK[1] + 1)),
        f'near_hand_right_{LOOK}_rival': own.near(own.hand(sheet, (SKIN, SKIN_SHADE)), own.HAND),
    }


def build():
    people = figures()
    heads = {name: head(im, people['base']) for name, im in people.items()}
    return {
        **{f'head_{LOOK}_{name}_rival': base.encode(im, rival.NECK) for name, im in heads.items()},
        **{f'head_side_{LOOK}_{name}_rival': base.encode(heads[name], rival.NECK) for name in shared.SIDE_FACES},
        **{f'hand_{side}_{LOOK}_rival': part for side, part in shared.hands(people['base']).items()},
        **pitcher_parts(),
    }


def main():
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/himuro_parts.py）。手で直さない。氷室大尉だけに使う。\nexport const HIMURO_ART = {\n')
        for name, part in build().items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
            print(name, part['w'], part['h'], len(part['pal']))
        f.write('};\n')


if __name__ == '__main__':
    main()
