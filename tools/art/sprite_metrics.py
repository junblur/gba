# ドット絵を数字で調べる。絵は {(x, y): (r, g, b)} の辞書で、透明な所は入れない。
from collections import Counter

LONE_DISTANCE = 60       # まわりの全部の点とこれ以上色が離れていたら「浮いた点」
TWIN_DISTANCE = 14       # これより近い2色は「見分けにくい色」
OUTLINE_LUMA = 80        # これより暗い点を輪郭線とみなす
SMALL_HOLE = 3           # これ以下の点数の穴は、塗り残しとみなす
SMALL_ISLAND = 4         # これ以下の点数の離れた塊は、消し残しとみなす
SIDES = ((1, 0), (-1, 0), (0, 1), (0, -1))
AROUND = SIDES + ((1, 1), (1, -1), (-1, 1), (-1, -1))


def distance(a, b):
    return sum((p - q) ** 2 for p, q in zip(a, b)) ** 0.5


def luma(color):
    return 0.299 * color[0] + 0.587 * color[1] + 0.114 * color[2]


def near(point, steps):
    return [(point[0] + dx, point[1] + dy) for dx, dy in steps]


def components(points, steps):
    """つながった点の塊に分ける"""
    left, found = set(points), []
    while left:
        stack, group = [left.pop()], set()
        while stack:
            point = stack.pop()
            group.add(point)
            linked = [p for p in near(point, steps) if p in left]
            left.difference_update(linked)
            stack.extend(linked)
        found.append(group)
    return found


def bumps(pixels):
    """輪郭から1点だけ飛び出した点（上下左右のつながりが1つ以下）"""
    return sorted(p for p in pixels if sum(n in pixels for n in near(p, SIDES)) <= 1)


def holes(pixels, w, h):
    """絵の内側に残った、小さな透明の穴"""
    outside = {(x, y) for x in range(-1, w + 1) for y in range(-1, h + 1)} - set(pixels)
    return sorted(p for group in components(outside, SIDES) if (-1, -1) not in group and len(group) <= SMALL_HOLE for p in group)


def islands(pixels):
    """本体から離れた、小さな塊"""
    groups = sorted(components(pixels, AROUND), key=len, reverse=True)
    return sorted(p for group in groups[1:] if len(group) <= SMALL_ISLAND for p in group)


def lone_dots(pixels):
    """内側で、まわりのどの点とも色が離れている1点"""
    found = []
    for point, color in pixels.items():
        colors = [pixels[n] for n in near(point, AROUND) if n in pixels]
        if len(colors) == len(AROUND) and all(distance(color, other) >= LONE_DISTANCE for other in colors):
            found.append(point)
    return sorted(found)


def twin_colors(pixels):
    """見分けにくいほど近い色の組"""
    colors = sorted(set(pixels.values()))
    return [(a, b) for i, a in enumerate(colors) for b in colors[i + 1:] if distance(a, b) < TWIN_DISTANCE]


def outline_share(pixels):
    """ふちの点のうち、輪郭線の暗さになっている割合（0〜1）"""
    edge = [color for p, color in pixels.items() if any(n not in pixels for n in near(p, SIDES))]
    return sum(luma(color) < OUTLINE_LUMA for color in edge) / len(edge) if edge else 0


def measure(pixels, w, h):
    return {
        'colors': len(Counter(pixels.values())),
        'twins': twin_colors(pixels),
        'bumps': bumps(pixels),
        'holes': holes(pixels, w, h),
        'islands': islands(pixels),
        'lone': lone_dots(pixels),
        'outline': outline_share(pixels),
    }


def changed_points(before, after):
    return sorted(p for p in set(before) | set(after) if before.get(p) != after.get(p))
