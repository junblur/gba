#!/usr/bin/env python3
"""ドット絵を調べ、「元の絵・前の版・今の版・気になる点」を1枚に並べる。絵は書き換えない。

  python3 tools/art/check_sprite.py                          js/soldier_art.js の全部を数字で調べる
  python3 tools/art/check_sprite.py head_base head_cry --sheet 確認.png
  python3 tools/art/check_sprite.py --file 新しい絵.png --ref tools/art/source/soldier.webp --ref-box 78,12,184,160 --sheet 確認.png

「前の版」は、最後にコミットした絵。数字は見落としを減らす目安で、最後は並べた画像を目で見て決める。
"""
import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw

from sprite_metrics import changed_points, measure

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_FILE = 'js/soldier_art.js'
CODE = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
COUNTED = {'bumps': '飛び出し', 'holes': '穴', 'islands': '離れた点', 'lone': '浮いた点', 'twins': '近い色'}
GROUNDS = [(88, 178, 68), (214, 168, 104), (150, 108, 62)]  # 試合画面の芝、土、柵
MARK = (255, 0, 200)
SHADOW, PAPER = (20, 20, 24), (232, 232, 232)  # 影絵の色
GAP = 8
# 絵のファイルを読み、w・h・rows を持つものを名前つきで集める。相手チームの絵は、試合と同じ色に染める
DUMP_JS = """
const { dyeAsset, teamStyle } = await import(process.argv[2]);
const found = {};
const walk = (value, name) => {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value.rows)) found[name] = name.endsWith('_rival') ? dyeAsset(value, teamStyle()) : value;
  else for (const [key, child] of Object.entries(value)) walk(child, key);
};
walk(await import(process.argv[1]), '');
console.log(JSON.stringify(found));
"""


def asset_pixels(asset):
    colors = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in asset['pal']]
    pixels = {(x, y): colors[CODE.index(ch)] for y, row in enumerate(asset['rows']) for x, ch in enumerate(row) if ch != '.'}
    return {'w': asset['w'], 'h': asset['h'], 'origin': (asset['ox'], asset['oy']), 'pixels': pixels}


def load_js(path):
    urls = [Path(path).resolve().as_uri(), (ROOT / 'js/team_colors.js').as_uri()]
    run = subprocess.run(['node', '--input-type=module', '-e', DUMP_JS, *urls], capture_output=True, text=True)
    if run.returncode:
        raise SystemExit(f'絵のデータを読めませんでした: {path}\n{run.stderr.strip()}')
    return {name: asset_pixels(asset) for name, asset in json.loads(run.stdout).items()}


def load_image(path):
    image = Image.open(path).convert('RGBA')
    data = image.load()
    pixels = {(x, y): data[x, y][:3] for y in range(image.height) for x in range(image.width) if data[x, y][3] >= 128}
    return {Path(path).stem: {'w': image.width, 'h': image.height, 'origin': (0, 0), 'pixels': pixels}}


def load(path):
    return load_js(path) if Path(path).suffix in ('.js', '.mjs') else load_image(path)


def load_committed(path):
    """最後にコミットした版。まだコミットしていない絵なら空"""
    inside = Path(path).resolve()
    if not inside.is_relative_to(ROOT):
        return {}
    run = subprocess.run(['git', 'show', f'HEAD:{inside.relative_to(ROOT).as_posix()}'], cwd=ROOT, capture_output=True)
    if run.returncode:
        return {}
    with tempfile.TemporaryDirectory() as folder:
        suffix = '.mjs' if inside.suffix == '.js' else inside.suffix
        copy = Path(folder) / f'{inside.stem}{suffix}'
        copy.write_bytes(run.stdout)
        return load(copy)


def report(name, sprite, before):
    now = measure(sprite['pixels'], sprite['w'], sprite['h'])
    old = measure(before['pixels'], before['w'], before['h']) if before else None
    notes = []
    for key, label in COUNTED.items():
        grown = f'（前は{len(old[key])}）' if old and len(now[key]) > len(old[key]) else ''
        if now[key]:
            notes.append(f'{label}{len(now[key])}{grown}')
    changed = f"変更{len(changed_points(before['pixels'], sprite['pixels']))}点" if before else '新しい絵'
    print(f"{name}: {sprite['w']}×{sprite['h']}　{now['colors']}色　輪郭線{now['outline']:.0%}　{changed}　{'　'.join(notes) or '気になる点なし'}")
    return now


def picture(sprite, scale, ground, marks=()):
    image = Image.new('RGB', (sprite['w'], sprite['h']), ground)
    for point, color in sprite['pixels'].items():
        image.putpixel(point, color)
    image = image.resize((sprite['w'] * scale, sprite['h'] * scale), Image.NEAREST)
    draw = ImageDraw.Draw(image)
    for x, y in marks:
        draw.rectangle([x * scale, y * scale, (x + 1) * scale - 1, (y + 1) * scale - 1], outline=MARK, width=max(1, scale // 4))
    return image


def reference(path, box, height):
    image = Image.open(path).convert('RGBA')
    image = image.crop(box or image.getbbox())
    back = Image.new('RGBA', image.size, GROUNDS[0] + (255,))
    return Image.alpha_composite(back, image).convert('RGB').resize((round(image.width * height / image.height), height), Image.LANCZOS)


def sheet_row(sprite, before, found, ref, ref_box, scale):
    """左から、元の絵、前の版、今の版、気になる点に印、変わった点に印、等倍（芝・土・柵・明暗だけ・影絵）"""
    odd = [p for key in ('bumps', 'holes', 'islands', 'lone') for p in found[key]]
    cells = [reference(ref, ref_box, sprite['h'] * scale)] if ref else []
    if before:
        cells.append(picture(before, scale, GROUNDS[0]))
    cells += [picture(sprite, scale, GROUNDS[0]), picture(sprite, scale, GROUNDS[0], odd)]
    if before and before['pixels'] != sprite['pixels']:
        cells.append(picture(sprite, scale, GROUNDS[0], changed_points(before['pixels'], sprite['pixels'])))
    actual = [picture(sprite, 1, ground) for ground in GROUNDS]
    outline_only = {**sprite, 'pixels': dict.fromkeys(sprite['pixels'], SHADOW)}
    return cells + actual + [actual[0].convert('L'), picture(outline_only, 1, PAPER)]


def save_sheet(rows, path):
    width = max(sum(cell.width + GAP for cell in row) for row in rows) + GAP
    height = sum(max(cell.height for cell in row) + GAP for row in rows) + GAP
    sheet, y = Image.new('RGB', (width, height), (40, 40, 48)), GAP
    for row in rows:
        x = GAP
        for cell in row:
            sheet.paste(cell, (x, y))
            x += cell.width + GAP
        y += max(cell.height for cell in row) + GAP
    sheet.save(path)


def parse_box(text):
    try:
        x, y, w, h = (int(part) for part in text.split(','))
    except ValueError:
        raise argparse.ArgumentTypeError('左,上,幅,高さ を整数で書いてください（例: 78,12,184,160）')
    if x < 0 or y < 0 or w < 1 or h < 1:
        raise argparse.ArgumentTypeError('幅と高さは1以上、左と上は0以上にしてください')
    return x, y, x + w, y + h


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('names', nargs='*', help='調べる絵の名前（省略すると全部）')
    parser.add_argument('--file', default=str(ROOT / DEFAULT_FILE), help='絵のファイル（.js か画像）')
    parser.add_argument('--ref', help='元の絵（見比べるために左端に置く）')
    parser.add_argument('--ref-box', type=parse_box, help='元の絵のうち使う範囲（左,上,幅,高さ）')
    parser.add_argument('--sheet', help='並べた画像の保存先（.png）')
    parser.add_argument('--scale', type=int, default=6, help='拡大の倍率')
    options = parser.parse_args()
    for path in filter(None, (options.file, options.ref)):
        if not Path(path).is_file():
            raise SystemExit(f'ファイルがありません: {path}')
    if options.scale < 1:
        raise SystemExit('倍率は1以上の整数にしてください')

    sprites, committed = load(options.file), load_committed(options.file)
    unknown = [name for name in options.names if name not in sprites]
    if unknown:
        raise SystemExit(f"絵がありません: {'、'.join(unknown)}\nある絵: {'、'.join(sprites)}")
    rows = []
    for name in options.names or sprites:
        before = committed.get(name)
        found = report(name, sprites[name], before)
        if options.sheet:
            rows.append(sheet_row(sprites[name], before, found, options.ref, options.ref_box, options.scale))
    if options.sheet:
        save_sheet(rows, options.sheet)
        print(f'並べた画像: {options.sheet}')


if __name__ == '__main__':
    sys.exit(main())
