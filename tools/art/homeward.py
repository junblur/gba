"""結末の画面で使う、夕焼けの帰り道（低い夕日・遠い山なみ・刈り入れ前の田・土の道・電信柱）。

fronts.py から呼ぶ。どこの国とも分からないように、旗・文字・目印になる建物は描かない。
"""
import math

from PIL import Image

from front_brush import H, W, Brush, mix, ramp, rgb

SKY = ramp('#4d4a7c', '#75588a', '#a9668a', '#d97a78', '#f09a62', '#f9bf66', '#fddc8a')
SUN = ramp('#ffe9a6', '#fff6d2')
FAR, FAR_LIGHT = rgb('#a8637a'), rgb('#c47a7c')
NEAR, NEAR_LIGHT = rgb('#6d4a68'), rgb('#8a5a6c')
FIELD = ramp('#80552f', '#a87434', '#cd963d', '#ebbb55')
ROAD = ramp('#6d4a3e', '#93664c', '#b5835a', '#d2a06c')
TREE = ramp('#33283f', '#46344a', '#5d4350', '#8c5c50')
POLE = ramp('#2f2438', '#56404a')
HORIZON = 112
MIDDLE = 160
SUN_AT = (160, 84, 21)


def sky(b: Brush) -> None:
    b.gradient(0, HORIZON + 6, SKY)
    x, y, r = SUN_AT
    for yy in range(y - r * 3, y + r * 3):
        for xx in range(x - r * 3, x + r * 3):
            far = math.hypot(xx - x, yy - y) / r
            if 1 < far < 2.7 and (xx + yy) % 2 == 0:
                b.blend(xx, yy, SUN[0], .5 * (1 - far / 2.7))
    b.draw.ellipse([x - r, y - r, x + r, y + r], fill=SUN[0])
    b.draw.ellipse([x - r + 3, y - r + 3, x + r - 4, y + r - 4], fill=SUN[1])
    for cx, cy, length, thick in ((62, 34, 46, 3), (92, 41, 30, 2), (246, 26, 54, 3), (222, 34, 28, 2), (274, 58, 34, 2), (40, 66, 32, 2)):
        for i in range(-length, length):
            tall = thick * (1 - (i / length) ** 2)
            for k in range(int(-tall), int(tall) + 1):
                b.put(cx + i, cy + k, rgb('#ffc884') if k > 0 else rgb('#c9728a'))


def birds(b: Brush) -> None:
    """ねぐらへ帰る鳥。"""
    for x, y in ((204, 52), (214, 47), (223, 53), (233, 49), (212, 58)):
        for dx, dy in ((-3, -1), (-2, -2), (-1, -1), (0, 0), (1, -1), (2, -2), (3, -1)):
            b.put(x + dx, y + dy, POLE[0])


def road_edges(y: int) -> tuple[float, float]:
    t = (y - HORIZON) / (H - HORIZON)
    bend = 9 * math.sin(t * 3.1) * (1 - t)
    half = 3 + 112 * t ** 1.25
    return MIDDLE + bend - half, MIDDLE + bend + half


def ground(b: Brush) -> None:
    for y in range(HORIZON, H):
        t = (y - HORIZON) / (H - HORIZON)
        left, right = road_edges(y)
        for x in range(W):
            if left <= x <= right:
                u = (x - left) / (right - left)
                rut = abs(u - .27) < .045 or abs(u - .73) < .045
                color = ROAD[1] if rut or u < .03 or u > .97 else ROAD[3] if abs(u - .5) < .11 + .012 * math.sin(y / 2.3) else ROAD[2]
                if (x * 7 + y * 13) % 41 == 0 and t > .15:
                    color = ROAD[0] if (x + y) % 2 else ROAD[3]
            else:
                row = math.sin(1 / (t + .06) * 5.2)      # 遠いほど細かい、稲の列
                color = FIELD[3] if row > .55 else FIELD[2] if row > -.35 else FIELD[1]
                if t > .12 and (x * 5 + y * 3 + (x * y) % 7) % 11 == 0:
                    color = FIELD[1] if row > 0 else FIELD[0]
            b.put(x, y, color)


def grass(b: Brush) -> None:
    """道の両側の草。手前ほど大きい。"""
    tones = [TREE[1], rgb('#6d5238'), rgb('#94703a'), rgb('#cf9c48')]
    for y in range(HORIZON + 10, H + 8, 5):
        left, right = road_edges(min(H - 1, y))
        size = 2 + 11 * (y - HORIZON) / (H - HORIZON)
        for edge, side in ((left, -1), (right, 1)):
            for i in range(3):
                b.tuft(edge + side * i * size * .55 + b.random.uniform(-2, 2), y + b.random.uniform(-1, 2), size * b.random.uniform(.7, 1.1), tones, TREE[0])


def pole(b: Brush, x: int, y: int, height: int) -> tuple[int, int]:
    width = max(1, height // 34)
    b.draw.rectangle([x, y - height, x + width, y], fill=POLE[0])
    b.draw.line([(x + width, y - height), (x + width, y)], fill=POLE[1])
    arm = max(2, height // 8)
    b.draw.line([(x - arm, y - height + arm), (x + arm + width, y - height + arm)], fill=POLE[0], width=max(1, width))
    return x, y - height + arm


def poles(b: Brush) -> None:
    tops = [pole(b, x, y, height) for x, y, height in ((183, 117, 13), (201, 125, 28), (233, 142, 58), (298, 178, 118))]
    for (x1, y1), (x2, y2) in zip(tops, tops[1:]):
        for side in (-1, 1):
            for i in range(x2 - x1 + 1):
                t = i / (x2 - x1)
                b.put(x1 + i + side * 2 * t, y1 + (y2 - y1) * t + 5 * math.sin(math.pi * t) * (x2 - x1) / 60, POLE[0])


def homeward() -> Image.Image:
    b = Brush(200)
    sky(b)
    b.ridge(HORIZON - 1, 21, FAR, FAR_LIGHT, 5)
    b.ridge(HORIZON + 4, 9, NEAR, NEAR_LIGHT, 12)
    birds(b)
    ground(b)
    for x, y, rx, ry, count in ((18, 108, 27, 19, 190), (54, 113, 17, 10, 90), (88, 115, 9, 5, 30), (262, 114, 13, 7, 50), (308, 111, 22, 14, 120)):
        b.bush(x, y, rx, ry, TREE, count, 4)
    poles(b)
    grass(b)
    b.mist(HORIZON + 3, 3, mix(SKY[5], SKY[6], .5), 8, .5)
    return b.image
