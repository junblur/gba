"""夏帽の後ろ姿（投手）の部品を、後ろ姿の見本から作る共通の手順。"""
import soldier_parts as base
import summer_cap

INK = summer_cap.INK
CAP, CAP_SHADE, _, CLOTH_SHADE = summer_cap.CLOTH
BELT = (91, 53, 20)
SHOE_COLORS = {INK, BELT, (121, 72, 36)}
CENTER = 32                            # 背中の縫い目の列
HEM_ROW = base.FOOT_TOP - 1
POUCH_TOP, POUCH = 59, ('######', '#cccc#', '#ssss#', '#cccc#', '######')   # 腰の小物入れ


def paint(im, spots, color):
    for spot in spots:
        im.putpixel(spot, color + (255,))


def without_fringe(im):
    """輪郭線の外側に残った、にじみの粒を消す。"""
    out = im.copy()
    is_empty = lambda x, y: not (0 <= x < im.width and 0 <= y < im.height) or not im.getpixel((x, y))[3]
    for y in range(im.height):
        for x in range(im.width):
            is_edge = any(is_empty(*spot) for spot in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
            if is_edge and im.getpixel((x, y))[:3] != INK:
                out.putpixel((x, y), (0, 0, 0, 0))
    return out


def closed_below(im, from_row):
    """切り口になった布の下の端に、輪郭線を引く。"""
    out = im.copy()
    for x in range(im.width):
        bottom = max((y for y in range(im.height) if im.getpixel((x, y))[3]), default=0)
        if bottom >= from_row:
            out.putpixel((x, bottom), INK + (255,))
    return out


def body(cell, pouch_side):
    """腕を除く前の胴。にじみを、服の影の色にそろえる。"""
    hands = [base.in_hand(side) for side in base.HANDS]
    out = base.take(cell, lambda x, y: base.HEAD_BOTTOM <= y < base.FOOT_TOP and not any(in_hand(x, y) for in_hand in hands), True)
    keep = {INK, CAP, CAP_SHADE, CLOTH_SHADE, BELT}
    for y in range(out.height):
        for x in range(out.width):
            color = out.getpixel((x, y))
            if color[3] and color[:3] not in keep:
                out.putpixel((x, y), CAP_SHADE + (255,))
    paint(out, [(x, HEM_ROW) for x in range(out.width) if out.getpixel((x, HEM_ROW))[3]], INK)
    # 小物入れは回すと崩れるので、反対の半分を写して消し、あとで描き直す
    columns = range(33, 44) if pouch_side == 'right' else range(21, 32)
    for y in range(POUCH_TOP - 1, base.FOOT_TOP):
        for x in columns:
            out.putpixel((x, y), out.getpixel((2 * CENTER - x, y)))
    return out


def torso_view(torso, degrees, pouch_left):
    out = base.body_core(torso, degrees, CAP + (255,))
    if pouch_left is None:
        return out
    colors = {'#': INK, 'c': CAP, 's': CAP_SHADE}
    for y, row in enumerate(POUCH, POUCH_TOP):
        for x, mark in enumerate(row, pouch_left):
            if out.getpixel((x, y))[3]:
                out.putpixel((x, y), colors[mark] + (255,))
    return out


def body_parts(look, cell, pouch_side, views, near):
    """胴（3方向）と靴。views は (向き, 角度, 小物入れの左端の列)。列が None なら、体の陰に隠れる。"""
    torso = body(cell, pouch_side)
    foot = base.take(cell, lambda x, y: y > base.FOOT_TOP and x >= CENTER and cell.getpixel((x, y))[:3] in SHOE_COLORS)
    return {
        **{f'near_core_back_{view}_{look}': near(torso_view(torso, degrees, pouch_left), summer_cap.NECK) for view, degrees, pouch_left in views},
        f'near_foot_right_{look}': near(foot, (45, 80)),
    }
