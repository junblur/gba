#!/usr/bin/env python3
"""獅子堂曹長（帝国選抜隊の宿敵）専用の絵を、作者の絵（tools/art/source/shishidou.webp）から作る。

使い方: python3 tools/art/shishidou_parts.py  （試合の部品を js/shishidou_art.js に書く）
- 会話の画面: 見本のままの全身（talk_parts.py が figures を使い、img/talk/shishidou.png に書く）
- 試合: 頭と手。帽子はかぶらず、たてがみと無地の鉢巻きのまま。胴と靴は、対戦相手の共通の絵（rival_parts.py）を使う
襟章は、ほかの部隊の人と同じ青にする。見本の「基本」は大笑いの顔なので、
静かな場面の会話には、6番目の「呆れ」（calm_figures。img/talk/shishidou_calm.png）を使う。
"""
import json
import os

from PIL import Image

import rival_parts as rival
import soldier_parts as base
import summer_back
import tanker_parts as shared

OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', 'shishidou_art.js'))
LOOK = 'shishidou'


CALM = 'rival'                         # 「呆れ」の場所（base.FACES の名前）
COLLAR = [(x, y) for x in (27, 28, 35, 36) for y in (51, 52)]
COLLAR_EDGE = [(26, 51), (37, 51)]
RIBBON_ROWS = range(40, 46)            # 鉢巻きの先。右端で切れるので、輪郭線で閉じる
SWEAT = [(63, 27), (62, 28), (63, 28), (61, 29), (63, 32)]     # 驚きの、飛んだ汗。縮めると黒い点になるので消す
MANE_DEPTH = (2, 4, 5, 4, 2, 3, 4, 2)  # 試合の頭の、あごより下へ垂らす毛先の長さ。左右の外側から
MANE_COLUMNS = (range(8, 16), range(55, 47, -1))
MANE = (115, 46, 35)


def finish(im, name):
    """縮めると乱れる所を直す。"""
    out = im.copy()
    summer_back.paint(out, COLLAR, shared.BLUE)
    summer_back.paint(out, COLLAR_EDGE, base.OUTLINE)
    summer_back.paint(out, [(im.width - 1, y) for y in RIBBON_ROWS if im.getpixel((im.width - 1, y))[3]], base.OUTLINE)
    if name == 'shock':
        for at in SWEAT:
            out.putpixel(at, (0, 0, 0, 0))
    return out


def figures():
    """表情ごとの全身。"""
    return {name: finish(im, name) for name, im in shared.figures(LOOK).items()}


def calm_figures():
    """静かな顔の全身。絵は1つなので、どの表情でも同じ。"""
    sheet = Image.open(os.path.join(base.HERE, 'source', f'{LOOK}.webp')).convert('RGB')
    left, top = base.FACES[CALM]
    scale = sheet.width / shared.summer_cap.BASE_WIDTH
    box = [round(v * scale) for v in (left, top, left + base.CELL_W, top + base.CELL_H)]
    im = base.unify_colors({CALM: shared.tidy(base.to_dots(sheet.crop(box).resize(shared.CELL_PIXELS, Image.NEAREST)))})[CALM]
    return {name: finish(im, CALM) for name in shared.summer_cap.FACES}


def hang_mane(head):
    """あごの線で切れたたてがみに、毛先を足す。"""
    out = head.copy()
    for columns in MANE_COLUMNS:
        for x, depth in zip(columns, MANE_DEPTH):
            summer_back.paint(out, [(x, rival.CHIN + i) for i in range(depth - 1)], MANE)
            summer_back.paint(out, [(x, rival.CHIN + depth - 1)], base.OUTLINE)
    return out


def head(im, model):
    whole = base.without_fists(im, model)
    cut = base.take(whole, lambda x, y: y < rival.CHIN or y <= rival.CHIN + 1 and x in rival.JAW)
    return shared.with_few_colors(hang_mane(cut))


def build():
    people = figures()
    drawn = {name: head(im, people['base']) for name, im in people.items()}
    heads = {**drawn, 'base': drawn['smirk']}     # 大笑いの「基本」は目をつぶっているので、試合では「にやり」を使う
    return {
        **{f'head_{LOOK}_{name}_rival': base.encode(im, rival.NECK) for name, im in heads.items()},
        **{f'head_side_{LOOK}_{name}_rival': base.encode(heads[name], rival.NECK) for name in shared.SIDE_FACES},
        **{f'hand_{side}_{LOOK}_rival': part for side, part in shared.hands(people['base']).items()},
    }


def main():
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/shishidou_parts.py）。手で直さない。獅子堂曹長だけに使う。\nexport const SHISHIDOU_ART = {\n')
        for name, part in build().items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
            print(name, part['w'], part['h'], len(part['pal']))
        f.write('};\n')


if __name__ == '__main__':
    main()
