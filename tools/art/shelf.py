#!/usr/bin/env python3
"""鬼哭島の棚の画面（js/ui_shelf.js）の、九つの棚の板（img/shelf.png）を描く。88×58の枠が3×3。道具と名札は、画面の側で重ねる。
使い方: python3 tools/art/shelf.py のあと、python3 tools/stamp_images.py
"""
import os
import random

from PIL import Image, ImageDraw

from summer_cap import INK

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'shelf.png')

random.seed(9)
W, H, CW, CH = 270, 180, 88, 58
shelf = Image.new('RGB', (W, H), (92, 58, 40)); d = ImageDraw.Draw(shelf)
def grain(box, base, dark, light, n):
    d.rectangle(box, fill=base)
    x0, y0, x1, y1 = box
    for _ in range(n):
        y = random.randint(y0, y1); x = random.randint(x0, x1); l = random.randint(4, 26)
        d.line([(x, y), (min(x1, x + l), y)], fill=random.choice((dark, dark, light)))
grain([0, 0, W - 1, H - 1], (124, 80, 50), (98, 60, 40), (150, 102, 64), 260)
for r in range(3):
    for c in range(3):
        x, y = 3 + c * CW, 3 + r * CH
        grain([x, y, x + CW - 4, y + CH - 13], (58, 38, 36), (46, 30, 32), (70, 46, 40), 34)
        d.rectangle([x, y, x + CW - 4, y + 5], fill=(36, 24, 30)); d.rectangle([x, y, x + 2, y + CH - 13], fill=(40, 26, 30))
        d.line([(x, y + CH - 12), (x + CW - 4, y + CH - 12)], fill=(182, 130, 80))
        d.line([(x, y + CH - 4), (x + CW - 4, y + CH - 4)], fill=(74, 46, 34))
d.rectangle([0, 0, W - 1, H - 1], outline=INK, width=1)
d.line([(1, 1), (W - 2, 1)], fill=(170, 120, 74))
shelf.save(OUT, optimize=True)
print('shelf', shelf.size, os.path.getsize(OUT))
