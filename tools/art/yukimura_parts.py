#!/usr/bin/env python3
"""雪村（北嶺守備隊の宿敵）専用の絵を、作者の絵（tools/art/source/yukimura.webp）から作る。

使い方: python3 tools/art/yukimura_parts.py  （試合の部品を js/yukimura_art.js に書く）
- 会話の画面: 見本のままの全身（talk_parts.py が figures を使い、img/talk/yukimura.png に書く）
- 試合: 頭と手。試合中も防寒帽のまま（作者の指定）。胴と靴は、対戦相手の共通の絵（rival_parts.py）を使う
襟章は、見本の6番目「他部隊の兵」と同じ青にする。後ろ姿の yukimura_back.webp は、まだ使っていない。
"""
import json
import os
from types import SimpleNamespace

from PIL import Image

import rival_parts as rival
import soldier_parts as base
import summer_back
import summer_cap

SOURCE = os.path.join(base.HERE, 'source', 'yukimura.webp')
OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', 'yukimura_art.js'))
INK = summer_cap.INK
CLOTH, CLOTH_SHADE = (148, 125, 45), (116, 95, 32)
FUR, FUR_SHADE, FUR_DARK = (218, 196, 158), (184, 157, 118), (140, 112, 84)
SKIN, SKIN_SHADE, STUBBLE = (253, 206, 170), (232, 162, 126), (222, 172, 142)
HAIR, EYE, MOUTH, TONGUE = (74, 66, 64), (104, 84, 78), (176, 96, 78), (226, 104, 100)
FUR_COLORS = (FUR, FUR_SHADE, FUR_DARK, CLOTH, CLOTH_SHADE)
RED, BLUE = (206, 66, 48), (40, 110, 218)
BELT, SHOE, SHOE_DARK = (82, 46, 20), (114, 66, 34), (88, 46, 24)
YUKIMURA = SimpleNamespace(frame=INK, palette=[
    INK, CLOTH, CLOTH_SHADE, FUR, FUR_SHADE, FUR_DARK, SKIN, SKIN_SHADE, STUBBLE, HAIR, EYE, MOUTH, TONGUE,
    RED, BELT, SHOE, SHOE_DARK, summer_cap.GOLD,
    (255, 255, 255), (212, 212, 230),        # 白目と靴下・その影
    (94, 202, 250), (182, 233, 252),         # 涙・その光
])
COLLAR_ROWS = range(50, 58)


CENTER = 31.5                          # 顔の中心の列（左右の列のあいだ）
CHEEK = (15, 40, 49, 50)               # ひげと口もとを引き直す範囲（左, 上, 右, 下）
KEPT = (INK, (255, 255, 255), (94, 202, 250), (182, 233, 252))     # 引き直すときに残す、輪郭と涙
# 縮めると乱れる口の線。左右をそろえて引き直す。驚きの口は、素材のまま使う
MOUTHS = {
    'base': [*((x, 45) for x in range(29, 35)), (28, 46), (35, 46)],
    'smirk': [*((x, 46) for x in range(28, 34)), (34, 45), (35, 45), (36, 44)],
    'kiai': [*((x, 45) for x in range(28, 36)), (27, 46), (36, 46)],
    'cry': [*((x, 45) for x in range(29, 35)), (28, 46), (35, 46), (27, 47), (36, 47)],
}
SHOCK_MOUTH = (26, 43, 38, 48)


def is_stubble(x, y):
    """あごの線と、口の両わきの無精ひげ。1ドットおきに置く。"""
    side = abs(x - CENTER)
    is_jaw = y >= 47 or (y >= 44 and side > 11)
    is_lip = y == 43 and 2 < side < 7
    return (is_jaw or is_lip) and (int(side) + y) % 2 == 0


# 縮めるとつぶれる目とまゆ。見本の比率で、左の目（16列から）と左のまゆ（15列から）を引き、右へ折り返す。
# K まつ毛と瞳, E 瞳のふち, W 白目, B まゆ, S 目の下の影
INKS = {'K': INK, 'E': EYE, 'W': (255, 255, 255), 'B': HAIR, 'S': SKIN_SHADE}
EYE_LEFT, BROW_LEFT = 16, 15
EYE_AREA = (15, 29, 48, 41)            # 目とまゆを引き直す範囲
EYES = {
    'base': (33, ['KKKKKKKK...', '.KKKKKKKKKK', '..WWEKKKEK.', '..WWEKKKEW.', '...WWEEEW..', '....SSS....']),
    'smirk': (34, ['KKKKKKKKK..', '.KKKKKKKKKK', '..WWEKKKEW.', '...WEEEEW..', '....SSS....']),
    'kiai': (33, ['KKKKK......', '.KKKKKKKK..', '..WWEKKKKKK', '..WWEKKKEW.', '...WWEEEW..', '....SSS....']),
    'shock': (32, ['..KKKKKKK..', 'KKKWWWWWKK.', '..WWWWWWWK.', '..WWWWKWWW.', '..WWWWKWWW.', '...WWWWWW..', '....SSSS...']),
}
BROWS = {
    'base': (29, ['..BBBBB......', '.BBBBBBBBB...', '....BBBBBBBB.', '........BBBB.']),
    'smirk': (30, ['..BBBBB......', '.BBBBBBBBB...', '....BBBBBBBB.', '........BBBB.']),
    'kiai': (29, ['.BBBB........', '.BBBBBBB.....', '...BBBBBBBB..', '......BBBBBBB', '.........BBBB']),
    'shock': (28, ['...BBBB......', '.BBBBBBBB....', '....BBBBBBBB.', '........BBBB.']),
}
SHINE = {'base': (21, 35), 'smirk': (21, 36), 'kiai': (21, 36)}      # 左の瞳の光。右の瞳も、同じ左上に入れる
SHINE_STEP = 18                        # 左の瞳の光から、右の瞳の光まで
TURN = 2                               # 本塁のほうを向くとき、目鼻と帽子の星を左へ寄せるドット数
STAR = (26, 8, 38, 19)


def drawn_eyes(im, name, shift):
    """目とまゆを引き直す。男泣きは、涙がきれいな右半分を左へ折り返す。"""
    out = im.copy()
    left, top, right, bottom = EYE_AREA
    if name == 'cry':
        for y in range(top, CHEEK[3]):
            for x in range(left, 32):
                out.putpixel((x, y), im.getpixel((63 - x, y)))
        return out
    out.paste(SKIN + (255,), (left, top, right + 1, bottom + 1))
    for start, (row, lines) in ((BROW_LEFT, BROWS[name]), (EYE_LEFT, EYES[name])):
        for y, line in enumerate(lines, row):
            for x, code in enumerate(line, start):
                for at in (x, 63 - x):
                    if code != '.' and left <= at + shift <= right:
                        out.putpixel((at + shift, y), INKS[code] + (255,))
    if name in SHINE:
        x, y = SHINE[name]
        summer_back.paint(out, [(x + shift, y), (x + SHINE_STEP + shift, y)], INKS['W'])
    return out


def moved_star(im, shift):
    """帽子の星を横へずらす。元の場所は、帽子の布で埋める。"""
    star = {(x, y) for x in range(STAR[0], STAR[2]) for y in range(STAR[1], STAR[3]) if im.getpixel((x, y))[:3] == summer_cap.GOLD}
    out = im.copy()
    summer_back.paint(out, star, CLOTH)
    summer_back.paint(out, [(x + shift, y) for x, y in star], summer_cap.GOLD)
    return out


def shaved(im, name, shift=0):
    """口もとを肌の色に戻してから、口と無精ひげを引き直す。"""
    def fixed(x, y, color):
        is_mouth = name == 'shock' and summer_cap.is_in(SHOCK_MOUTH, x, y)
        if not summer_cap.is_in(CHEEK, x, y) or color in KEPT or color in FUR_COLORS or is_mouth:
            return None
        return STUBBLE if is_stubble(x, y) else SKIN
    out = summer_back.repaint(im, fixed)
    summer_back.paint(out, [(x + shift, y) for x, y in MOUTHS.get(name, [])], MOUTH)
    return out


TASSELS = ((0, 48, 6, 58), (58, 48, 64, 58))     # 耳当ての先のひも。細いので、外周の粒を消す処理から外す
GAP_ROW = 70                           # 胴と靴のあいだ。見本に残る線のにじみを消す


def tidy(im):
    out = summer_back.without_fringe(im)
    for box in TASSELS:
        out.paste(im.crop(box), box[:2])
    out.paste((0, 0, 0, 0), (0, GAP_ROW, im.width, GAP_ROW + 1))
    return out


def figures(shift=0):
    """表情ごとの全身。shift は、目鼻を横へ寄せるドット数。"""
    sheet = Image.open(SOURCE).convert('RGB')
    cells = {name: summer_cap.cell(YUKIMURA, sheet, name) for name in summer_cap.FACES}
    to_blue = lambda x, y, color: BLUE if color == RED and y in COLLAR_ROWS else None
    return {name: tidy(summer_back.repaint(drawn_eyes(shaved(im, name, shift), name, shift), to_blue)) for name, im in cells.items()}


# ---- 試合の部品 ----
FLAP_TOP, FLAP_BOTTOM = 40, 58         # 耳当てを、手が重ならない「基本」の絵から取る行
FLAPS = (15, 48)                       # この列より外が耳当て
TIPS = (7, 56)                         # TIP_TOP 行から下は、この列より外（ひも）だけ。内側は手
TIP_TOP = 54
SIDE_FACES = ('base', 'kiai')          # 本塁のほうを向く絵も使う表情


def in_flap(x, y):
    left, right = FLAPS if y < TIP_TOP else TIPS
    return y < FLAP_BOTTOM and (x < left or x > right)


def head(im, model):
    """手や服が重ならないように切り出した、防寒帽の頭。"""
    out = base.take(im, lambda x, y: not (y >= FLAP_TOP and in_flap(x, y)) and (y < rival.CHIN or y <= rival.CHIN + 1 and x in rival.JAW))
    flaps = base.take(model, lambda x, y: y >= FLAP_TOP and in_flap(x, y))
    out.paste(flaps, (0, 0), flaps)
    return out


def build(people, turned):
    heads = {name: head(im, people['base']) for name, im in people.items()}
    sides = {name: moved_star(head(turned[name], people['base']), -TURN) for name in SIDE_FACES}
    skins = (INK, SKIN, SKIN_SHADE)
    hands = summer_back.repaint(people['base'], lambda x, y, color: INK if color not in skins else None)
    return {
        **{f'head_yukimura_{name}_rival': base.encode(im, rival.NECK) for name, im in heads.items()},
        **{f'head_side_yukimura_{name}_rival': base.encode(im, rival.NECK) for name, im in sides.items()},
        **{f'hand_{side}_yukimura_rival': base.encode(base.take(hands, base.in_hand(side)), base.HANDS[side]) for side in base.HANDS},
    }


def main():
    parts = build(figures(), figures(-TURN))
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/yukimura_parts.py）。手で直さない。雪村だけに使う。\nexport const YUKIMURA_ART = {\n')
        for name, part in parts.items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
        f.write('};\n')
    print({name: (part['w'], part['h']) for name, part in parts.items()})


if __name__ == '__main__':
    main()
