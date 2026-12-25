"""夏帽の後ろ姿の頭を、後ろ姿の見本から切り出すときの共通の手順。"""
import soldier_parts as base
import summer_cap

INK = summer_cap.INK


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


def repaint(im, new_color):
    """new_color(x, y, 色) が色を返したドットだけを、その色に変える。"""
    out = im.copy()
    for y in range(im.height):
        for x in range(im.width):
            color = im.getpixel((x, y))
            changed = color[3] and new_color(x, y, color[:3])
            if changed:
                out.putpixel((x, y), changed + (255,))
    return out


def cut_head(im, head_rows, flaps, collar):
    """後ろ姿から頭を切り出す。head_rows 行までは全部、その下は垂れ布（flaps の列）と襟（collar の列）だけを残す。"""
    is_below = lambda x: x in collar or any(x in columns for columns in flaps)
    cut = base.take(im, lambda x, y: y < head_rows or y < base.HEAD_BOTTOM and is_below(x))
    return without_fringe(closed_below(cut, head_rows - 3))
