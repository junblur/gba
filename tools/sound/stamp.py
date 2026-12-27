"""任務から帰還した画面で、「成功」「失敗」の判を押す音を計算で作る。sound/stamp_*.m4a と js/stamp_data.js を書き出す。

録音は使わない。はじめの無音は、絵の判が紙に当たるまで（style.css の .rs-seal の待ち時間と動き）に合わせる。
使い方（Mac。numpy が要る）: python3 tools/sound/stamp.py
"""
import tempfile
from pathlib import Path

import numpy as np

from ambience import ROOT, SR, band, encode

SEED = 211
HIT_AT = .45  # 判が紙に当たる時刻（秒）
TAIL_SEC = .5
# 高さは、当たった瞬間と、その落ち着く先。clack は木の硬い音の大きさ
STAMPS = {
    'success': {'pitch': (190, 105), 'fade': .075, 'clack': .55, 'volume': .5},
    'failure': {'pitch': (105, 62), 'fade': .13, 'clack': .12, 'volume': .46},
}


def thud(rng, pitch, fade, clack, **_):
    """机に響く「ドン」と、木の判の「カッ」と、紙のこすれる音。"""
    t = np.arange(int(TAIL_SEC * SR)) / SR
    top, bottom = pitch
    wave = 2 * np.pi * np.cumsum(bottom + (top - bottom) * np.exp(-t / .02)) / SR
    body = (np.sin(wave) + .35 * np.sin(2 * wave)) * np.exp(-t / fade)
    wood = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / .012) for f in (820, 1370)) * clack
    paper = band(rng, 300, 2400, -1.0)[:len(t)] * np.exp(-t / .02) * .35
    return (body + wood + paper) * np.clip(t / .001, 0, 1) * np.clip((TAIL_SEC - t) / .05, 0, 1)


if __name__ == '__main__':
    rng = np.random.default_rng(SEED)
    lines = []
    with tempfile.TemporaryDirectory() as temp:
        for name, stamp in STAMPS.items():
            sound = thud(rng, **stamp)
            sound = np.concatenate([np.zeros(int(HIT_AT * SR)), sound / np.abs(sound).max() * .9])
            version = encode(Path(temp), f'stamp_{name}', sound)
            lines.append(f"  {name}: {{ src: 'sound/stamp_{name}.m4a?v={version}', volume: {stamp['volume'] / .9:.3f} }},\n")
    (ROOT / 'js/stamp_data.js').write_text(
        '// 帰還の画面の判の音の場所と音量（自動生成。手で直さない。tools/sound/stamp.py で作り直す）\n'
        f"export const STAMP_SOUNDS = {{\n{''.join(lines)}}};\n", encoding='utf-8')
