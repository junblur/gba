"""対戦相手の兵を、作者の絵（source/helmet.webp の「他部隊の兵」）から作る（soldier_parts.py が使う）。

線と陰影は元の絵のまま残し、布と靴の色だけを「役割の色」に置きかえる。
役割の色は、js/team_colors.js がチームの色にする。元の絵にない後ろ姿だけは、同じ塗り方で描く。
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


def uniform(body, is_back=False):
    """軍服の胴から、ポケットと金ボタンを取ったユニフォーム。前だけに、合わせの線とバックルを入れる。"""
    out = body.copy()
    for y in range(body.height):
        for x in range(22, 43):
            if not body.getpixel((x, y))[3]:
                continue
            is_front_line = not is_back and 31 <= x <= 32 and y < 60
            if 60 <= y <= 62:
                role = 'brim' if not is_back and 30 <= x <= 33 else 'accent'
            else:
                role = 'accent' if y < 52 or is_front_line else 'cloth'
            out.putpixel((x, y), ROLE[role])
    return out


def finished(core):
    """回し終えた胴に、輪郭線と、右と下の影を入れる。"""
    out = core.copy()
    for y in range(core.height):
        for x in range(core.width):
            if not core.getpixel((x, y))[3]:
                continue
            near = [(x + 1, y), (x - 1, y), (x, y + 1)]
            if any(not core.getpixel(n)[3] for n in near):
                out.putpixel((x, y), INK)
            elif core.getpixel((x, y)) == ROLE['cloth'] and (x > 38 or y > 65):
                out.putpixel((x, y), ROLE['clothShade'])
    return out


def helmet_rim(x):
    """後ろから見た帽子の下のふち。左右の耳当てのところだけ下がる。"""
    if x < 14:
        return 36 + (14 - x) // 2
    lobe = 1 - ((x - 42) / 7) ** 2
    return 36 + round(6 * lobe ** 0.5) if lobe > 0 else 36


def paint_nape(out, head, skin, shade):
    """帽子の下の、丸刈りのえり足と、右にのぞく頬。"""
    cheek_edge = lambda y: 55 - max(0, y - 40) * 4 // 5
    for y in range(28, 50):
        for x in range(8, 57):
            is_left_out = x < 32 and not head.getpixel((x, y))[3]
            if is_left_out or x > cheek_edge(y):
                continue
            is_line = y == 49 or x == cheek_edge(y) or x < 32 and not head.getpixel((x - 1, y))[3]
            if is_line:
                color = INK
            elif x < 45 - max(0, y - 43) and y < 47:
                color = HAIR_SHADE if y <= helmet_rim(x) + 2 or x < 12 + (y - 36) // 2 else HAIR
            else:
                color = shade if y < 31 or y > 47 or x > cheek_edge(y) - 3 else skin
            out.putpixel((x, y), color)


def paint_shell(out, head):
    """後頭部と耳当て。左の輪郭は元の絵、右は耳当ての前のふち。"""
    for y in range(18, 43):
        for x in range(4, 50):
            if not head.getpixel((x, y))[3] or y > helmet_rim(x):
                continue
            is_outer = not head.getpixel((x - 1, y))[3] or not head.getpixel((x - 2, y))[3] and y > 26
            is_front_edge = x == 49 and y > 27
            is_lobe_side = y > min(helmet_rim(x - 1), helmet_rim(x + 1)) and x > 30
            if is_outer or is_front_edge or is_lobe_side or y == helmet_rim(x):
                out.putpixel((x, y), INK)
            else:
                out.putpixel((x, y), ROLE['capShade' if x > 49 - min(4, (y - 18) // 3) or y >= helmet_rim(x) - 2 else 'cap'])


def paint_side_brim(out):
    """帽子のふちからそのまま前（右）へ伸び、少し下がるつば。"""
    for x in range(44, 68):
        # 付け根は耳当ての上で細くすぼまり、先は丸い
        top = 20 + max(0, x - 54) // 4 + round(max(0, 52 - x) ** 1.5 / 4)
        bottom = 28 - max(0, x - 64)
        for y in range(top, bottom + 1):
            is_edge = y in (top, bottom) or x in (44, 67)
            out.putpixel((x, y), INK if is_edge else ROLE['brimShade' if y > 25 else 'brim'])


def back_head(head):
    """ななめ後ろから見た頭。本塁のほう（右）を向き、つばと頬がのぞく。"""
    front = front_head(head)
    out = Image.new('RGBA', (head.width + 8, head.height))
    out.paste(front.crop((0, 0, head.width, 21)), (0, 0))
    paint_nape(out, head, head.getpixel((32, 45)), head.getpixel((50, 38)))
    paint_shell(out, head)
    paint_side_brim(out)
    return out
