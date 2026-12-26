#!/usr/bin/env python3
"""Tests for generate_index.build_paths: the place of each page in its learning path."""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import generate_index as gi  # noqa: E402


def obj(path, prereq=()):
    return {"path": path, "title": path, "level": "", "relations": {"prerequisites": list(prereq), "related": []}}


class BuildPaths(unittest.TestCase):
    def test_position_total_and_next(self):
        objs = {"a": obj("x/a.md"), "b": obj("x/b.md", ["a"]), "c": obj("x/c.md", ["b"])}
        got = gi.build_paths(objs)
        self.assertEqual(got["x/a"], {"pos": 1, "total": 3, "route": 0, "next": {"path": "x/b", "title": "x/b.md"}})
        self.assertEqual(got["x/c"], {"pos": 3, "total": 3, "route": 0, "next": None})

    def test_route_lists_every_step_once(self):
        objs = {"a": obj("x/a.md"), "b": obj("x/b.md", ["a"])}
        objs["a"]["reading_time_min"] = 4
        route = gi.build_paths(objs)["@routes"]
        self.assertEqual(route, [{"name": "", "steps": [{"path": "x/a", "title": "x/a.md", "min": 4},
                                                       {"path": "x/b", "title": "x/b.md", "min": 0}]}])

    def test_folder_with_order_is_a_series(self):
        objs = {k: dict(obj(f"f/{k}.md"), order=n) for n, k in ((3, "c"), (1, "a"), (2, "b"))}
        got = gi.build_paths(objs)
        self.assertEqual([got[f"f/{k}"]["pos"] for k in "abc"], [1, 2, 3])
        self.assertEqual(got["f/a"]["next"]["path"], "f/b")

    def test_two_ordered_pages_are_not_a_series(self):
        objs = {k: dict(obj(f"f/{k}.md"), order=n) for n, k in ((1, "a"), (2, "b"))}
        self.assertEqual(gi.build_paths(objs), {})

    def test_page_outside_any_path_is_absent(self):
        objs = {"a": obj("x/a.md"), "z": obj("x/z.md")}
        self.assertEqual(gi.build_paths(objs), {})


class Recommend(unittest.TestCase):
    def test_a_draft_is_not_recommended(self):
        def page(path, status):
            return dict(obj(path), title=path, level="beginner", status=status, summary="", reading_time_min=1, domains=["d"])
        text = gi.start_here({"a": page("x/ready.md", "stable"), "b": page("x/blank.md", "draft")}, {"domains": {"d": {"label": "D"}}})
        self.assertEqual(text.count("x/ready.md)"), 2)  # quick reads and beginner friendly
        self.assertNotIn("blank", text)


if __name__ == "__main__":
    unittest.main()
