#!/usr/bin/env python3
"""御影少尉（近衛独立隊の宿敵）専用の絵を、作者の絵（tools/art/source/mikage.webp）から作る。

使い方: python3 tools/art/mikage_parts.py  （試合の部品を js/mikage_art.js に書く）
- 会話の画面: 見本のままの全身（talk_parts.py が figures と bare_figures を使い、img/talk/mikage.png と mikage_bare.png に書く）
- 試合: 頭と白手袋の手。試合中も軍帽のまま（作者の指定）。胴と靴は、対戦相手の共通の絵（rival_parts.py）を使う
見本の5番目は「手袋なし」。男泣きの絵はないので、その場面は、顔に出さない「基本」を使う。
襟章は、ほかの部隊の人と同じ青にする。外野手で登板しないので、後ろ姿はない。
"""
import json
import os

import rival_parts as rival
import soldier_parts as base
import summer_back
import summer_cap
import tanker_parts as shared

OUT_JS = os.path.normpath(os.path.join(base.HERE, '..', '..', 'js', 'mikage_art.js'))
LOOK = 'mikage'
BARE_CELL = 'cry'                      # 見本で「手袋なし」がある場所
MURKY = 105                            # 赤・緑・青の合計がこれより小さい、にじんだ暗い色は、輪郭線とみなす
SKIN, SKIN_SHADE, LIP = (254, 206, 165), (227, 160, 118), (176, 116, 86)
SMILE_BOX = (27, 43, 41, 48)           # 「にやり」の口を引き直す範囲（左, 上, 右, 下）
SMILE = [*((x, 46) for x in range(29, 35)), (35, 45), (36, 45), (37, 44)]
GLOVE_WHITE = 190                      # 手袋の色は、どの成分もこれより明るい
GLOVE_LIGHT = 235
GLOVE_ROWS = range(45, 69)             # 驚きの汗（44行まで）は残す
GLOVE_COLUMNS = (20, 43)               # この列より外が手


def tidy(im, name):
    out = summer_back.repaint(im, lambda x, y, color: base.OUTLINE if sum(color) < MURKY else None)
    if name == 'smirk':
        out = summer_back.repaint(out, lambda x, y, color: SKIN if summer_cap.is_in(SMILE_BOX, x, y) else None)
        summer_back.paint(out, SMILE, LIP)
    return out


def cells():
    return {name: tidy(im, name) for name, im in shared.figures(LOOK).items()}


def figures():
    """白手袋をはめた、表情ごとの全身。"""
    people = cells()
    return {**people, BARE_CELL: people['base']}


def bare_figures():
    """手袋を外した、表情ごとの全身。見本にない表情は、手袋を肌の色に替える。"""
    def bare(x, y, color):
        is_hand = y in GLOVE_ROWS and (x < GLOVE_COLUMNS[0] or x > GLOVE_COLUMNS[1])
        if not is_hand or min(color) < GLOVE_WHITE:
            return None
        return SKIN if min(color) > GLOVE_LIGHT else SKIN_SHADE
    people = cells()
    drawn = people[BARE_CELL]
    return {**{name: summer_back.repaint(im, bare) for name, im in people.items()}, 'base': drawn, BARE_CELL: drawn}


def head(im, model):
    """手や服が重ならないように切り出した、軍帽の頭。"""
    whole = base.without_fists(im, model)
    return shared.with_few_colors(base.take(whole, lambda x, y: y < rival.CHIN or y <= rival.CHIN + 1 and x in rival.JAW))


def build():
    people = figures()
    heads = {name: head(im, people['base']) for name, im in people.items()}
    return {
        **{f'head_{LOOK}_{name}_rival': base.encode(im, rival.NECK) for name, im in heads.items()},
        **{f'head_side_{LOOK}_{name}_rival': base.encode(rival.side_head(heads[name]), rival.NECK) for name in shared.SIDE_FACES},
        **{f'hand_{side}_{LOOK}_rival': part for side, part in shared.hands(people['base']).items()},
    }


def main():
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('// 自動生成（tools/art/mikage_parts.py）。手で直さない。御影少尉だけに使う。\nexport const MIKAGE_ART = {\n')
        for name, part in build().items():
            f.write(f'  {name}: {json.dumps(part, separators=(",", ":"))},\n')
            print(name, part['w'], part['h'], len(part['pal']))
        f.write('};\n')


if __name__ == '__main__':
    main()
