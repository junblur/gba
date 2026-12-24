"""対戦相手の投手の後ろ姿。自軍の投手（soldier_pitcher.py）の形を型にして、野球のユニフォームを描く。

帽子の丸みと縫い目、胴の輪郭、靴、靴の裏、グラブは自軍の絵の形をそのまま使い、色だけを役割の色にする。
垂れ布のかわりに、丸刈りの後頭部・えり足・耳・頬を描く。役割の色は、js/team_colors.js がチームの色にする。
"""
from PIL import Image

import ballplayer
import soldier_pitcher as own

INK, ROLE = ballplayer.INK, ballplayer.ROLE
HAIR, HAIR_SHADE = ballplayer.HAIR, ballplayer.HAIR_SHADE
SKIN, SKIN_SHADE = own.SKIN + (255,), own.SKIN_SHADE + (255,)
CAP_ROLES = {own.CAP: 'cap', own.CAP_SHADE: 'capShade', own.FLAP: 'capLight', own.FLAP_SHADE: 'capLight'}
SHOE_ROLES = {own.SHOE: 'shoe', own.BELT: 'shoeShade', own.WHITE: 'sock', own.WHITE_SHADE: 'sock'}

CAP_ROWS, RIM = 20, 23                      # 自軍の帽子を写す行数と、帽子の下のふちの行
CAP_LEFT, CAP_RIGHT = 5, 50
STRAP, STRAP_RADIUS = (23, 21), 5           # 帽子の後ろの、半月のすき間
BRIM = (44, 61)                             # つばの左端と右端
HEAD_LEFT, HEAD_RIGHT = 7, 50
NAPE_CURVE, JAW_CURVE = (30, 24), (36, 16)  # 後頭部とあごの丸み。すぼまり始める行と、丸みのゆるさ
# 髪の右端の列。もみあげの先から耳の後ろへ回り、えり足へ斜めに下がる。1つめは TEMPLE_ROW の行で、それより上は同じ
TEMPLE_ROW = 32
HAIR_EDGE = (45, 45, 44, 39, 39, 39, 39, 38, 37, 36, 35, 33, 32, 31)
HAIRLINE = (45, 45, 44, 43, 44, 45, 44, 44)     # えり足の、ぎざぎざの下の端
LOCKS = (39, 41, 43, 42, 40, 42, 43, 41)        # 毛先の影の、ぎざぎざの上の端
EAR = (37, 29)                              # 耳の左上
EAR_SHAPE = ('.####..', '##oo##.', '#oooo#.', '#osso##', '#oosoo#', '#osso..', '#oooo..', '##oo#..', '.###...')

BELTS = {'side': (10, 3), 'square': (9, 0), 'open': (7, -5)}      # ベルトの最初の行と、胴の左右で高さが変わるドット数
SEAMS = {'side': 24, 'square': 28, 'open': 34}      # 背中の中心の列
NUMBERS = {'side': (4, 6), 'square': (3, 6), 'open': (2, 4)}      # 背番号の、最初の行と高さ


def recolored(im, roles):
    out = im.copy()
    for y in range(im.height):
        for x in range(im.width):
            role = roles.get(im.getpixel((x, y))[:3])
            if role and im.getpixel((x, y))[3]:
                out.putpixel((x, y), ROLE[role])
    return out


def outlined(out, spots):
    """spots（位置と色）を塗り、その外周を輪郭線にする。"""
    for (x, y), color in spots.items():
        is_edge = any(near not in spots for near in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
        out.putpixel((x, y), INK if is_edge else color)


def hair_edge(y):
    return HAIR_EDGE[min(max(0, y - TEMPLE_ROW), len(HAIR_EDGE) - 1)]


def is_hair(x, y):
    return x <= hair_edge(y) and y <= HAIRLINE[x % len(HAIRLINE)]


def narrowed(y, curve):
    first, softness = curve
    return max(0, y - first) ** 2 // softness


def nape():
    """帽子の下の、丸刈りの後頭部と頬。髪と肌の境にも輪郭線を引く。"""
    spots = {}
    for y in range(CAP_ROWS, own.HEAD_ROWS + 1):
        left, right = HEAD_LEFT + narrowed(y, NAPE_CURVE), HEAD_RIGHT - narrowed(y, JAW_CURVE)
        for x in range(left, right + 1):
            if not is_hair(x, y):
                spots[x, y] = SKIN_SHADE if x > right - 4 or y > 45 or y > 43 and x < hair_edge(y) or y < RIM + 3 and x > hair_edge(y) else SKIN
            elif y > RIM and not (is_hair(x + 1, y) and is_hair(x, y + 1)):
                spots[x, y] = INK
            else:
                is_shade = x < left + 3 or y < RIM + 3 or y >= LOCKS[x % len(LOCKS)] or x > hair_edge(y) - 3
                spots[x, y] = HAIR_SHADE if is_shade else HAIR
    return spots


def draw_ear(out):
    colors = {'#': INK, 'o': SKIN, 's': SKIN_SHADE}
    for y, row in enumerate(EAR_SHAPE, EAR[1]):
        for x, mark in enumerate(row, EAR[0]):
            if mark in colors:
                out.putpixel((x, y), colors[mark])


def side_brim():
    """帽子のふちから前（右）へ伸び、少し下がるつば。"""
    left, right = BRIM
    spots = {}
    for x in range(left, right + 1):
        top = 18 + max(0, x - 52) // 3
        bottom = 25 - max(0, x - right + 3)
        spots.update({(x, y): ROLE['brimShade' if y > 22 else 'brim'] for y in range(top, bottom + 1)})
    return spots


def cap(sheet):
    out = recolored(own.dots(sheet, 'set', (0, 0, 57, CAP_ROWS), own.CAP_COLORS), CAP_ROLES)
    for y in range(CAP_ROWS, RIM + 1):
        for x in range(CAP_LEFT, CAP_RIGHT + 1):
            is_edge = y == RIM or x in (CAP_LEFT, CAP_LEFT + 1, CAP_RIGHT)
            out.putpixel((x, y), INK if is_edge else ROLE['capShade' if y == RIM - 1 or x > CAP_RIGHT - 6 else 'cap'])
    (cx, bottom), radius = STRAP, STRAP_RADIUS
    for y in range(bottom - radius, bottom):
        for x in range(cx - radius, cx + radius + 1):
            distance = ((x - cx) ** 2 + (y - bottom) ** 2) ** 0.5
            if distance <= radius + 0.3:
                out.putpixel((x, y), INK if distance > radius - 0.9 or y == bottom - 1 else HAIR_SHADE)
    return out


def head(sheet):
    out = Image.new('RGBA', own.CELL_SIZE)
    outlined(out, nape())
    draw_ear(out)
    top = cap(sheet)
    out.paste(top, (0, 0), top)
    outlined(out, side_brim())
    return out


def is_number(x, row, view):
    """背番号の1。"""
    first, height = NUMBERS[view]
    at, across = row - first, x - SEAMS[view]
    if not 0 <= at < height:
        return False
    return across in (0, 1) or at == 1 and across == -1 or at == height - 1 and -1 <= across <= 2


def role_at(x, row, view, left, right):
    first, slope = BELTS[view]
    belt = first + round(slope * (x - SEAMS[view]) / 20)
    if row == 1:
        return 'accent'
    if belt <= row < belt + 3:
        return 'shoeShade' if row == belt + 2 else 'shoe'
    if row < belt and is_number(x, row, view):
        return 'accent'
    is_seam = row > belt + 3 and x == SEAMS[view]
    is_shade = x > right - 4 or row == belt + 3 or is_seam
    return 'clothShade' if is_shade else 'cloth'


def coat(view):
    _, _, top, spans = own.COATS[view]
    out = Image.new('RGBA', own.CELL_SIZE)
    for row, (left, right) in enumerate(spans):
        above, below = (spans[i] if 0 <= i < len(spans) else (right, left) for i in (row - 1, row + 1))
        for x in range(left, right + 1):
            is_edge = x in (left, right) or not above[0] <= x <= above[1] or not below[0] <= x <= below[1]
            out.putpixel((x, top + row), INK if is_edge else ROLE[role_at(x, row, view, left, right)])
    return out


def parts():
    sheet = Image.open(own.SOURCE).convert('RGB')
    gear = own.gear(sheet)
    return {
        'near_head_back_rival': own.near(head(sheet), own.NECK),
        **{f'near_core_back_{view}_rival': own.near(coat(view), own.COATS[view][1]) for view in own.COATS},
        'near_foot_right_rival': own.near(recolored(gear['foot'], SHOE_ROLES), own.FOOT),
        'near_foot_sole_rival': own.near(recolored(gear['sole'], SHOE_ROLES), own.SOLE),
        'near_glove_rival': own.near(gear['glove'], own.GLOVE, own.GLOVE_SCALE),
    }
