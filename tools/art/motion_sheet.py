#!/usr/bin/env python3
"""試合の1打席の動きを、時刻つきのコマにして1枚に並べる。ゲームと同じ描き方を使い、絵も動きも書き換えない。

  python3 tools/art/motion_sheet.py 動き.png                                   全体を0.1秒ごとに
  python3 tools/art/motion_sheet.py 動き.png --from 1300 --to 1750 --step 50   振る所だけを細かく
  python3 tools/art/motion_sheet.py 動き.png --kind strikeout --rival          相手の打席の三振
"""
import argparse
import json
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
KINDS = ['homerun', 'double', 'single', 'out', 'strikeout', 'walk']
VIEW_WIDTH = 290
COLUMNS = 5
GAP = 4
MAX_FRAMES = 60
LABEL_BOX = (0, 0, 46, 13)
# 引数（JSON）の時刻ごとに画面を描き、画素をつなげて標準出力へ送る
RENDER_JS = """
const { root, times, width, kind, isOwnBatting } = JSON.parse(process.argv[1]);
const { composeDuel } = await import(`${root}/js/duel_view.js`);
const { playPose } = await import(`${root}/js/duel_motion.js`);
const { TEAM_NAMES } = await import(`${root}/js/team_colors.js`);
const frames = times.map((ms) => composeDuel(playPose({ isOwnBatting, kind, runs: 1 }, ms), width, TEAM_NAMES[0], ms));
process.stdout.write(Buffer.concat(frames.map((frame) => Buffer.from(frame.data))));
"""


def render(times, kind, is_own_batting):
    request = {'root': ROOT.as_uri(), 'times': times, 'width': VIEW_WIDTH, 'kind': kind, 'isOwnBatting': is_own_batting}
    run = subprocess.run(['node', '--input-type=module', '-e', RENDER_JS, json.dumps(request)], capture_output=True)
    if run.returncode:
        raise SystemExit(f'動きを描けませんでした\n{run.stderr.decode().strip()}')
    size = len(run.stdout) // len(times)
    height = size // (VIEW_WIDTH * 4)
    return [Image.frombytes('RGBA', (VIEW_WIDTH, height), run.stdout[i * size:(i + 1) * size]).convert('RGB') for i in range(len(times))]


def save_sheet(frames, times, scale, path):
    width, height = frames[0].width * scale, frames[0].height * scale
    rows = -(-len(frames) // COLUMNS)
    sheet = Image.new('RGB', (min(COLUMNS, len(frames)) * (width + GAP) + GAP, rows * (height + GAP) + GAP), (40, 40, 48))
    for i, (frame, ms) in enumerate(zip(frames, times)):
        cell = frame.resize((width, height), Image.NEAREST)
        draw = ImageDraw.Draw(cell)
        draw.rectangle(LABEL_BOX, fill=(0, 0, 0))
        draw.text((3, 1), f'{ms}ms', fill=(255, 255, 255))
        sheet.paste(cell, (GAP + i % COLUMNS * (width + GAP), GAP + i // COLUMNS * (height + GAP)))
    sheet.save(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('sheet', help='並べた画像の保存先（.png）')
    parser.add_argument('--kind', choices=KINDS, default='homerun', help='打席の結果')
    parser.add_argument('--rival', action='store_true', help='相手が打つ場面にする')
    parser.add_argument('--from', dest='start', type=int, default=0, help='始まりの時刻（ミリ秒）')
    parser.add_argument('--to', dest='end', type=int, default=1900, help='終わりの時刻（ミリ秒）')
    parser.add_argument('--step', type=int, default=100, help='コマの間隔（ミリ秒）')
    parser.add_argument('--scale', type=int, default=1, help='拡大の倍率')
    options = parser.parse_args()
    if options.step < 1 or options.scale < 1 or not 0 <= options.start <= options.end:
        parser.error('間隔と倍率は1以上、時刻は 0 ≦ 始まり ≦ 終わり にしてください')
    times = list(range(options.start, options.end + 1, options.step))
    if len(times) > MAX_FRAMES:
        parser.error(f'コマが{len(times)}枚になります。{MAX_FRAMES}枚までに収まるよう、間隔を広げてください')
    save_sheet(render(times, options.kind, not options.rival), times, options.scale, options.sheet)
    print(f'並べた画像: {options.sheet}（{len(times)}コマ）')


if __name__ == '__main__':
    main()
