# 実行: python3 -m unittest discover -s tools/art
import tempfile
import unittest
from pathlib import Path

from PIL import Image

from motion_sheet import COLUMNS, GAP, VIEW_WIDTH, render, save_sheet


class MotionSheetTest(unittest.TestCase):
    def test_renders_moving_frames_into_a_grid(self):
        times = [0, 640, 1100, 1450, 1500, 1700]
        frames = render(times, 'homerun', True)
        self.assertEqual(len({frame.tobytes() for frame in frames}), len(times))
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'sheet.png'
            save_sheet(frames, times, 1, path)
            with Image.open(path) as sheet:
                self.assertEqual(sheet.size, (COLUMNS * (VIEW_WIDTH + GAP) + GAP, 2 * (frames[0].height + GAP) + GAP))


if __name__ == '__main__':
    unittest.main()
