#!/usr/bin/env python3
"""Tests for palace_data.py (the palace on Explore > Map)."""
import json
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import palace_data as pd  # noqa: E402
import site_map  # noqa: E402

IDX = "# {0}\n\n## Contents\n\n| File | Description |\n| --- | --- |\n"
TEXTS = {
    "README.md": "# Home\n",
    "ops/README.md": IDX.format("Ops") + "| [x](/ops/x.md) | x |\n",
    "ops/x.md": "# X\n\n[y](/fields/hpc/y.md) [z](/fields/hpc/z.md) [w](/ops/w.md)\n",
    "ops/w.md": "# W\n\n[y](/fields/hpc/y.md)\n",
    "fields/hpc/README.md": IDX.format("HPC") + "| [y](/fields/hpc/y.md) | y |\n",
    "fields/hpc/y.md": "# Y\n\n[x](/ops/x.md)\n",
    "fields/hpc/deep/z.md": "# Z\n",
    "fields/lone/a.md": "# A\n",
    "tips/t.md": "# T\n\n[a](/fields/lone/a.md)\n",
}
OBJECTS = {
    "a": {"id": "a", "path": "fields/lone/a.md", "relations": {"prerequisites": ["z"], "related": []}},
    "z": {"id": "z", "path": "fields/hpc/deep/z.md", "relations": {"prerequisites": [], "related": ["y"]}},
    "y": {"id": "y", "path": "fields/hpc/y.md", "relations": {"prerequisites": [], "related": []}},
}
NAMES = {"ops": "Ops", "fields/hpc": "HPC", "fields/hpc/deep": "Deep Dive", "fields/lone": "Lone", "tips": "Tips"}


def title(p):
    return os.path.basename(p)[:-3].upper()


def build(texts=TEXTS, previous=None):
    chains = [["fields/hpc/deep/z.md", "fields/lone/a.md"]]
    return pd.build(texts, OBJECTS, NAMES.get, title, chains, previous)


class Palace(unittest.TestCase):
    def setUp(self):
        self.d = build()

    def test_every_content_page_once(self):
        routes = [p[3] for p in self.d["pages"]]
        want = sorted(p[:-3] for p in TEXTS if site_map.area_of(p) and not p.endswith("README.md"))
        self.assertEqual(sorted(routes), want)
        self.assertEqual(len(routes), len(set(routes)))

    def test_shelf_is_the_folder_under_the_area(self):
        z = next(p for p in self.d["pages"] if p[3] == "fields/hpc/deep/z")
        self.assertEqual(z[2], "deep")
        self.assertEqual(self.d["areas"][z[1]]["key"], "fields/hpc")

    def test_shelves_carry_their_folder_names(self):
        hpc = next(a for a in self.d["areas"] if a["key"] == "fields/hpc")
        self.assertEqual(hpc["shelves"], {"deep": "Deep Dive"})
        lone = next(a for a in self.d["areas"] if a["key"] == "fields/lone")
        self.assertEqual(lone["shelves"], {})

    def test_room_links_match_the_map_table(self):
        keys = [a["key"] for a in self.d["areas"]]
        got = {tuple(sorted((keys[a], keys[b]))): c for a, b, c, _ in self.d["links"]}
        want = {k: v for k, v in site_map.area_links(TEXTS, OBJECTS).items() if set(k) <= set(keys)}
        self.assertEqual(got, want)
        for a, b, c, kinds in self.d["links"]:
            self.assertEqual(sum(kinds), c)

    def test_prerequisite_edge_points_in_reading_order(self):
        ix = {p[3]: i for i, p in enumerate(self.d["pages"])}
        self.assertIn([ix["fields/hpc/deep/z"], ix["fields/lone/a"], 2], self.d["edges"])
        self.assertEqual(self.d["paths"], [[ix["fields/hpc/deep/z"], ix["fields/lone/a"]]])

    def test_rooms_fill_the_plan_without_overlap(self):
        for name, (W, H) in pd.PLANS.items():
            rooms = self.d["floor"][name]
            self.assertEqual(len(rooms), len(self.d["areas"]))
            for x, y, w, h in rooms:
                self.assertTrue(-0.1 <= x and -0.1 <= y and x + w <= W + 0.1 and y + h <= H + 0.1)
            for i, r in enumerate(rooms):
                for s in rooms[:i]:
                    ox = min(r[0] + r[2], s[0] + s[2]) - max(r[0], s[0])
                    oy = min(r[1] + r[3], s[1] + s[3]) - max(r[1], s[1])
                    self.assertFalse(ox > 0.2 and oy > 0.2, (r, s))

    def test_wings(self):
        for a in self.d["areas"]:
            self.assertEqual(a["wing"], 0 if a["key"].startswith("fields/") else 1)

    def test_deterministic_and_stable(self):
        again = build(dict(reversed(list(TEXTS.items()))))
        self.assertEqual(json.dumps(self.d, sort_keys=True), json.dumps(again, sort_keys=True))
        # a second build from the committed data keeps the plan
        self.assertEqual(build(previous=self.d)["order"], self.d["order"])

    def test_committed_order_is_kept_when_a_page_is_added(self):
        more = dict(TEXTS, **{"ops/v.md": "# V\n"})
        self.assertEqual(build(more, previous=self.d)["order"], self.d["order"])

    def test_room_colours_never_follow_page_counts(self):
        first = {a["key"]: a["hue"] for a in self.d["areas"]}
        self.assertEqual(len(set(first.values())), len(first))
        # tips grows past every other room: its rank changes, its colour does not
        grown = dict(TEXTS, **{f"tips/n{i}.md": f"# N{i}\n" for i in range(9)})
        later = build(grown, previous=self.d)
        self.assertEqual(later["areas"][0]["key"], "tips")
        self.assertEqual({a["key"]: a["hue"] for a in later["areas"]}, first)

    def test_a_new_room_takes_a_free_colour(self):
        more = dict(TEXTS, **{"fields/new/a.md": "# New\n"})
        later = build(more, previous=self.d)
        old = {a["key"]: a["hue"] for a in self.d["areas"]}
        hues = {a["key"]: a["hue"] for a in later["areas"]}
        self.assertEqual({k: hues[k] for k in old}, old)
        new = hues["fields/new"]
        self.assertGreaterEqual(min(min(abs(new - h), 360 - abs(new - h)) for h in old.values()), 30)

    def test_page_picture(self):
        have = {"fields/hpc/images/a.svg", "fields/hpc/b.png", "pics/c.png"}.__contains__
        page = "fields/hpc/p.md"
        self.assertEqual(pd.picture(page, "![x](images/a.svg)", have), "fields/hpc/images/a.svg")
        self.assertEqual(pd.picture(page, "![x](/pics/c.png ':size=10x10')", have), "pics/c.png")
        self.assertIsNone(pd.picture(page, "![x](https://example.com/a.png)", have))     # remote
        self.assertIsNone(pd.picture(page, "```\n![x](images/a.svg)\n```\n", have))    # in code
        self.assertIsNone(pd.picture(page, "![x](images/missing.svg)", have))            # no file
        self.assertIsNone(pd.picture(page, "![x](/.docs/icons/ari.svg)", lambda p: True))  # a site icon
        self.assertEqual(pd.picture(page, "![x](images/missing.svg) ![y](b.png)", have), "fields/hpc/b.png")

    def test_seeded_generator_is_fixed(self):
        g = pd.Lcg(7)
        self.assertEqual([g.below(100) for _ in range(5)], [78, 31, 53, 73, 45])   # the same on every Python


if __name__ == "__main__":
    unittest.main()
