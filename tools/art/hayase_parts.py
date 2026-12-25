#!/usr/bin/env python3
"""早瀬専用の部品を、作者の絵（tools/art/source/hayase.webp と、後ろ姿の hayase_back.webp）から作り、js/hayase_art.js に書く。

使い方: python3 tools/art/hayase_parts.py [--sheet 確認用.png]
始めは第二遊撃隊の宿敵で、第1戦のあと自軍に入る。どちらでも、試合中に帽子はかぶらない（作者の指定）。
- 会話の画面: 見本のままの全身（talk_parts.py が img/talk/ に書く）。相手のとき（rival_figures）だけ、襟章を見本の6番目「他部隊の兵」の青にする
- 相手の試合（HAYASE_ART）: 頭と手。胴と靴は、対戦相手の共通の絵（rival_parts.py）を使う
- 自軍の試合（HAYASE_OWN_ART）: 頭・手・靴と、投手の後ろ姿の頭。胴は、自軍の共通の軍服を使う
"""
import json
import os
import sys
from types import SimpleNamespace

from PIL import Image

import rival_parts as rival
import soldier_parts as base
import summer_back
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'hayase.webp')
BACK_SOURCE = os.path.join(base.HERE, 'source', 'hayase_back.webp')
BACK_ROWS = 50                         # 後ろ姿の、頭の下の端
OWN_NECK = (summer_cap.NECK[0], summer_cap.NECK[1] - 2)     # 垂れ布がないので、頭を2ドット下げて、軍服とのすき間をふさぐ
OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', 'hayase_art.js'))
INK = summer_cap.INK
HAIR, HAIR_DARK, HAIR_LIGHT = (86, 76, 68), (64, 52, 54), (150, 134, 118)
SKIN, SKIN_SHADE = (254, 220, 184), (234, 170, 138)
EYE, MOUTH, TONGUE = (92, 70, 66), (164, 84, 66), (240, 100, 100)
RED, BLUE = (194, 62, 52), (40, 110, 218)
BELT, SHOE, SHOE_DARK = (90, 50, 20), (114, 68, 36), (90, 46, 22)
COLLAR_ROWS = range(50, 58)
UNIFORM = (*summer_cap.CLOTH, summer_cap.GOLD, BELT, SHOE, SHOE_DARK, RED)
HAYASE = SimpleNamespace(frame=INK, palette=[
    INK, HAIR, HAIR_DARK, HAIR_LIGHT, SKIN, SKIN_SHADE, EYE, MOUTH, TONGUE, *UNIFORM,
    (255, 255, 255), (212, 212, 230),        # 白目と靴下・その影
    (94, 202, 250), (182, 233, 252),         # 涙・その光
])
FACE = (12, 22, 52, 50)                # 服の色が入らない範囲（左, 上, 右, 下）
SIDE_FACES = ('base', 'kiai')          # 本塁のほうを向く絵も使う表情


EARS = ((3, 30, 12, 46), (52, 30, 61, 46))
MOUTH_BOX = (25, 43, 40, 49)
# 縮めると切れる、細い口の線。表情ごとに引き直す
MOUTHS = {
    'base': [(x, 46) for x in range(29, 35)],
    'smirk': [*((x, 46) for x in range(28, 34)), (34, 45), (35, 45), (36, 44)],
    'cry': [*((x, 44) for x in range(29, 35)), (28, 45), (35, 45), (27, 46), (36, 46)],
}


def with_mouth(im, name):
    if name not in MOUTHS:
        return im
    out = summer_back.repaint(im, lambda x, y, color: SKIN if summer_cap.is_in(MOUTH_BOX, x, y) else None)
    summer_back.paint(out, MOUTHS[name], INK)
    return out


def clean(im):
    """髪と顔に混ざった服の色を直す。"""
    def fixed(x, y, color):
        if color in UNIFORM and y < FACE[1]:
            return HAIR
        if color in UNIFORM and any(summer_cap.is_in(box, x, y) for box in (FACE, *EARS)):
            return SKIN_SHADE
        return None
    return summer_back.without_fringe(summer_back.repaint(im, fixed))


def figures():
    """表情ごとの、帽子なしの全身。"""
    sheet = Image.open(SOURCE).convert('RGB')
    return {name: with_mouth(clean(summer_cap.cell(HAYASE, sheet, name)), name) for name in summer_cap.FACES}


def rival_figures():
    """襟章を、他部隊の青にした全身。"""
    to_blue = lambda x, y, color: BLUE if color == RED and y in COLLAR_ROWS else None
    return {name: summer_back.repaint(im, to_blue) for name, im in figures().items()}


def bare_heads(people):
    """手や服が重ならないように切り出した、帽子なしの頭。"""
    bare = {name: base.without_fists(im, people['base']) if name in ('kiai', 'shock') else im for name, im in people.items()}
    heads = {name: base.take(im, lambda x, y: y < rival.CHIN or y <= rival.CHIN + 1 and x in rival.JAW) for name, im in bare.items()}
    return {**heads, **{f'side_{name}': rival.side_head(heads[name]) for name in SIDE_FACES}}


def split_name(name):
    """side_base → side_hayase_base（js/duel_view.js の batterHead が選ぶ名前）"""
    side, face = ('side_', name[5:]) if name.startswith('side_') else ('', name)
    return f'head_{side}hayase_{face}_rival'


def build(people):
    heads = bare_heads(people)
    parts = {split_name(name): base.encode(im, rival.NECK) for name, im in heads.items()}
    skins = (INK, SKIN, SKIN_SHADE)
    hands = summer_back.repaint(people['base'], lambda x, y, color: INK if color not in skins else None)
    parts.update({f'hand_{side}_hayase_rival': base.encode(base.take(hands, base.in_hand(side)), base.HANDS[side]) for side in base.HANDS})
    return heads, parts


def back_parts(person, near):
    cell = clean(summer_cap.cell(HAYASE, Image.open(BACK_SOURCE).convert('RGB'), 'base'))
    head = summer_back.without_fringe(summer_back.closed_below(base.take(cell, lambda x, y: y < BACK_ROWS), BACK_ROWS - 3))
    return {f'near_head_back_{person.look}': near(head, OWN_NECK)}


def build_own(people, heads):
    parts = summer_cap.build_from(SimpleNamespace(look='hayase', back_parts=back_parts), people)
    return {**parts, **{f'head_{name}_hayase': base.encode(im, OWN_NECK) for name, im in heads.items()}}


def write_parts(f, label, name, parts):
    f.write(f'// {label}\nexport const {name} = {{\n')
    for key, part in parts.items():
        f.write(f'  {key}: {json.dumps(part, separators=(",", ":"))},\n')
    f.write('};\n')


def main():
    people = figures()
    heads, parts = build(people)
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/hayase_parts.py）。手で直さない。早瀬だけに使う。\n')
        write_parts(f, '対戦相手のとき', 'HAYASE_ART', parts)
        write_parts(f, '自軍に入ったあと', 'HAYASE_OWN_ART', build_own(people, heads))
    if '--sheet' in sys.argv:
        images = [*people.values(), *heads.values()]
        sheet = Image.new('RGBA', (7 * 64, 2 * 82), (100, 146, 68, 255))
        for i, im in enumerate(images):
            row, column = (0, i) if i < len(people) else (1, i - len(people))
            sheet.paste(im, (column * 64, row * 82), im)
        sheet.resize((sheet.width * 4, sheet.height * 4), 0).save(sys.argv[sys.argv.index('--sheet') + 1])
    print({name: (part['w'], part['h']) for name, part in parts.items()})


if __name__ == '__main__':
    main()
