"""夏帽の後ろ姿の頭を、後ろ姿の見本から切り出すときの共通の手順。"""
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
