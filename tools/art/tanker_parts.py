#!/usr/bin/env python3
"""鉄甲連隊の戦車長2人（轟と鬼頭）専用の絵を、作者の絵（source/todoroki.webp・kitou.webp）から作る。

使い方: python3 tools/art/tanker_parts.py  （試合の部品を js/tanker_art.js に書く）
- 会話の画面: 見本のままの全身（talk_parts.py が figures を使い、img/talk/ に書く）
- 試合: 頭と手。野球帽はかぶらず、轟はゴーグル、鬼頭は戦車帽のまま（作者の指定）。胴と靴は、対戦相手の共通の絵（rival_parts.py）を使う
縮めても目鼻がつぶれないので、色はパレットに当てはめず、主人公と同じ切り出し方をする。
襟章は、見本の6番目「他部隊の兵」と同じ青にする。後ろ姿の todoroki_back.webp は、まだ使っていない。
"""
import json
import os
from collections import Counter

from PIL import Image

import rival_parts as rival
import soldier_parts as base
import summer_back
import summer_cap

OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', 'tanker_art.js'))
LOOKS = ('todoroki', 'kitou')
CELL_PIXELS = (base.CELL_W, base.CELL_H)
COLLAR_ROWS = range(49, 58)
COLLAR_COLUMNS = range(22, 42)
BLUE = (40, 110, 218)
GAP_ROW = 70                           # 胴と靴のあいだ。見本に残る線のにじみを消す
SIDE_FACES = ('base', 'kiai')          # 本塁のほうを向く絵も使う表情
TURNED = ('kitou',)                    # 顔を横へ向ける人。轟は、向けるとゴーグルがゆがむので、いつも正面
MAX_COLORS = len(base.CODE)            # 部品1つに使える色の数
STRAP_BOTTOM = 54                      # 戦車帽のひもと、轟の横の髪の下の端。その下は手
STRAPS = (13, 50)                      # この列より外がひも
SCARF = 150                            # あごの線の下で、これより明るい色は、鬼頭の首の手ぬぐい
CLOTH_RED = 200                        # 手の絵で、これより暗い赤みは服とみなす


def is_collar(x, y, color):
    r, g, b = color
    return y in COLLAR_ROWS and x in COLLAR_COLUMNS and r > 130 and r > g * 1.8 and r > b * 1.6


def tidy(im):
    out = summer_back.repaint(im, lambda x, y, color: BLUE if is_collar(x, y, color) else None)
    out.paste((0, 0, 0, 0), (0, GAP_ROW, im.width, GAP_ROW + 1))
    return out


def figures(look):
    """表情ごとの全身。"""
    sheet = Image.open(os.path.join(base.HERE, 'source', f'{look}.webp')).convert('RGB')
    scale = sheet.width / summer_cap.BASE_WIDTH

    def cell(name):
        left, top = base.FACES[name]
        box = [round(v * scale) for v in (left, top, left + base.CELL_W, top + base.CELL_H)]
        return base.to_dots(sheet.crop(box).resize(CELL_PIXELS, Image.NEAREST))
    return base.unify_colors({name: tidy(cell(name)) for name in summer_cap.FACES})


def with_few_colors(im):
    """部品1つに入る色数まで、少ない色から順に、近い色へまとめる。"""
    ranked = [color for color, _ in Counter(p[:3] for p in im.get_flattened_data() if p[3]).most_common()]
    kept = ranked[:MAX_COLORS]
    to = {color: min(kept, key=lambda c: base.distance(c, color)) for color in ranked[MAX_COLORS:]}
    return summer_back.repaint(im, lambda x, y, color: to.get(color))


def is_cloth(color):
    r, g, b = color
    return 60 < r < CLOTH_RED and g > r * 0.72 and g > b * 1.6


def head(im, model):
    """手や服が重ならないように切り出した頭。"""
    is_scarf = lambda x, y, color: y >= rival.CHIN and x in rival.JAW and min(color) > SCARF
    bare = summer_back.repaint(base.without_fists(im, model), lambda x, y, color: summer_cap.INK if is_scarf(x, y, color) else None)
    is_side = lambda x, y: y < STRAP_BOTTOM and (x < STRAPS[0] or x > STRAPS[1]) and not is_cloth(bare.getpixel((x, y))[:3])
    return with_few_colors(base.take(bare, lambda x, y: y < rival.CHIN or y <= rival.CHIN + 1 and x in rival.JAW or is_side(x, y)))


def hands(im):
    bare = summer_back.repaint(im, lambda x, y, color: summer_cap.INK if color[0] < CLOTH_RED else None)
    return {side: base.encode(base.take(bare, base.in_hand(side)), center) for side, center in base.HANDS.items()}


def build(look):
    people = figures(look)
    heads = {name: head(im, people['base']) for name, im in people.items()}
    side = lambda im: rival.side_head(im) if look in TURNED else im
    return {
        **{f'head_{look}_{name}_rival': base.encode(im, rival.NECK) for name, im in heads.items()},
        **{f'head_side_{look}_{name}_rival': base.encode(side(heads[name]), rival.NECK) for name in SIDE_FACES},
        **{f'hand_{side}_{look}_rival': part for side, part in hands(people['base']).items()},
    }


def main():
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/tanker_parts.py）。手で直さない。鉄甲連隊の轟と鬼頭だけに使う。\n')
        for look in LOOKS:
            f.write(f'export const {look.upper()}_ART = {{\n')
            for name, part in build(look).items():
                f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
                print(name, part['w'], part['h'], len(part['pal']))
            f.write('};\n')


if __name__ == '__main__':
    main()
