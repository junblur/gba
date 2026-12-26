"""会話で使う、補給基地の景色（天幕・木箱・米俵・荷車）。昼と夜がある。fronts.py から呼ぶ。印や文字は描かない。"""
import math

from PIL import Image

from front_brush import BAYER, H, W, Brush, mix, ramp, rgb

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


def day_sky(b: Brush) -> None:
    b.gradient(0, 130, ramp('#6fb4dc', '#8bc4e4', '#a8d4ea', '#c4e2ee', '#dcecea', '#f0f0dc'))
    for cloud in ((70, 44, 1.2), (246, 34, 1.05), (158, 54, .6)):
        b.cloud(*cloud)


def depot(sky=day_sky) -> Image.Image:
    """補給基地: 丘と林を背に、天幕が並ぶ土の広場。sky を渡すと、空だけを描きかえる。"""
    b = Brush(51)
    r = b.random
    far, mid = ramp('#6f9f86', '#7fae8c', '#94bd95', '#aecca0'), ramp('#3c6b4a', '#4c7f4e', '#669657', '#8bb066')
    near, root = ramp('#2a4d38', '#38623d', '#507d44', '#7ba254'), rgb('#4d5a34')
    soil, rut, shadow = ramp('#b39a62', '#ccb47c', '#dcc894'), ramp('#a58c58', '#bda56e', '#cbb47e'), rgb('#4e5264')
    sky(b)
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


MOON = (215, 99, 10)  # 中心と半径。吹き出しに隠れないよう、山のすぐ上に出す
LAMPS = ((62, 150), (262, 151), (160, 150))  # 天幕の入口に下げた灯り
POOLS = ((62, 172, 74, 30), (262, 174, 78, 30), (160, 184, 96, 34))  # 灯りが照らす地面。中心と、横・縦の広さ
NIGHT, MOONLIT, GLOW = rgb('#141c3c'), rgb('#7f9ad0'), rgb('#ffd98a')
HAZE, HAZE_BLUE = rgb('#2b3d6b'), 16  # 遠くの山は、夜空の色に沈める。昼の絵で、青が赤よりこれだけ強い色が山
LIGHT_STEPS = 3


def night_sky(b: Brush, moon: tuple = MOON) -> None:
    b.gradient(0, 130, ramp('#0f1734', '#141f44', '#1c2b56', '#263a68', '#34507c'))
    for _ in range(70):
        b.put(b.random.randint(0, W), b.random.randint(0, 92), b.random.choice(ramp('#5a6ea4', '#8fa4d0', '#dfe8fa')))
    x, y, r = moon
    b.draw.ellipse([x - r - 3, y - r - 3, x + r + 3, y + r + 3], fill=rgb('#2c3f70'))
    b.draw.ellipse([x - r, y - r, x + r, y + r], fill=rgb('#e9e6c8'))
    b.draw.ellipse([x - r + 1, y - r + 1, x + r - 3, y + r - 3], fill=rgb('#fbf8e2'))
    for dx, dy, size in ((-4, -2, 2), (3, 3, 2), (2, -5, 1)):
        b.draw.ellipse([x + dx - size, y + dy - size, x + dx + size, y + dy + size], fill=rgb('#dcd8b6'))


def moonlight(color):
    """昼の色を、月明かりの色にする。明るさの差は残し、青に寄せる。"""
    brightness = (color[0] * .3 + color[1] * .59 + color[2] * .11) / 255
    lit = mix(mix(NIGHT, MOONLIT, brightness ** 1.25), color, .16)
    return mix(lit, HAZE, .6) if color[2] - color[0] >= HAZE_BLUE else lit


def light_at(x: int, y: int) -> float:
    """灯りの強さ（0〜1）。段の境は網目でぼかす。"""
    near = max(1 - math.hypot((x - cx) / rx, (y - cy) / ry) for cx, cy, rx, ry in POOLS)
    return min(LIGHT_STEPS, int(max(0, near) * LIGHT_STEPS + BAYER[y % 4][x % 4] / 16)) / LIGHT_STEPS


def depot_night() -> Image.Image:
    """補給基地の夜: 昼と同じ景色に月が出て、天幕の灯りが広場を照らす。"""
    snapshot = {}

    def sky(b: Brush) -> None:
        night_sky(b)
        snapshot['sky'] = b.image.copy()

    image = depot(sky)
    b = Brush(52)
    b.image.paste(image)
    before = snapshot['sky'].load()
    for y in range(H):
        for x in range(W):
            color = b.px[x, y]
            if color == before[x, y]:
                continue
            b.px[x, y] = mix(moonlight(color), mix(color, GLOW, .14), light_at(x, y) * .9)
    for x, y in LAMPS:
        b.draw.rectangle([x - 3, y - 5, x + 3, y + 4], fill=INK)
        b.draw.rectangle([x - 2, y - 3, x + 2, y + 2], fill=GLOW)
        b.draw.rectangle([x - 1, y - 2, x + 1, y + 1], fill=rgb('#fff6d2'))
        b.draw.line([(x, y - 9), (x, y - 6)], fill=INK)
    return b.image
