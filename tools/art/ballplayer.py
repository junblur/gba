"""対戦相手の兵を、作者の絵（source/helmet.webp の「他部隊の兵」）から作る（soldier_parts.py が使う）。

線と陰影は元の絵のまま残し、布と靴の色だけを「役割の色」に置きかえる。
役割の色は、js/team_colors.js がチームの色にする。
打者と捕手の胴は rival_batter.py、投手の後ろ姿は rival_pitcher.py が描く。
"""
from PIL import Image

INK = (58, 24, 18, 255)
CLEAR = (0, 0, 0, 0)
HAIR, HAIR_SHADE = (104, 82, 78, 255), (80, 60, 60, 255)      # 丸刈り
ROLES = ['cap', 'capShade', 'capLight', 'brim', 'brimShade', 'cloth', 'clothShade', 'accent', 'shoe', 'shoeShade', 'sock']
ROLE = {name: (i + 1, 0, 255, 255) for i, name in enumerate(ROLES)}   # 絵には出てこない目印の色
# 元の絵の色と、その役目
TONES = {
    (149, 129, 70): 'base', (119, 100, 50): 'shade', (136, 106, 68): 'shade', (94, 87, 60): 'shade',
    (180, 160, 105): 'light', (162, 136, 99): 'light', (195, 171, 130): 'light',
    (239, 201, 52): 'star', (205, 178, 56): 'star', (169, 147, 61): 'star',
    (118, 73, 40): 'leather', (92, 54, 25): 'leatherShade', (75, 45, 21): 'leatherShade',
    (254, 254, 254): 'white', (198, 194, 220): 'white', (224, 206, 201): 'white', (192, 174, 187): 'white',
    (58, 24, 18): 'ink', (83, 31, 14): 'ink', (57, 47, 26): 'ink', (40, 23, 1): 'ink',
    (255, 204, 156): 'skin', (231, 158, 114): 'skin',
}
CAP = {'base': 'cap', 'star': 'cap', 'shade': 'capShade', 'light': 'capLight'}
OUTLINE_KINDS = {'ink', 'leather', 'leatherShade'}   # 夏帽では目立たない輪郭の色むら。青く染めると茶色い点に見える
BRIM = {'base': 'brim', 'star': 'brim', 'light': 'brim', 'shade': 'brimShade', 'leather': 'brimShade'}
SHOE = {'leather': 'shoe', 'leatherShade': 'shoeShade', 'white': 'sock', 'shade': 'shoeShade', 'light': 'sock'}
FACE_LEFT, FACE_RIGHT, FACE_TOP = 12, 52, 28


def tone(p):
    return TONES[min(TONES, key=lambda c: sum((a - b) ** 2 for a, b in zip(c, p)))]


def is_brim(x, y):
    """つばの内側か。上のふちは、中央が高い弓なり。"""
    return 10 <= x <= 54 and 21 + max(0, abs(x - 32) - 12) // 4 <= y < FACE_TOP


def dyed(im, role_at):
    """role_at(x, y, 色の役目) が役割の名前を返した画素だけを、目印の色にする。"""
    out = im.copy()
    for y in range(im.height):
        for x in range(im.width):
            p = im.getpixel((x, y))
            role = role_at(x, y, tone(p[:3])) if p[3] else None
            if role:
                out.putpixel((x, y), ROLE[role])
    return out


def front_head(head):
    def role_at(x, y, kind):
        if y >= FACE_TOP and FACE_LEFT <= x <= FACE_RIGHT:
            return None
        return (BRIM if is_brim(x, y) else CAP).get(kind)
    out = dyed(head, role_at)
    for y in range(head.height):
        for x in range(head.width):
            p = head.getpixel((x, y))
            is_face = y >= FACE_TOP and FACE_LEFT < x < FACE_RIGHT
            if p[3] and not is_face and out.getpixel((x, y)) == p and tone(p[:3]) in OUTLINE_KINDS:
                out.putpixel((x, y), INK)
    return out


def shoes(foot):
    out = dyed(foot, lambda x, y, kind: SHOE.get(kind))
    for y in range(foot.height):
        for x in range(foot.width):
            around = [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
            is_rim = any(not (0 <= a < foot.width and 0 <= b < foot.height) or not foot.getpixel((a, b))[3] for a, b in around)
            if foot.getpixel((x, y))[3] and is_rim:
                out.putpixel((x, y), INK)
    return out
