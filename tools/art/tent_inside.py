"""任務から帰還した画面の景色（補給基地の天幕の中）。fronts.py から呼ぶ。印や文字は描かない。"""
from depot import CANVAS, INK, STRAW, WOOD, bale, crate, depot
from front_brush import BAYER, H, W, Brush, mix, ramp, rgb

EYE = (142, 134)                 # 奥へ向かう線が集まる点
BACK = (42, 242, 58, 100, 166)    # 奥の幕の 左・右・棟・軒・地面
LAMP = (82, 86)
DOOR = (111, 173, 84)             # 入口の 左・右・上
CLOTH = ramp('#3c4a30', '#4d5d3a', '#617247', '#788957', '#93a26c')
SOIL = ramp('#6f5a3c', '#8a7049', '#a1855a', '#b79a6c')
GLOW = rgb('#ffd98a')


def shaded(x, y, level, tones):
    """level（0〜tones の数-1）を、網目で2色に散らす。"""
    level = max(0, min(len(tones) - 1.01, level))
    return tones[int(level + BAYER[y % 4][x % 4] / 16)]


def surface(x, y):
    """その点が、奥の幕・屋根・横の幕・地面のどれかと、棟や軒に沿った位置。"""
    left, right, ridge, eave, ground = BACK
    half = (right - left) / 2
    dx, dy = x - EYE[0], y - EYE[1]
    roof_y = ridge + (eave - ridge) * abs(dx) / half
    if left <= x <= right and roof_y <= y <= ground:
        return 'back', dx, 1
    side = abs(dx) / half                                       # 奥の幕の何倍手前か（横の幕）
    slope = (eave - ridge) / half
    roof = (abs(dx) * slope - dy) / (EYE[1] - ridge)            # 同じく屋根
    floor = dy / (ground - EYE[1])
    near = max(side, roof, floor)
    if near == floor:
        return 'floor', dx / near, near
    return ('side', dy / near, near) if near == side else ('roof', dx / near, near)


def cloth(b):
    for y in range(H):
        for x in range(W):
            kind, along, near = surface(x, y)
            lamp = max(0, 1 - ((x - LAMP[0]) ** 2 + ((y - LAMP[1]) * 1.15) ** 2) ** .5 / 105)
            if kind == 'floor':
                door = max(0, 1 - abs(x - EYE[0] - (y - 166) * .25) / (34 + (y - 166) * .7)) * max(0, 1 - (y - 166) / 62)
                b.put(x, y, shaded(x, y, 1.1 + lamp * .9 + door * 2.4 - (near - 1) * .35, SOIL))
                continue
            base = {'back': 1.5, 'roof': 1.9 if x < EYE[0] else 1.2, 'side': 1.0 if x < EYE[0] else .6}[kind]
            fold = .35 if int(abs(along)) % 22 < 5 else 0       # 布のたるみ
            b.put(x, y, shaded(x, y, base + lamp * 2.2 - fold - (near - 1) * .25, CLOTH))
            if kind != 'back' and int(abs(along)) % 37 == 0 and near > 1.02:
                b.put(x, y, CLOTH[0])


def frame(b):
    """棟木・軒の縁・奥の幕の縁と、支えの柱。"""
    left, right, ridge, eave, ground = BACK
    line = b.draw.line
    line([(left, eave), (EYE[0], ridge), (right, eave)], fill=CLOTH[0], width=2)
    for x, out in ((left, -1), (right, 1)):
        far = x + out * 100
        line([(x, eave), (x, ground)], fill=CLOTH[0], width=2)
        line([(x, eave), (far, EYE[1] + (eave - EYE[1]) * (abs(far - EYE[0]) / abs(x - EYE[0])))], fill=CLOTH[0], width=2)
        line([(x, ground), (far, EYE[1] + (ground - EYE[1]) * (abs(far - EYE[0]) / abs(x - EYE[0])))], fill=SOIL[0], width=3)
    line([(left, ground), (right, ground)], fill=SOIL[0], width=2)
    b.draw.polygon([(EYE[0] - 3, ridge), (EYE[0] + 3, ridge), (EYE[0] + 8, 0), (EYE[0] - 8, 0)], fill=INK)
    b.draw.polygon([(EYE[0] - 2, ridge), (EYE[0] + 2, ridge), (EYE[0] + 6, 0), (EYE[0] - 6, 0)], fill=WOOD[1])
    b.draw.polygon([(EYE[0] - 2, ridge), (EYE[0] - 1, ridge), (EYE[0] - 3, 0), (EYE[0] - 6, 0)], fill=WOOD[2])


def door(b):
    """左右に開いた入口。外は、補給基地の景色をそのまま使う。"""
    left, right, top = DOOR
    ground = BACK[4]
    mid = (left + right) // 2
    view = depot()
    for y in range(top, ground + 1):
        t = (y - top) / (ground - top)
        half = (right - left) / 2 * min(1, .1 + t * 1.5) ** .8
        for x in range(int(mid - half), int(mid + half) + 1):
            b.put(x, y, mix(view.getpixel((x + 160 - mid, y)), rgb('#fff6d8'), .16))
        for side in (-1, 1):                                    # 折り返した幕
            fold = 5 + round(5 * (1 - abs(t - .55) * 1.4))
            for k in range(fold):
                x = mid + side * (half + k)
                b.put(x, y, INK if k in (0, fold - 1) else CLOTH[4] if k < fold * .4 else CLOTH[3] if k < fold * .7 else CLOTH[2])
    for side in (-1, 1):                                        # 幕を結ぶひも
        x = mid + side * ((right - left) // 2 + 4)
        b.draw.rectangle([x - 6, 124, x + 5, 126], fill=STRAW[1])
        b.draw.line([(x, 126), (x + side, 132)], fill=STRAW[2])


def lamp(b):
    x, y = LAMP
    for r, t in ((34, .10), (23, .16), (14, .25)):
        for yy in range(y - r, y + r + 1):
            for xx in range(x - r, x + r + 1):
                if (xx - x) ** 2 + (yy - y) ** 2 <= r * r:
                    b.blend(xx, yy, GLOW, t)
    b.draw.line([(x, 0), (x, y - 15)], fill=INK)
    b.draw.arc([x - 6, y - 17, x + 6, y - 5], 180, 360, fill=INK)
    b.draw.rectangle([x - 5, y - 11, x + 5, y - 8], fill=INK)
    b.draw.line([(x - 4, y - 10), (x + 3, y - 10)], fill=WOOD[2])
    b.draw.rectangle([x - 6, y - 8, x + 6, y + 6], fill=INK)
    b.draw.rectangle([x - 5, y - 7, x + 5, y + 5], fill=rgb('#ffe9a8'))
    b.draw.ellipse([x - 3, y - 4, x + 3, y + 5], fill=rgb('#ffb347'))
    b.draw.ellipse([x - 1, y - 1, x + 1, y + 4], fill=rgb('#fffbe6'))
    b.draw.rectangle([x - 7, y + 6, x + 7, y + 9], fill=INK)
    b.draw.line([(x - 5, y + 7), (x + 4, y + 7)], fill=WOOD[2])


def cot(b):
    """左の奥の寝床。わら布団に、たたんだ毛布と枕。"""
    x, y = 14, 178
    for leg in (x + 4, x + 74):
        b.draw.rectangle([leg, y, leg + 3, y + 12], fill=INK)
    b.draw.rectangle([x, y - 5, x + 82, y + 3], fill=INK)
    b.draw.rectangle([x + 1, y - 4, x + 81, y - 1], fill=WOOD[2])
    b.draw.rectangle([x + 1, y - 0, x + 81, y + 2], fill=WOOD[1])
    b.draw.rounded_rectangle([x + 2, y - 13, x + 80, y - 5], radius=3, fill=INK)
    b.draw.rounded_rectangle([x + 3, y - 12, x + 79, y - 6], radius=3, fill=STRAW[2])
    b.draw.rounded_rectangle([x + 4, y - 20, x + 24, y - 11], radius=3, fill=INK)
    b.draw.rounded_rectangle([x + 5, y - 19, x + 23, y - 12], radius=3, fill=rgb('#e8e2cc'))


def bat_and_ball(b):
    """荷に立てかけた木のバットと、球。"""
    for i in range(46):
        t = i / 45
        x, y = 213 - 21 * t, 142 + 46 * t
        wide = 3 if t < .5 else 2 if t < .75 else 1
        for k in range(-wide - 1, wide + 2):
            b.put(x + k, y, INK if abs(k) > wide else rgb('#e6bf7c') if k < 0 else rgb('#c9985a'))
    b.draw.ellipse([172, 182, 182, 192], fill=INK)
    b.draw.ellipse([173, 183, 181, 191], fill=rgb('#f4f0e4'))
    b.draw.arc([168, 183, 176, 191], 300, 60, fill=rgb('#c0503c'))


def tent_inside():
    b = Brush(61)
    cloth(b)
    frame(b)
    door(b)
    lamp(b)
    cot(b)
    for spot in ((252, 196, 70, 11, 1), (56, 192, 52, 9, 2)):
        b.shade(*spot, rgb('#3a3548'), .32, top=168)
    for args in ((208, 174, 34, 25), (246, 176, 38, 28), (224, 148, 32, 21)):
        crate(b, *args)
    for x, y in ((206, 192), (233, 193), (260, 192), (219, 180), (246, 180)):
        bale(b, x, y)
    bat_and_ball(b)
    return b.image
