"""アイコンを作る（配布物には含めない）。
暗い灰色の背景に、白いボールとベースを、ドットが見える粗さで描いた、原作と関係のない絵。
使い方: python3 tools/make_icons.py  （app/ の中で実行する）
"""
from pathlib import Path
from PIL import Image, ImageDraw

BG = (27, 29, 33)      # 暗い背景（画面と同じ色）
FG = (232, 230, 225)   # 明るい色（文字と同じ色）
GRID = 32              # 32x32のドットで描き、拡大する

img = Image.new("RGB", (GRID, GRID), BG)
d = ImageDraw.Draw(img)

# 地面（下側に、細い帯）
d.rectangle([0, 27, GRID - 1, GRID - 1], fill=(60, 62, 66))

# ボール（円。中心に近いほど塗る、ドットの円）
cx, cy, r = 16, 11, 6
for y in range(GRID):
    for x in range(GRID):
        if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
            d.point((x, y), fill=FG)

# ベース（ひし形）
bx, by, br = 16, 22, 4
for y in range(GRID):
    for x in range(GRID):
        if abs(x - bx) + abs(y - by) <= br:
            d.point((x, y), fill=FG)

out = Path(__file__).resolve().parent.parent / "icons"
out.mkdir(exist_ok=True)
for size in (180, 192, 512):
    # 最近傍で拡大して、ドットをぼかさない
    img.resize((size, size), Image.NEAREST).save(out / f"icon-{size}.png")
    print("作成:", out / f"icon-{size}.png")
