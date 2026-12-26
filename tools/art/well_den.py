"""鬼哭島の枯れ井戸の底にある賭場の景色。fronts.py から呼ぶ。人の姿・印・文字は描かない。"""
import math

from front_brush import BAYER, H, W, Brush, mix, ramp, rgb

FLOOR = 164                      # 壁と床の境目
LAMPS = ((48, 118), (272, 118))  # 灯りの真ん中
INK = rgb('#160f16')
STONE = ramp('#251f2c', '#352d3a', '#4a3f46', '#66574f', '#8a7358', '#b0925f')
EARTH = ramp('#2a2024', '#3d2e2a', '#553f31', '#70543a', '#8f6d45')
MAT = ramp('#5a4528', '#7d6236', '#a08048', '#c2a05e', '#dcbf7c')
CURTAIN = ramp('#2c0f18', '#4a1720', '#6e222a', '#8f3434')
WOOD = ramp('#2f2019', '#523622', '#7a5433', '#a5794a')
MASK = ramp('#a8987c', '#dccdaa', '#f6eed8')
GLOW = rgb('#ffc56e')


def light(x, y):
    """灯りの当たり方。0（暗い）〜1。"""
    return min(1, sum(max(0, 1 - math.hypot(x - lx, (y - ly) * 1.1) / 120) ** 1.3 for lx, ly in LAMPS))


def shaded(x, y, level, tones):
    level = max(0, min(len(tones) - 1.01, level))
    return tones[int(level + BAYER[y % 4][x % 4] / 16)]


def wall(b):
    """石を積んだ、丸い井戸の壁。真ん中ほど奥にあるので、段の線をたわませる。"""
    sag = lambda x: 10 * (1 - ((x - W / 2) / (W / 2)) ** 2)
    for y in range(FLOOR + 4):
        for x in range(W):
            v = y - sag(x) + 14
            row = int(v // 15)
            u = x + (row % 2) * 14 + (row * 7) % 9
            joint = v % 15 < 1.5 or u % 28 < 1.5
            rim = v % 15 < 3 or u % 28 < 3
            tone = .5 + light(x, y) * 3.4 + ((row * 5 + int(u // 28) * 3) % 4) * .16
            b.put(x, y, shaded(x, y, tone - 1.3 if joint else tone + .55 if rim else tone, STONE))


def shaft(b):
    """上に抜ける井戸の口。夜空と、下りてきた縄。"""
    b.draw.ellipse([112, -34, 208, 30], fill=INK)
    b.draw.ellipse([118, -34, 202, 25], fill=STONE[1])
    b.draw.ellipse([126, -34, 194, 18], fill=rgb('#1d2a4c'))
    for x, y in ((142, 6), (158, 11), (176, 4), (168, 1)):
        b.put(x, y, rgb('#cfd8ee'))
    for y in range(0, 72):
        b.put(118, y, WOOD[3] if y % 4 < 2 else WOOD[2])
        b.put(119, y, WOOD[1])
    b.draw.rectangle([109, 70, 128, 86], fill=INK)
    for i, x in enumerate(range(110, 128, 3)):
        b.draw.rectangle([x, 72, x + 1, 85], fill=WOOD[3] if i < 2 else WOOD[2] if i < 4 else WOOD[1])
    b.draw.rectangle([109, 76, 128, 77], fill=INK)


def alcove(b):
    """奥の幕。真ん中が少し開いていて、中は見えない。"""
    left, right, top = 138, 222, 74
    b.draw.rectangle([left - 5, top - 7, right + 5, FLOOR + 3], fill=INK)
    b.draw.rectangle([left - 4, top - 6, right + 4, top - 1], fill=WOOD[2])
    b.draw.line([(left - 4, top - 6), (right + 4, top - 6)], fill=WOOD[3])
    for x0 in (left - 4, right + 1):
        b.draw.rectangle([x0, top, x0 + 3, FLOOR + 2], fill=WOOD[1])
    mid = (left + right) // 2
    for y in range(top, FLOOR + 2):
        gap = 3 + (y - top) * .12
        for x in range(left, right + 1):
            if abs(x - mid) < gap:
                b.put(x, y, rgb('#0d0910'))
                continue
            fold = math.sin((x - mid) / 3.4 + (.35 if x > mid else 0)) * .8
            b.put(x, y, shaded(x, y, .7 + fold + light(x, y) * 1.6 - (y > FLOOR - 3) * 1.2, CURTAIN))


def fox_mask(b, cx, cy):
    """壁に掛けた狐の面。"""
    p = lambda *points: [(cx + x, cy + y) for x, y in points]
    b.draw.polygon(p((-11, -12), (-5, -6), (5, -6), (11, -12), (11, 2), (5, 10), (0, 13), (-5, 10), (-11, 2)), fill=INK)
    b.draw.polygon(p((-9, -8), (-5, -4), (5, -4), (9, -8), (9, 1), (4, 8), (0, 11), (-4, 8), (-9, 1)), fill=MASK[2])
    b.draw.polygon(p((9, -8), (5, -4), (5, 6), (9, 1)), fill=MASK[1])
    b.draw.line(p((4, 8), (0, 11)), fill=MASK[0])
    red = rgb('#c8402f')
    for side in (-1, 1):
        b.draw.line(p((8 * side, -6), (6 * side, -3)), fill=red, width=2)
        b.draw.line(p((7 * side, -1), (3 * side, 1)), fill=INK, width=2)
        b.draw.line(p((7 * side, 4), (4 * side, 5)), fill=red)
    b.draw.rectangle([cx - 1, cy + 7, cx + 1, cy + 8], fill=INK)
    b.draw.line(p((0, -4), (0, -2)), fill=red)


def lamp(b, x, y):
    """無地の紙の行灯。"""
    for r, t in ((40, .08), (27, .12), (17, .2)):
        for yy in range(y - r, y + r + 1):
            for xx in range(x - r, x + r + 1):
                if (xx - x) ** 2 + (yy - y) ** 2 <= r * r:
                    b.blend(xx, yy, GLOW, t)
    b.draw.rectangle([x - 1, y + 16, x + 1, FLOOR + 6], fill=INK)
    b.draw.rectangle([x - 10, FLOOR + 5, x + 10, FLOOR + 9], fill=INK)
    b.draw.line([(x - 8, FLOOR + 6), (x + 8, FLOOR + 6)], fill=WOOD[2])
    b.draw.rectangle([x - 11, y - 17, x + 11, y + 17], fill=INK)
    b.draw.rectangle([x - 9, y - 14, x + 9, y + 14], fill=rgb('#ffd890'))
    b.draw.rectangle([x + 5, y - 14, x + 9, y + 14], fill=rgb('#eeb562'))
    b.draw.ellipse([x - 5, y - 4, x + 4, y + 12], fill=rgb('#fff3cc'))
    b.draw.line([(x, y - 14), (x, y + 14)], fill=WOOD[2])
    b.draw.line([(x - 9, y - 4), (x + 9, y - 4)], fill=WOOD[2])


def floor(b):
    for y in range(FLOOR, H):
        for x in range(W):
            b.put(x, y, shaded(x, y, .7 + light(x, y) * 2.6 + (y - FLOOR) / 90, EARTH))
    b.draw.line([(0, FLOOR), (W, FLOOR)], fill=STONE[0], width=3)
    for y in range(176, H):                                    # ござ。手前ほど広い
        t = (y - 176) / (H - 176)
        left, right = 60 - 46 * t, 260 + 46 * t
        for x in range(int(left), int(right) + 1):
            edge = x - left < 4 + t * 3 or right - x < 4 + t * 3 or y < 178
            weave = .25 if (y // 2) % 2 else 0
            seam = abs(x - W / 2 - (x - W / 2) * 0) < 1
            b.put(x, y, CURTAIN[1] if edge else shaded(x, y, .9 + light(x, 150) * 1.8 + t * .7 - weave - seam * .9, MAT))


def well_den():
    b = Brush(97)
    wall(b)
    shaft(b)
    alcove(b)
    for x, y in ((80, 114), (110, 124), (244, 114), (32, 70), (290, 70)):
        fox_mask(b, x, y)
    floor(b)
    for x, y in LAMPS:
        lamp(b, x, y)
    b.shade(180, 172, 60, 8, 3, rgb('#1a1220'), .35, top=FLOOR)
    return b.image
