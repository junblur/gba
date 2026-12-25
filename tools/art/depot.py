"""導入の会話で使う、補給基地の景色（天幕・木箱・米俵・荷車）。fronts.py から呼ぶ。印や文字は描かない。"""
from PIL import Image

from front_brush import H, W, Brush, ramp, rgb

INK = rgb('#3d3524')
CANVAS = ramp('#4c5a34', '#66763f', '#83934f', '#a5b267')
WOOD = ramp('#5f452c', '#8a6640', '#b08a56', '#d0ad74')
STRAW = ramp('#7d6433', '#a98a48', '#cfb064', '#ead391')


def tent(b: Brush, x: int, y: int, half: int, height: int) -> None:
    """三角の天幕。入口を開け、左の面を明るくする。"""
    top, eave = y - height, y - round(height * .36)
    for row in range(top, y + 1):
        t = (row - top) / (eave - top)
        width = half * min(1, t) + (2 if row > eave else 0)
        for dx in range(int(-width), int(width) + 1):
            u = dx / (width + .01)
            tone = 3 if u < -.55 else 2 if u < 0 else 1 if u < .7 else 0
            if row > eave:
                tone = max(0, tone - 1)
            is_seam = row <= eave and abs(abs(u) - .55) < .5 / (width + 1)
            b.put(x + dx, row, INK if abs(dx) >= int(width) or row in (eave, y) else CANVAS[max(0, tone - 1)] if is_seam else CANVAS[tone])
    door = half * .3
    b.draw.polygon([(x, eave - height * .34), (x - door, y), (x + door, y)], fill=INK)
    b.draw.polygon([(x - 1, eave - height * .32), (x - door, y - 1), (x - door * .45, y - 1)], fill=CANVAS[3])
    b.draw.line([(x, top - 5), (x, top)], fill=INK, width=2)
    for side in (-1, 1):
        b.draw.line([(x + side * half, eave), (x + side * (half + 11), y + 3)], fill=STRAW[1])
        b.draw.rectangle([x + side * (half + 11) - 1, y, x + side * (half + 11), y + 4], fill=INK)


def crate(b: Brush, x: int, y: int, w: int, h: int) -> None:
    """木箱。(x, y) は左下。"""
    b.draw.rectangle([x, y - h, x + w, y], fill=INK)
    b.draw.rectangle([x + 1, y - h + 1, x + w - 1, y - 1], fill=WOOD[2])
    for row in range(y - h + 5, y - 2, 5):
        b.draw.line([(x + 1, row), (x + w - 1, row)], fill=WOOD[1])
    b.draw.line([(x + 4, y - 4), (x + w - 4, y - h + 4)], fill=WOOD[0], width=3)
    b.draw.line([(x + 4, y - 4), (x + w - 4, y - h + 4)], fill=WOOD[3], width=1)
    for left in (x + 1, x + w - 3):
        b.draw.rectangle([left, y - h + 1, left + 2, y - 1], fill=WOOD[1])
    b.draw.line([(x + 1, y - h + 1), (x + w - 1, y - h + 1)], fill=WOOD[3])


def bale(b: Brush, x: int, y: int, w: int = 26, h: int = 13) -> None:
    """米俵。横に寝かせ、縄を3本かける。(x, y) は左下。"""
    b.draw.rounded_rectangle([x, y - h, x + w, y], radius=5, fill=INK)
    for row in range(1, h):
        inset = 2 if row in (1, h - 1) else 1
        tone = 3 if row < h * .3 else 2 if row < h * .65 else 1
        for dx in range(inset, w - inset + 1):
            b.put(x + dx, y - h + row, STRAW[tone - 1] if (dx * 3 + row * 5) % 11 == 0 else STRAW[tone])
    for dx in (5, w // 2, w - 5):
        b.draw.line([(x + dx, y - h + 1), (x + dx, y - 1)], fill=STRAW[0])


def cart(b: Brush, x: int, y: int) -> None:
    """俵を積んだ荷車。x は車輪の中心。"""
    bale(b, x - 25, y - 15)
    bale(b, x + 1, y - 15)
    bale(b, x - 12, y - 27)
    b.draw.line([(x - 50, y - 6), (x - 26, y - 13)], fill=INK, width=4)
    b.draw.line([(x - 50, y - 6), (x - 26, y - 13)], fill=WOOD[2], width=2)
    b.draw.rectangle([x - 28, y - 16, x + 30, y - 10], fill=INK)
    b.draw.rectangle([x - 27, y - 15, x + 29, y - 13], fill=WOOD[3])
    b.draw.rectangle([x - 27, y - 13, x + 29, y - 11], fill=WOOD[1])
    b.draw.ellipse([x - 11, y - 21, x + 11, y + 1], outline=INK, width=4)
    b.draw.ellipse([x - 10, y - 20, x + 10, y], outline=WOOD[1], width=2)
    for dx, dy in ((0, 8), (8, 0), (6, 6), (6, -6)):
        b.draw.line([(x - dx, y - 10 - dy), (x + dx, y - 10 + dy)], fill=WOOD[0], width=1)
    b.draw.ellipse([x - 3, y - 13, x + 3, y - 7], fill=INK)
    b.draw.rectangle([x - 1, y - 11, x, y - 10], fill=WOOD[3])


def depot() -> Image.Image:
    """補給基地: 晴れた朝。丘と林を背に、天幕が並ぶ土の広場。"""
    b = Brush(51)
    r = b.random
    far, mid = ramp('#6f9f86', '#7fae8c', '#94bd95', '#aecca0'), ramp('#3c6b4a', '#4c7f4e', '#669657', '#8bb066')
    near, root = ramp('#2a4d38', '#38623d', '#507d44', '#7ba254'), rgb('#4d5a34')
    soil, rut, shadow = ramp('#b39a62', '#ccb47c', '#dcc894'), ramp('#a58c58', '#bda56e', '#cbb47e'), rgb('#4e5264')
    b.gradient(0, 130, ramp('#6fb4dc', '#8bc4e4', '#a8d4ea', '#c4e2ee', '#dcecea', '#f0f0dc'))
    for cloud in ((70, 44, 1.2), (246, 34, 1.05), (158, 54, .6)):
        b.cloud(*cloud)
    b.ridge(116, 32, *ramp('#a4c6cc', '#bad6d4'), 6)
    b.ridge(128, 18, *ramp('#86b4a2', '#9cc4ac'), 13)
    for x in range(-10, W + 20, 17):
        b.bush(x, 136 + r.randint(-6, 4), 17, 14 + r.randint(0, 6), far, 75, 4)
    for x in range(-8, W + 20, 15):
        b.bush(x, 150 + r.randint(-4, 3), 15, 10 + r.randint(0, 5), mid, 85, 5)
    b.draw.rectangle([0, 150, W, 158], fill=mid[0])
    b.gradient(156, H, ramp('#8fa05a', '#b3a56a', '#c4ae76', '#ceb97f', '#d6c38a'))
    b.patch(160, 196, 172, 30, soil, 3)
    for patch in ((150, 186, 110, 4, rut, 5), (170, 210, 140, 5, rut, 7)):
        b.patch(*patch)
    tent(b, 160, 161, 26, 34)
    for spot in ((70, 170, 60, 7, 1), (256, 172, 62, 7, 2), (24, 212, 44, 7, 3), (300, 216, 44, 7, 4)):
        b.shade(*spot, shadow, .3)
    tent(b, 62, 168, 48, 62)
    tent(b, 262, 170, 50, 64)
    for x in range(0, W, 4):
        if not (8 < x < 118 or 206 < x < 318 or 132 < x < 188):
            b.tuft(x, 160 + r.randint(0, 2), 4, mid, root)
    for _ in range(46):
        x, y = r.randint(0, W), r.randint(174, H - 2)
        b.tuft(x, y, 2 + (y - 165) / 18, near if y > 206 else mid, root)
    cart(b, 214, 190)
    for args in ((284, 206, 30, 22), (302, 210, 34, 24), (290, 184, 26, 20)):
        crate(b, *args)
    crate(b, -12, 196, 30, 22)
    for x, y in ((-8, 214), (16, 215), (2, 202)):
        bale(b, x, y)
    return b.image
