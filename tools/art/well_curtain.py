"""賭場へ入るときの差し込みの、最後に開く紅い幕。well_parts.py から呼ぶ。紋・文字は描かない。

右半分だけを、閉じた姿から開いた姿まで横に9コマ並べる。左半分は画面で左右に返し、1ドットを2pxで見せる。
"""
import math

from PIL import Image

from front_brush import BAYER, ramp, rgb

W, H = 100, 118
GAPS = (0, 2, 7, 15, 25, 36, 46, 53, 57)   # 真ん中から幕の端まで（ドット）。はじめは重く、だんだん速く
FOLDS = 8
RED = ramp('#1c0911', '#38121b', '#571a24', '#7c2630', '#a03a3c')
GOLD = ramp('#4a2f18', '#7a5528', '#a87c3a', '#d6ad5c')
INK = rgb('#12080d')


def edge_at(frame, y):
    """幕の端の位置。すそは、上より少し遅れてついてくる。"""
    gap, before = GAPS[frame], GAPS[max(0, frame - 1)]
    is_moving = 0 < frame < len(GAPS) - 1
    sway = math.sin(frame * 1.1) * 1.2 * (y / H) if is_moving else 0
    return max(0, gap - (gap - before) * .9 * (y / H) ** 1.6 + sway)


def shade_at(frame, x, y, edge, fold):
    """縦のひだの明るさ。開くほど、ひだが深くなる。"""
    u = (x - edge) / (W - edge)
    fine = math.sin(u * FOLDS * 4 * math.pi + 1.1) * .22
    lit = .5 * max(0, 1 - (x - edge) / 26)            # 真ん中の灯りが、縁に当たる
    dark = .9 * max(0, 1 - y / 20) + .4 * (y / H)     # 上は桟の影
    return 1.95 + fold * (1.15 + .35 * frame / (len(GAPS) - 1)) + fine + lit - dark


def color_at(frame, x, y, hem):
    edge = edge_at(frame, y)
    depth = x - edge
    if depth < 0:
        return None
    if depth < 1 or y >= hem + 3:
        return INK
    fold = math.sin(depth / (W - edge) * FOLDS * 2 * math.pi + .5 * math.sin(y / 37 + frame))
    if depth < 3 or hem - 2 <= y < hem:
        tones, level = GOLD, 1.5 + fold * .9 + (.9 if y % 4 == 0 and depth < 2 else 0)
    else:
        tones, level = RED, shade_at(frame, x, y, edge, fold)
    level = max(0, min(len(tones) - 1.01, level))
    return tones[int(level + BAYER[y % 4][x % 4] / 16 * .8)]


def curtain():
    sheet = Image.new('RGBA', (W * len(GAPS), H))
    px = sheet.load()
    for frame in range(len(GAPS)):
        hem = H - 5 - (round(1.6 * math.sin(frame * .8 + 1)) if frame else 0)
        for y in range(H):
            for x in range(W):
                color = color_at(frame, x, y, hem)
                if color:
                    px[frame * W + x, y] = color + (255,)
    return sheet
