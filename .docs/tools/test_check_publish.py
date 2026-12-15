#!/usr/bin/env python3
"""Tests for check_publish.py. Run: python3 .docs/tools/test_check_publish.py"""
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import check_publish as cp  # noqa: E402


def make(site, names):
    for n in names:
        p = os.path.join(site, n)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w") as f:
            f.write("x")


class Publish(unittest.TestCase):
    def test_complete_site_is_clean(self):
        with tempfile.TemporaryDirectory() as d:
            make(d, cp.REQUIRED)
            self.assertEqual(cp.problems(d), [])

    def test_gitignore_in_site_drops_index(self):
        with tempfile.TemporaryDirectory() as d:
            make(d, cp.REQUIRED)
            with open(os.path.join(d, ".gitignore"), "w") as f:
                f.write(".docs/index-*.json\n")
            msgs = cp.problems(d)
            self.assertTrue(any("index-titles.json" in m and "dropped" in m for m in msgs))
            self.assertTrue(any("index-body.json" in m and "dropped" in m for m in msgs))

    def test_missing_required_file(self):
        with tempfile.TemporaryDirectory() as d:
            make(d, [n for n in cp.REQUIRED if n != "sw.js"])
            self.assertEqual(cp.problems(d), ["missing from the staged site: sw.js"])


if __name__ == "__main__":
    unittest.main()
