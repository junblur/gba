#!/usr/bin/env python3
"""調子の印（img/condition.png）を描く。夏帽の兵の顔が5つ、横に1列。1つ22ドット四方で、1ドットを1pxで見せる。

使い方: python3 tools/art/condition_icons.py   （描き直したら、python3 tools/stamp_images.py も実行する）
- 並びは、絶好調・好調・普通・不調・絶不調。style.css の .od-condition と同じ順にする
- 顔の色と表情の両方で見分ける。特定の隊員に見えないよう、髪や肌の色は描かない
"""
import os

from PIL import Image, ImageDraw

import summer_cap
from item_icons import outlined

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'condition.png')
SIZE = 22
INK = summer_cap.INK
CAP, CAP_SHADE, CAP_LIGHT, BRIM = (148, 128, 66), (110, 92, 44), (190, 169, 114), (75, 52, 28)
STAR, TEETH, TONGUE = (255, 212, 70), (255, 246, 216), (110, 20, 26)
MARKS = {'#': INK, 'w': TEETH, 'r': TONGUE, '*': STAR}
STAR_ROWS = ('..*..', '*****', '.***.', '.*.*.')
FACE_LEFT, MOUTH_LEFT = 6, 7

# 顔の色（ふつう・影）、目の始まる行と形、口の始まる行と形
FACES = {
    'best': ((206, 62, 42), (150, 36, 34), 11, ('.##...##.', '#..#.#..#'), 15, ('#######', '#wwwww#', '.#rrr#.', '..###..')),
    'good': ((226, 152, 56), (172, 102, 32), 11, ('.##...##.', '.##...##.'), 16, ('#.....#', '.#####.')),
    'normal': ((140, 152, 72), (98, 106, 46), 11, ('.##...##.', '.##...##.'), 17, ('.#####.',)),
    'poor': ((96, 138, 200), (62, 94, 150), 10, ('..#...#..', '.#.....#.', '.........', '.##...##.'), 16, ('.#####.', '#.....#')),
    'worst': ((158, 130, 194), (110, 84, 148), 10, ('#.#...#.#', '.#.....#.', '#.#...#.#'), 16, ('.#.#.#.', '#.#.#.#')),
}


def stamp(d, left, top, rows):
    for y, row in enumerate(rows, top):
        for x, mark in enumerate(row, left):
            if mark in MARKS:
                d.point((x, y), fill=MARKS[mark])


def soldier(color, shade, eye_top, eyes, mouth_top, mouth):
    def shape(d):
        d.ellipse([3, 5, 18, 20], fill=shade)
        d.ellipse([3, 5, 16, 20], fill=color)
        d.rectangle([1, 9, 3, 17], fill=CAP)                    # 帽子の垂れ布
        d.line([(1, 9), (1, 17)], fill=CAP_LIGHT)
        d.rectangle([18, 9, 20, 17], fill=CAP_SHADE)
        d.ellipse([3, 1, 18, 13], fill=CAP)
        d.rectangle([3, 9, 16, 14], fill=color)
        d.rectangle([17, 9, 18, 14], fill=shade)
        d.rectangle([15, 3, 18, 8], fill=CAP_SHADE)
        d.line([(6, 2), (10, 1)], fill=CAP_LIGHT)
        d.line([(4, 4), (5, 3)], fill=CAP_LIGHT)
        d.rectangle([4, 8, 17, 9], fill=BRIM)
        stamp(d, 8, 3, STAR_ROWS)
        stamp(d, FACE_LEFT, eye_top, eyes)
        stamp(d, MOUTH_LEFT, mouth_top, mouth)
    return shape


def main():
    sheet = Image.new('RGBA', (SIZE * len(FACES), SIZE))
    for i, face in enumerate(FACES.values()):
        sheet.paste(outlined(soldier(*face)).crop((0, 0, SIZE, SIZE)), (i * SIZE, 0))
    sheet.save(OUT, optimize=True)
    print(f'{OUT}: {sheet.size}')


if __name__ == '__main__':
    main()
