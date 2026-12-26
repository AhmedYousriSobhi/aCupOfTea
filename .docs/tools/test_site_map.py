#!/usr/bin/env python3
"""Tests for site_map.py (the Explore > Map page)."""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import site_map as sm  # noqa: E402

IDX = "# {0}\n\n## Contents\n\n| File | Description |\n| --- | --- |\n"
TEXTS = {
    "README.md": "# Home\n\n[x](/ops/x.md) [y](/fields/hpc/y.md)\n",
    "ops/README.md": IDX.format("Ops") + "| [x](/ops/x.md) | x |\n",
    "ops/x.md": "# X\n\n[y](/fields/hpc/y.md) [z](/fields/hpc/z.md) [w](/ops/w.md)\n",
    "ops/w.md": "# W\n\n[y](/fields/hpc/y.md) and again [y](/fields/hpc/y.md#part)\n",
    "fields/README.md": IDX.format("Fields") + "| [hpc](/fields/hpc/) | x |\n",
    "fields/hpc/README.md": IDX.format("HPC & Co, (big)") + "| [y](/fields/hpc/y.md) | y |\n",
    "fields/hpc/y.md": "# Y\n\n[x](/ops/x.md)\n",
    "fields/hpc/z.md": "# Z\n",
    "fields/lone/README.md": IDX.format("Lone"),
    "fields/lone/a.md": "# A\n",
    "references/README.md": IDX.format("References"),
    "references/glossary.md": "# G\n\n[x](/ops/x.md) [y](/fields/hpc/y.md) [w](/ops/w.md) [z](/fields/hpc/z.md)\n",
}
OBJECTS = {
    "a": {"path": "fields/lone/a.md", "relations": {"prerequisites": ["z"], "related": []}},
    "z": {"path": "fields/hpc/z.md", "relations": {"prerequisites": [], "related": []}},
}
NAMES = {"ops": "Ops", "fields/hpc": "HPC & Co, (big)", "fields/lone": "Lone", "references": "References"}


class SiteMap(unittest.TestCase):
    def setUp(self):
        self.out = sm.build(TEXTS, OBJECTS, NAMES.get)

    def test_areas(self):
        self.assertEqual(sm.area_of("fields/hpc/y.md"), "fields/hpc")
        self.assertEqual(sm.area_of("fields/hpc/deep/y.md"), "fields/hpc")
        self.assertEqual(sm.area_of("ops/x.md"), "ops")
        self.assertIsNone(sm.area_of("README.md"))
        self.assertIsNone(sm.area_of("fields/README.md"))

    def test_links_count_page_pairs_both_ways_once(self):
        links = sm.area_links(TEXTS, OBJECTS)
        # x-y (both directions, once), x-z, w-y (twice in the text, once); folder indexes don't count
        self.assertEqual(links[("fields/hpc", "ops")], 3)
        self.assertEqual(links[("fields/hpc", "fields/lone")], 1)   # from prerequisites only
        self.assertEqual(links[("fields/hpc", "references")], 2)

    def test_page_holds_the_palace_then_the_table(self):
        self.assertNotIn("```mermaid", self.out)
        self.assertEqual(self.out.count('<div id="palace"></div>'), 1)
        self.assertLess(self.out.index('<div id="palace">'), self.out.index("## Areas"))

    def test_table_lists_every_area_and_link(self):
        table = self.out.split("## Areas", 1)[1]
        self.assertIn("| [Lone](/fields/lone/README.md) | 1 | [HPC & Co, (big)](/fields/hpc/README.md) (1) |", table)
        self.assertIn("[References](/references/README.md) (2)", table)
        self.assertIn("| [HPC & Co, (big)](/fields/hpc/README.md) | 2 |", table)

    def test_an_area_without_links_says_so(self):
        out = sm.build({**TEXTS, "tips/b.md": "# B\n"}, OBJECTS, lambda a: NAMES.get(a, "Tips"))
        self.assertIn("| Tips | 1 | *not linked yet* |", out)   # no README: plain name

    def test_deterministic(self):
        self.assertEqual(self.out, sm.build(dict(reversed(list(TEXTS.items()))), OBJECTS, NAMES.get))


if __name__ == "__main__":
    unittest.main()
