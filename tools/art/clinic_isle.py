"""軍医の孤島（朝もやの海と、歯車の付いた木造の診療所）。fronts.py から呼ぶ。

赤い十字の印・旗・文字は描かない。人物が立つ中央の手前は、明るく、物を少なくしておく。
"""
import math

from PIL import Image

from front_brush import H, W, Brush, mix, ramp, rgb

INK = rgb('#33302f')
WOOD = ramp('#4c3a30', '#6d5340', '#8d6e50', '#a98a63', '#c4a87c')
TIN = ramp('#3f5a5e', '#567678', '#73958f', '#9bb7a8')
BRASS = ramp('#5e421f', '#8f6a2c', '#bf9440', '#e3c46c', '#f7e6a6')
GLOW = ramp('#c98a35', '#f0bd58', '#ffe59a')
CLOTH = ramp('#b9c4c0', '#dfe5da', '#f8f7ea')
HORIZON = 122
GROUND_Y = 158


def gear(b: Brush, cx: float, cy: float, radius: float, teeth: int, tones=BRASS) -> None:
    """歯車。左上から光が当たる。"""
    reach = int(radius * 1.25) + 2
    for y in range(int(cy) - reach, int(cy) + reach + 1):
        for x in range(int(cx) - reach, int(cx) + reach + 1):
            dx, dy = x - cx, y - cy
            dist, angle = math.hypot(dx, dy), math.atan2(dy, dx)
            edge = radius * (1.18 if math.cos(angle * teeth) > .1 else 1)
            is_spoke = abs(math.sin(angle * 2)) < 2.4 / max(dist, 1)
            is_open = radius * .3 < dist < radius * .68 and not is_spoke
            if dist > edge or is_open or dist < radius * .1:
                continue
            light = -(dx + dy) / (radius * 1.5)
            is_rim = dist > edge - 1.3 or abs(dist - radius * .68) < .7 or abs(dist - radius * .3) < .7
            b.put(x, y, tones[0] if is_rim else tones[3] if light > .35 else tones[2] if light > -.35 else tones[1])


def sea(b: Brush) -> None:
    b.gradient(HORIZON, GROUND_Y, ramp('#b9dcd2', '#98c9c6', '#7ab5b9', '#63a2ab'))
    for i in range(70):
        y = HORIZON + 1 + int((i / 70) ** 1.4 * (GROUND_Y - HORIZON - 3))
        x, length = b.random.randint(-6, W), b.random.randint(3, 6 + (y - HORIZON) // 3)
        for k in range(length):
            b.put(x + k, y, rgb('#e6f4e6') if i % 3 else rgb('#548f9c'))


def planks(b: Brush, left: int, right: int, top: int, bottom: int) -> None:
    """継ぎはぎの板壁。左を明るく、軒の下を暗くする。"""
    x = left
    while x <= right:
        width = b.random.randint(5, 8)
        tone = b.random.choice((1, 2, 2, 3))
        for xx in range(x, min(right, x + width - 1) + 1):
            for y in range(top, bottom + 1):
                shade = tone - (y < top + 4) - (xx > (left + right) * .5 + 34)
                b.put(xx, y, WOOD[0] if xx == x else WOOD[max(1, shade + (xx == x + 1))])
        for y in (top + 8, bottom - 5):
            b.put(x + width // 2, y, WOOD[0])
        x += width


def tin_roof(b: Brush, left: int, right: int, eaves: int, height: int, lean: int) -> None:
    """波板の屋根。lean は、上の辺を縮める幅。"""
    for y in range(eaves - height, eaves + 1):
        t = (eaves - y) / height
        x0, x1 = left + lean * t, right - lean * t
        for x in range(int(x0), int(x1) + 1):
            wave = (x - int(x0 * .4)) % 6
            b.put(x, y, TIN[3] if wave == 1 else TIN[0] if wave == 5 else TIN[2] if t > .5 else TIN[1])
    b.draw.line([(left, eaves + 1), (right, eaves + 1)], fill=INK)
    b.draw.line([(left + lean, eaves - height), (right - lean, eaves - height)], fill=TIN[3])


def round_window(b: Brush, cx: int, cy: int, r: int) -> None:
    b.draw.ellipse([cx - r - 2, cy - r - 2, cx + r + 2, cy + r + 2], fill=BRASS[1], outline=BRASS[0])
    b.draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=GLOW[1])
    b.draw.ellipse([cx - r + 2, cy - r + 1, cx + r - 3, cy + r - 4], fill=GLOW[2])
    b.draw.line([(cx, cy - r), (cx, cy + r)], fill=BRASS[0])
    b.draw.line([(cx - r, cy), (cx + r, cy)], fill=BRASS[0])


def chimney(b: Brush, x: int, bottom: int, height: int) -> None:
    b.draw.rectangle([x - 4, bottom - height, x + 4, bottom], fill=TIN[1], outline=INK)
    b.draw.line([(x - 2, bottom - height + 1), (x - 2, bottom - 1)], fill=TIN[3])
    b.draw.rectangle([x - 6, bottom - height - 4, x + 6, bottom - height], fill=TIN[2], outline=INK)
    steam = ramp('#c5d9d2', '#e6efe4', '#fbfbf0')
    for i, (dx, dy, r) in enumerate(((3, -9, 4), (10, -17, 6), (20, -25, 7), (33, -31, 6))):
        for tone, shift, k in zip(steam, (1, 0, -1), (1, .85, .5)):
            cx, cy = x + dx + shift, bottom - height + dy + shift
            b.draw.ellipse([cx - r * k, cy - r * k * .8, cx + r * k, cy + r * k * .8], fill=mix(b.px[int(x + dx), max(0, int(cy))], tone, .9 - i * .13))


def clinic(b: Brush) -> None:
    """母屋と、右の低い工房。屋根の後ろに大きな歯車。"""
    gear(b, 196, 82, 27, 12)
    gear(b, 232, 101, 14, 9)
    chimney(b, 112, 92, 30)
    planks(b, 100, 206, 106, GROUND_Y)
    planks(b, 207, 252, 126, GROUND_Y)
    tin_roof(b, 92, 214, 106, 24, 16)
    tin_roof(b, 204, 260, 126, 13, 6)
    # 入口。薬の棚の灯りがもれる
    b.draw.rectangle([143, 118, 167, GROUND_Y], fill=WOOD[0])
    b.draw.rectangle([146, 121, 164, GROUND_Y], fill=GLOW[0])
    b.draw.rectangle([148, 123, 162, GROUND_Y], fill=GLOW[1])
    for y in (130, 139):
        b.draw.line([(148, y), (162, y)], fill=WOOD[1])
        for x in (150, 154, 159):
            b.draw.rectangle([x, y - 4, x + 1, y - 1], fill=TIN[1])
    for x in (145, 156):                                                    # 短い白いのれん
        b.draw.polygon([(x, 120), (x + 10, 120), (x + 9, 129), (x + 1, 130)], fill=CLOTH[1], outline=CLOTH[0])
    round_window(b, 122, 128, 9)
    round_window(b, 187, 128, 9)
    b.draw.rectangle([219, 137, 240, 148], fill=INK)
    b.draw.rectangle([220, 138, 239, 147], fill=GLOW[0])
    for x in (226, 233):
        b.draw.line([(x, 138), (x, 147)], fill=INK)
    # 戸口の上の、聴診器の看板
    b.draw.ellipse([149, 107, 161, 117], fill=WOOD[3], outline=WOOD[0])
    b.draw.arc([152, 108, 158, 114], 0, 180, fill=INK)
    b.put(155, 115, BRASS[3])


def laundry(b: Brush) -> None:
    """左の物干しに、白衣と包帯。"""
    for x in (36, 88):
        b.draw.line([(x, 118), (x, GROUND_Y + 4)], fill=WOOD[1], width=2)
        b.draw.line([(x - 5, 120), (x + 6, 120)], fill=WOOD[1])
    b.draw.line([(36, 121), (62, 124), (88, 121)], fill=INK)
    b.draw.polygon([(48, 123), (62, 124), (68, 131), (65, 134), (62, 131), (63, 148), (47, 147), (48, 131), (44, 134), (42, 131)], fill=CLOTH[2], outline=CLOTH[0])
    b.draw.line([(55, 126), (55, 146)], fill=CLOTH[0])
    for x, length in ((74, 17), (79, 22), (83, 13)):
        b.draw.rectangle([x, 123, x + 2, 123 + length], fill=CLOTH[1])
        b.draw.line([(x, 123), (x, 123 + length)], fill=CLOTH[2])


def junk(b: Brush) -> None:
    """右の、歯車と部品の山。"""
    dull = ramp('#4a3d33', '#75614a', '#9a8460', '#bfa87a', '#d8c79a')
    gear(b, 283, 144, 11, 9, dull)
    b.draw.rectangle([260, 147, 278, 163], fill=WOOD[3], outline=WOOD[0])
    b.draw.line([(261, 148), (277, 148)], fill=WOOD[4])
    b.draw.line([(261, 155), (277, 155)], fill=WOOD[1])
    b.draw.line([(269, 149), (269, 162)], fill=WOOD[1])
    gear(b, 268, 139, 8, 8)


def clinic_isle() -> Image.Image:
    b = Brush(31)
    r = b.random
    far, mid = ramp('#7fb09c', '#8fbda4', '#a3cbae', '#bcdabb'), ramp('#37705a', '#478463', '#5f9c68', '#8aba78')
    near, root = ramp('#1f5148', '#2b6650', '#437f55', '#72a55e'), rgb('#3a7156')
    soil, shadow = ramp('#c2ad7a', '#d5c291', '#e5d6ab'), rgb('#5c6f48')
    b.gradient(0, HORIZON, ramp('#8ecbd2', '#a5d6d6', '#bfe1d8', '#d8ead6', '#eff0d4', '#fbf1d0'))
    for cloud in ((58, 36, .9), (262, 44, 1.1), (160, 26, .6)):
        b.cloud(*cloud, tones=('#cfe6da', '#eff5e6', '#ffffff'))
    b.ridge(HORIZON - 1, 9, *ramp('#a9d0c8', '#c0dfd1'), 6)
    sea(b)
    b.mist(HORIZON + 2, 5, rgb('#f3f6e4'), 2, .8)
    for x in [*range(-10, 30, 13), *range(300, W + 14, 13)]:
        b.bush(x, 146 + r.randint(-5, 4), 15, 15 + r.randint(0, 5), far, 70, 4)
    b.draw.rectangle([0, 154, W, 158], fill=mid[1])
    b.gradient(157, H, ramp('#6fa560', '#82b464', '#97c26c', '#a5cb72', '#b0d27a'))
    b.patch(160, 194, 118, 18, soil, 3)
    b.patch(156, 168, 24, 11, soil, 8)
    b.patch(62, 228, 84, 9, soil, 5)
    laundry(b)
    clinic(b)
    for spot in ((92, 167, 40, 4, 1), (232, 167, 40, 4, 2), (20, 188, 46, 8, 4), (304, 196, 42, 8, 6)):
        b.shade(*spot, shadow)
    for x in [*range(0, 142, 3), *range(171, W, 3)]:
        b.tuft(x, 160 + r.randint(0, 2), 4, mid, root)
    junk(b)
    for _ in range(110):
        x, y = r.randint(0, W), r.randint(166, H - 1)
        if b.px[min(W - 1, x), y] in soil and r.random() < .85:
            continue
        b.tuft(x, y, 2 + (y - 160) / 16, near if y > 205 else mid, root)
    for x in [*range(-6, 30, 12), *range(306, W + 14, 12)]:
        b.bush(x, 168 + r.randint(-3, 3), 13, 11 + r.randint(0, 4), near, 75, 6)
    bark, needles = ramp('#3b332e', '#5f4e40', '#84705a', '#a8957a'), ramp('#1d4a44', '#2a6050', '#3f7a56', '#6ea164')
    for x, y, height, lean, pads in ((-4, 214, 158, 34, ((26, 60, 30, 9), (6, 84, 26, 8), (46, 42, 24, 8))),
                                     (324, 218, 150, -30, ((296, 74, 28, 9), (318, 98, 24, 8), (280, 56, 22, 7)))):  # 海風で曲がった松
        b.trunk(x, y, height, lean, 5, bark, 7)
        for px, py, rx, ry in pads:
            b.bush(px, py, rx, ry, needles, 130, 5)
    b.mist(152, 4, rgb('#f3f6e4'), 9, .35)
    return b.image
