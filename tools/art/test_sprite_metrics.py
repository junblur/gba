# 実行: python3 -m unittest discover -s tools/art
import unittest

from sprite_metrics import changed_points, measure

INK, RED, BLUE = (40, 20, 16), (200, 60, 50), (60, 90, 200)


def block(x0, y0, x1, y1, color=RED):
    return {(x, y): color for x in range(x0, x1) for y in range(y0, y1)}


class SpriteMetricsTest(unittest.TestCase):
    def test_clean_block_has_no_findings(self):
        found = measure(block(2, 2, 8, 8), 10, 10)
        self.assertEqual([found[k] for k in ('bumps', 'holes', 'islands', 'lone', 'twins')], [[], [], [], [], []])

    def test_finds_bump_hole_and_island(self):
        pixels = {**block(2, 2, 8, 8), (8, 4): RED, (0, 0): RED}
        del pixels[(4, 4)]
        found = measure(pixels, 10, 10)
        self.assertEqual(found['bumps'], [(0, 0), (8, 4)])
        self.assertEqual(found['holes'], [(4, 4)])
        self.assertEqual(found['islands'], [(0, 0)])

    def test_big_opening_is_not_a_hole(self):
        pixels = {p: c for p, c in block(0, 0, 8, 8).items() if p not in block(2, 2, 5, 5)}
        self.assertEqual(measure(pixels, 8, 8)['holes'], [])

    def test_finds_lone_dot_but_not_a_pair(self):
        self.assertEqual(measure({**block(0, 0, 6, 6), (3, 3): BLUE}, 6, 6)['lone'], [(3, 3)])
        self.assertEqual(measure({**block(0, 0, 6, 6), (3, 3): BLUE, (4, 3): BLUE}, 6, 6)['lone'], [])

    def test_outline_share_and_twin_colors(self):
        pixels = {**block(0, 0, 6, 6, INK), **block(1, 1, 5, 5)}
        self.assertEqual(measure(pixels, 6, 6)['outline'], 1)
        self.assertEqual(len(measure({**pixels, (2, 2): (203, 60, 50)}, 6, 6)['twins']), 1)

    def test_changed_points(self):
        self.assertEqual(changed_points({(0, 0): RED, (1, 0): RED}, {(0, 0): BLUE, (2, 0): RED}), [(0, 0), (1, 0), (2, 0)])


if __name__ == '__main__':
    unittest.main()
