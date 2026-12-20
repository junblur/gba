# 主人公の目の案を並べた確認用の画像を作る。使い方: python3 tools/art/eyes_sheet.py 出力.png
import sys
from PIL import Image, ImageDraw, ImageFont
import army

PICK = [
    ('tare', '1 垂れ目の半目'), ('nagashi', '2 流し目・片眉上げ'), ('wink', '3 ウインク（口あり）'),
    ('nikoniko', '4 にやけ目（口あり）'), ('sly', '5 たくらみ目・片眉上げ'), ('melt', '6 とろけ目（まつ毛・ハイライト）'),
]
TSURI = [
    ('tsuri', '1 つり目・点目（基本）'), ('tsuri_s', '2 点が小さい（白目が広い）'),
    ('tsuri_n', '3 点が内側寄り（にらむ）'), ('tsuri_g', '4 点が外側寄り（横目）'),
    ('tsuri_smirk', '5 2番＋にやり口'), ('tare', '前の案: 垂れ目（比較用）'),
]
OTHERS = [('hanme', '半目（前の案）'), ('smirk', 'ニヒル（口あり）'), ('kiai', '気合（口あり）'), ('shock', '衝撃（口あり）'), ('cry', '男泣き')]
BG = (106, 150, 92)


def render(items, K, W, cols):
    F = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 21, index=0)
    imgs = []
    for kind, label in items:
        im = army.soldier('std', kind)
        imgs.append((im.crop(im.getbbox()), label))
    cell_w = W // cols
    rows = [imgs[i:i + cols] for i in range(0, len(imgs), cols)]
    out = []
    for r in rows:
        h = max(i.height for i, _ in r) * K + 50
        canvas = Image.new('RGB', (W, h), BG); d = ImageDraw.Draw(canvas)
        for c, (im, label) in enumerate(r):
            big = im.resize((im.width * K, im.height * K), Image.NEAREST)
            x = c * cell_w + (cell_w - big.width) // 2
            canvas.paste(big, (x, h - 46 - big.height), big)
            tw = d.textlength(label, font=F)
            d.text((c * cell_w + (cell_w - tw) // 2, h - 36), label, font=F, fill=(255, 255, 255))
        out.append(canvas)
    return out


if __name__ == '__main__':
    path = sys.argv[1]
    W = 1080
    if len(sys.argv) > 2 and sys.argv[2] == 'tsuri':
        parts = render(TSURI, 6, W, 2)          # つり目・点目の案だけ
    else:
        parts = render(PICK, 6, W, 2) + render(OTHERS, 4, W, 3)
    H = sum(p.height for p in parts)
    sheet = Image.new('RGB', (W, H), BG); y = 0
    for p in parts:
        sheet.paste(p, (0, y)); y += p.height
    sheet.save(path); print(path, sheet.size)
